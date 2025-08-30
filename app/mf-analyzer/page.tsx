"use client"

import React, { useState, useMemo, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { parseCsv, analyzeNavs, AnalysisResult, saveAnalysis, loadAnalysesByUser, compareAnalyses, SavedAnalysisRow, CompareResult } from "@/lib/mf"
import { getSampleAnalyses } from "@/lib/mfMock"
import { supabase } from "@/lib/supabaseClient"
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { parseMFExcelFile, parseMFCSVFile, validateMFData } from "@/lib/excelExport"
import { POPULAR_MF_SCHEMES, FILE_FORMAT_SPECS, getSourcesByCategory } from "@/lib/mfDataSources"
import { FileSpreadsheet, Download, Link, Info } from "lucide-react"

export default function MFAnalyzerPage() {
  const [text, setText] = useState("")
  const [fundId, setFundId] = useState<string>("")
  const [saveStatus, setSaveStatus] = useState<string | null>(null)
  const [savedList, setSavedList] = useState<SavedAnalysisRow[] | null>(null)
  const [selA, setSelA] = useState<string | null>(null)
  const [selB, setSelB] = useState<string | null>(null)
  const [compareResult, setCompareResult] = useState<CompareResult | null>(null)
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)
  const [useMock, setUseMock] = useState<boolean>(false)
  const [uploadStatus, setUploadStatus] = useState<string | null>(null)
  const [showDataSources, setShowDataSources] = useState<boolean>(false)

  const isSupabaseConfigured = Boolean(supabase)

  const onFile = (f?: File) => {
    if (!f) return
    
    // Handle Excel files
    if (f.name.toLowerCase().endsWith('.xlsx') || f.name.toLowerCase().endsWith('.xls')) {
      setUploadStatus("Processing Excel file...")
      parseMFExcelFile(f)
        .then(funds => {
          const validation = validateMFData(funds)
          if (!validation.isValid) {
            setUploadStatus(`Error: ${validation.errors.join(', ')}`)
            return
          }
          
          if (funds.length === 1) {
            // Single fund - convert to CSV format for existing flow
            const fund = funds[0]
            const csvData = "Date,NAV\n" + fund.data.map(row => `${row.date},${row.nav}`).join('\n')
            setText(csvData)
            setFundId(fund.name)
            setUploadStatus("Excel file loaded successfully")
          } else {
            // Multiple funds - process first one for now
            const fund = funds[0]
            const csvData = "Date,NAV\n" + fund.data.map(row => `${row.date},${row.nav}`).join('\n')
            setText(csvData)
            setFundId(fund.name)
            setUploadStatus(`Loaded ${funds.length} funds from Excel. Analyzing first fund: ${fund.name}`)
          }
        })
        .catch(err => {
          setUploadStatus(`Excel parsing error: ${err.message}`)
        })
      return
    }
    
    // Handle CSV files
    if (f.name.toLowerCase().endsWith('.csv')) {
      setUploadStatus("Processing CSV file...")
      parseMFCSVFile(f)
        .then(fund => {
          const validation = validateMFData([fund])
          if (!validation.isValid) {
            setUploadStatus(`Error: ${validation.errors.join(', ')}`)
            return
          }
          
          const csvData = "Date,NAV\n" + fund.data.map(row => `${row.date},${row.nav}`).join('\n')
          setText(csvData)
          setFundId(fund.name)
          setUploadStatus("CSV file loaded successfully")
        })
        .catch(err => {
          setUploadStatus(`CSV parsing error: ${err.message}`)
        })
      return
    }
    
    // Handle other files as text (legacy)
    const reader = new FileReader()
    reader.onload = () => {
      const txt = String(reader.result ?? "")
      setText(txt)
      setUploadStatus("File loaded as text")
    }
    reader.readAsText(f)
  }

  const parseAndAnalyze = () => {
    try {
      const p = parseCsv(text)
      const a = analyzeNavs(p, fundId || undefined)
      setAnalysis(a)
      setSaveStatus(null)
    } catch (err) {
      setAnalysis(null)
      setSaveStatus((err as Error).message)
    }
  }

  const onSave = async () => {
    if (!analysis) return setSaveStatus("No analysis to save")
    if (!isSupabaseConfigured) return setSaveStatus("Supabase not configured")
    const id = `${fundId || 'fund'}-${Date.now()}`
    setSaveStatus("Saving...")
    try {
      await saveAnalysis({ id, user_id: undefined, fundId: fundId || undefined, analysis })
      setSaveStatus("Saved")
    } catch (err) {
      setSaveStatus((err as Error).message)
    }
  }

  const fetchSaved = async () => {
    if (!isSupabaseConfigured) {
      // use mock data
      const mock = getSampleAnalyses()
      setSavedList(mock)
      return
    }
    try {
      const list = await loadAnalysesByUser(undefined)
      setSavedList(list)
    } catch (err) {
      setSaveStatus((err as Error).message)
    }
  }

  // Auto-load mock data when useMock is toggled on
  useEffect(() => {
    if (useMock) {
      fetchSaved()
    } else {
      // If mock turned off and Supabase not configured, clear saved list
      if (!isSupabaseConfigured) setSavedList(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useMock])

  const doCompare = () => {
    if (!savedList) return
    const a = savedList.find(s => s.id === selA)
    const b = savedList.find(s => s.id === selB)
    if (!a || !b) return setCompareResult(null)
    const res = compareAnalyses(a.analysis_json as AnalysisResult, b.analysis_json as AnalysisResult)
    setCompareResult(res)
  }

  const preview = useMemo(() => {
    if (!analysis) return null
    return {
      CAGR: `${(analysis.cagr * 100).toFixed(2)}%`,
      Volatility: analysis.annualVolatility.toFixed(3),
      MaxDrawdown: `${(analysis.maxDrawdown * 100).toFixed(2)}%`,
      Sharpe: analysis.sharpe.toFixed(3),
      Score: analysis.score.toFixed(2),
    }
  }, [analysis])

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 -mt-20">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 right-1/4 w-64 h-64 bg-purple-200/20 rounded-full blur-3xl animate-pulse-slow"></div>
        <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-blue-200/20 rounded-full blur-3xl animate-float"></div>
      </div>

      <div className="relative z-10 pt-32 px-4 md:px-8 pb-16">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-block mb-4 px-4 py-2 bg-white/70 backdrop-blur-sm rounded-full text-sm font-medium text-purple-600 border border-purple-200">
              📈 Investment Analysis Tool
            </div>
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-600 via-blue-600 to-indigo-600 bg-clip-text text-transparent mb-4">
              Mutual Fund Analyzer
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed mb-6">
              Upload NAV data, analyze performance metrics, save results and compare mutual funds side by side.
            </p>
            
            <div className="flex flex-wrap items-center justify-center gap-4">
              <label className="inline-flex items-center gap-2 px-4 py-2 bg-white/70 backdrop-blur-sm rounded-full text-sm font-medium text-gray-700 border border-gray-200 hover:bg-white/90 transition-all duration-300">
                <input 
                  type="checkbox" 
                  checked={useMock} 
                  onChange={(e)=>setUseMock(e.target.checked)}
                  className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                />
                Use Mock Data
              </label>
              <Button
                onClick={() => setShowDataSources(!showDataSources)}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-full px-6 py-2"
              >
                <Link className="w-4 h-4 mr-2" />
                {showDataSources ? 'Hide' : 'Show'} Data Sources
              </Button>
            </div>
          </div>

          {/* Data Sources Section */}
          {showDataSources && (
            <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300 mb-8">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-800">
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl flex items-center justify-center">
                    <Download className="w-5 h-5 text-white" />
                  </div>
                  Popular MF Data Sources
                </CardTitle>
                <p className="text-gray-600 mt-2">
                  Download mutual fund NAV data from these official and trusted sources
                </p>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Official Sources */}
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                      <Info className="w-4 h-4 text-green-600" />
                      Official AMC Sources
                    </h3>
                    <div className="space-y-3">
                      {getSourcesByCategory('Official').slice(0, 4).map((source, idx) => (
                        <div key={idx} className="p-3 bg-green-50 rounded-lg border border-green-200">
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-medium text-sm text-gray-800">{source.name}</div>
                              <div className="text-xs text-green-600">{source.format} format</div>
                            </div>
                            <a 
                              href={source.url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-green-600 hover:text-green-700 transition-colors"
                            >
                              <Link className="w-4 h-4" />
                            </a>
                          </div>
                          <p className="text-xs text-gray-600 mt-1">{source.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Third Party Sources */}
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                      <Info className="w-4 h-4 text-blue-600" />
                      Aggregator Platforms
                    </h3>
                    <div className="space-y-3">
                      {getSourcesByCategory('Third Party').slice(0, 4).map((source, idx) => (
                        <div key={idx} className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-medium text-sm text-gray-800">{source.name}</div>
                              <div className="text-xs text-blue-600">{source.format} format</div>
                            </div>
                            <a 
                              href={source.url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-700 transition-colors"
                            >
                              <Link className="w-4 h-4" />
                            </a>
                          </div>
                          <p className="text-xs text-gray-600 mt-1">{source.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* File Format Guide */}
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-purple-600" />
                      File Format Guide
                    </h3>
                    <div className="space-y-3">
                      <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                        <div className="font-medium text-sm text-gray-800 mb-2">CSV Format</div>
                        <div className="text-xs text-purple-600 mb-2">Required: Date, NAV columns</div>
                        <div className="text-xs text-gray-600 font-mono bg-white p-2 rounded">
                          {FILE_FORMAT_SPECS.csv.sampleData}
                        </div>
                      </div>
                      <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                        <div className="font-medium text-sm text-gray-800 mb-2">Excel Format</div>
                        <div className="text-xs text-purple-600 mb-1">Multiple sheets supported</div>
                        <div className="text-xs text-gray-600">Each sheet = one mutual fund</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Popular Schemes */}
                <div className="mt-6 p-4 bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl border border-gray-200">
                  <h3 className="font-semibold text-gray-800 mb-3">Popular Mutual Fund Schemes</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                    {POPULAR_MF_SCHEMES.map((scheme, idx) => (
                      <div key={idx} className="p-2 bg-white rounded-lg text-center">
                        <div className="font-medium text-sm text-gray-800">{scheme.name}</div>
                        <div className="text-xs text-blue-600">{scheme.category}</div>
                        <div className="text-xs text-gray-500">Code: {scheme.schemeCode}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-8">
              {/* Upload Section */}
              <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-800">
                    <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-blue-500 rounded-xl flex items-center justify-center">
                      <span className="text-white text-sm">📊</span>
                    </div>
                    Upload NAV Data
                  </CardTitle>
                  <p className="text-gray-600 mt-2">
                    Upload CSV files or paste NAV data to analyze mutual fund performance.
                  </p>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-semibold text-gray-700">NAV Data (CSV Format)</Label>
                        <textarea 
                          value={text} 
                          onChange={(e)=>setText(e.target.value)} 
                          className="w-full p-4 border-2 border-gray-200 focus:border-purple-400 focus:ring-purple-400 rounded-xl bg-white/80 backdrop-blur-sm h-48 font-mono text-sm" 
                          placeholder="date,nav&#10;2020-01-01,100&#10;2020-02-01,102&#10;2020-03-01,105"
                        />
                        <p className="text-xs text-gray-500">
                          Format: date,nav (one pair per line). Supports CSV uploads.
                        </p>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-semibold text-gray-700">Upload File</Label>
                        <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:border-purple-300 transition-colors">
                          <input 
                            className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100" 
                            type="file" 
                            accept=".csv,.txt,.xlsx,.xls" 
                            onChange={(e)=>onFile(e.target.files?.[0])} 
                          />
                        </div>
                        {uploadStatus && (
                          <div className={`text-xs mt-2 p-2 rounded-lg border ${uploadStatus.toLowerCase().includes('error') ? 'bg-red-50 text-red-600 border-red-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                            {uploadStatus}
                          </div>
                        )}
                      </div>
                      
                      <div className="space-y-2">
                        <Label className="text-sm font-semibold text-gray-700">Fund Name</Label>
                        <Input 
                          value={fundId} 
                          placeholder="Enter fund name or ID" 
                          onChange={(e)=>setFundId(e.target.value)}
                          className="border-2 border-gray-200 focus:border-purple-400 focus:ring-purple-400 rounded-xl"
                        />
                      </div>
                      
                      <div className="flex flex-col gap-3 pt-2">
                        <Button 
                          onClick={parseAndAnalyze}
                          className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-xl"
                        >
                          Analyze Performance
                        </Button>
                        <Button 
                          onClick={onSave} 
                          disabled={!analysis || !isSupabaseConfigured}
                          className="bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-700 hover:to-teal-700 text-white rounded-xl disabled:opacity-50"
                        >
                          Save Analysis
                        </Button>
                      </div>
                      
                      {saveStatus && (
                        <div className={`text-sm p-3 rounded-xl ${
                          saveStatus.includes('Saved') || saveStatus.includes('Success') 
                            ? 'bg-green-50 text-green-600 border border-green-200' 
                            : 'bg-red-50 text-red-600 border border-red-200'
                        }`}>
                          {saveStatus}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {preview && (
                    <div className="border-t pt-6">
                      <h4 className="text-lg font-semibold text-gray-800 mb-4">Performance Metrics</h4>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        {Object.entries(preview).map(([k,v]) => (
                          <div key={k} className="p-4 bg-gradient-to-br from-blue-50 to-purple-50 border border-blue-200 rounded-xl text-center">
                            <div className="text-sm font-semibold text-gray-700 mb-1">{k}</div>
                            <div className="text-lg font-bold text-blue-600">{v}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Saved Analyses Section */}
              <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-800">
                    <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-teal-500 rounded-xl flex items-center justify-center">
                      <span className="text-white text-sm">💾</span>
                    </div>
                    Saved Fund Analyses
                  </CardTitle>
                  <div className="flex items-center justify-between mt-2">
                    <p className="text-gray-600">
                      {!isSupabaseConfigured ? 'Running in mock mode with sample data' : 'Connected to Supabase database'}
                    </p>
                    <span className="text-sm bg-blue-100 text-blue-600 px-3 py-1 rounded-full font-medium">
                      {savedList ? `${savedList.length} funds saved` : 'No data loaded'}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="overflow-auto max-h-80">
                      <table className="min-w-full text-sm">
                        <thead className="sticky top-0 bg-gradient-to-r from-gray-50 to-gray-100">
                          <tr className="text-left text-gray-700">
                            <th className="p-4 font-semibold">Fund ID</th>
                            <th className="p-4 font-semibold">Fund Name</th>
                            <th className="p-4 font-semibold">Period</th>
                            <th className="p-4 font-semibold">Score</th>
                            <th className="p-4 font-semibold text-center">Compare</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(savedList ?? []).map((s, idx) => {
                            const isA = s.id === selA
                            const isB = s.id === selB
                            return (
                              <tr 
                                key={s.id} 
                                className={`border-t hover:bg-blue-50 transition-colors ${
                                  isA ? 'bg-emerald-50 border-emerald-200' : ''
                                } ${isB ? 'bg-amber-50 border-amber-200' : ''} ${
                                  idx % 2 === 0 ? 'bg-gray-50/30' : ''
                                }`}
                              >
                                <td className="p-4 font-medium text-gray-800">{s.id}</td>
                                <td className="p-4 text-gray-600">{s.fund_id}</td>
                                <td className="p-4 text-gray-600">
                                  {s.analysis_json?.from} to {s.analysis_json?.to}
                                </td>
                                <td className="p-4">
                                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                    {typeof s.analysis_json?.score === 'number' ? s.analysis_json.score.toFixed(2) : '-'}
                                  </span>
                                </td>
                                <td className="p-4 text-center">
                                  <div className="flex gap-2 justify-center">
                                    <button 
                                      onClick={()=>{ setSelA(s.id); }} 
                                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                                        isA 
                                          ? 'bg-emerald-500 text-white' 
                                          : 'bg-emerald-100 text-emerald-600 hover:bg-emerald-200'
                                      }`}
                                    >
                                      A
                                    </button>
                                    <button 
                                      onClick={()=>{ setSelB(s.id); }} 
                                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                                        isB 
                                          ? 'bg-amber-500 text-white' 
                                          : 'bg-amber-100 text-amber-600 hover:bg-amber-200'
                                      }`}
                                    >
                                      B
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  
                  <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border border-blue-200">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-4">
                        <div className="text-sm">
                          <span className="text-gray-600">Selected A:</span> 
                          <span className="font-semibold text-emerald-600 ml-1">
                            {selA || 'None'}
                          </span>
                        </div>
                        <div className="text-sm">
                          <span className="text-gray-600">Selected B:</span> 
                          <span className="font-semibold text-amber-600 ml-1">
                            {selB || 'None'}
                          </span>
                        </div>
                      </div>
                      <Button 
                        onClick={doCompare} 
                        disabled={!selA || !selB}
                        className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-xl disabled:opacity-50"
                      >
                        Compare Funds
                      </Button>
                    </div>
                    
                    {compareResult && (
                      <div className="mt-4 p-4 bg-white rounded-xl border border-gray-200">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <span className="font-semibold text-gray-800">
                            Comparison Result: {compareResult.better === 'A' ? 'Fund A performs better' : 'Fund B performs better'}
                          </span>
                        </div>
                        <div className="text-sm text-gray-600">
                          Fund A: <span className="font-medium">{(compareResult.probabilityA * 100).toFixed(1)}%</span> — 
                          Fund B: <span className="font-medium">{(compareResult.probabilityB * 100).toFixed(1)}%</span>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <aside className="space-y-8">
              {/* NAV Comparison Chart */}
              <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-800">
                    <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl flex items-center justify-center">
                      <span className="text-white text-sm">📈</span>
                    </div>
                    NAV Comparison
                  </CardTitle>
                  <p className="text-gray-600 mt-2 text-sm">
                    Visual comparison of selected funds&apos; NAV performance over time.
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="w-full h-80 p-4 bg-gradient-to-br from-gray-50 to-white rounded-xl">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={(() => {
                        const aRow = savedList?.find(s => s.id === selA)
                        const bRow = savedList?.find(s => s.id === selB)
                        if (!aRow && !bRow) return []
                        const map = new Map<string, { date: string, A?: number, B?: number }>()
                        const addPoints = (row: SavedAnalysisRow | undefined, key: 'A' | 'B') => {
                          const navs = row?.nav_points
                          if (!navs) return
                          for (const p of navs) {
                            const existing = map.get(p.date) || { date: p.date }
                            existing[key] = p.nav
                            map.set(p.date, existing)
                          }
                        }
                        addPoints(aRow, 'A'); addPoints(bRow, 'B')
                        const arr = Array.from(map.values()).sort((x,y)=>new Date(x.date).getTime() - new Date(y.date).getTime())
                        return arr
                      })()}>
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                        <YAxis width={60} tickFormatter={(v)=>`${Math.round(Number(v as number))}`} tickLine={false} axisLine={false} />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                            backdropFilter: 'blur(10px)',
                            border: '1px solid rgba(0, 0, 0, 0.1)',
                            borderRadius: '12px'
                          }}
                        />
                        <Legend />
                        <Line type="monotone" dataKey="A" stroke="#10b981" strokeWidth={3} dot={false} name="Fund A" />
                        <Line type="monotone" dataKey="B" stroke="#f59e0b" strokeWidth={3} dot={false} name="Fund B" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Help */}
              <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-800">
                    <div className="w-10 h-10 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center">
                      <span className="text-white text-sm">💡</span>
                    </div>
                    Quick Guide
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex gap-3">
                      <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold mt-1">1</div>
                      <div>
                        <p className="font-medium text-gray-800">Upload Data</p>
                        <p className="text-sm text-gray-600">Paste CSV data or upload NAV files in date,nav format.</p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <div className="w-6 h-6 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center text-xs font-bold mt-1">2</div>
                      <div>
                        <p className="font-medium text-gray-800">Analyze Performance</p>
                        <p className="text-sm text-gray-600">Get CAGR, volatility, drawdown and performance score.</p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <div className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-xs font-bold mt-1">3</div>
                      <div>
                        <p className="font-medium text-gray-800">Save & Compare</p>
                        <p className="text-sm text-gray-600">Save analyses and compare funds side by side.</p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <div className="w-6 h-6 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-xs font-bold mt-1">4</div>
                      <div>
                        <p className="font-medium text-gray-800">Mock Mode</p>
                        <p className="text-sm text-gray-600">Use sample data to explore features without uploads.</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </aside>
          </div>
        </div>
      </div>
    </div>
  )
}
