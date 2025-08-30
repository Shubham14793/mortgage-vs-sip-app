"use client"

import React, { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { TrendingUp, IndianRupee, RefreshCw, Download } from "lucide-react"
import { motion } from "framer-motion"
import { encryptJson } from "@/lib/planner"
import { saveEncryptedScenario, loadDecryptedScenario } from "@/lib/planner"
import { supabase } from "@/lib/supabaseClient"
import { exportMortgageToExcel } from "@/lib/excelExport"

type State = {
  homePrice: number
  savings: number
  downPayment: number
  ratePa: number
  tenorYears: number
  sip: number
  stepUp: number
  reserveMonths: number
  returns: string
  lumpSum: number
  ltcgTaxRate: number
}

type LoanScheduleItem = {
  month: number
  emi: number
  interest: number
  principal: number
  balance: number
}

type ScenarioSummary = {
  Scenario: string
  AnnualReturn: string
  CrossoverMonth: number | null
  CrossoverYear: string | null
  P5Y: number
  P10Y: number
  P15Y: number
  P20Y: number
  P5Y_AfterTax: number
  P10Y_AfterTax: number
  P15Y_AfterTax: number
  P20Y_AfterTax: number
  trajectory: number[]
  trajectoryAfterTax: number[]
}

type ChartRow = Record<string, number | null | string | undefined>

function fmtINR(x: number) {
  if (!isFinite(x)) return "-"
  return x.toLocaleString("en-IN", { maximumFractionDigits: 0 })
}

function emi(principal: number, annualRate: number, months: number) {
  const r = annualRate / 12
  if (r === 0) return principal / months
  const top = principal * r * Math.pow(1 + r, months)
  const bot = Math.pow(1 + r, months) - 1
  return top / bot
}

function amortization(principal: number, annualRate: number, months: number) {
  const r = annualRate / 12
  const E = emi(principal, annualRate, months)
  let bal = principal
  const out: LoanScheduleItem[] = []
  for (let m = 1; m <= months; m++) {
    const interest = bal * r
    const princ = E - interest
    bal = Math.max(0, bal - princ)
    out.push({ month: m, emi: E, interest, principal: princ, balance: bal })
  }
  return out
}

function sipGrowth({ months, monthlyStart, annualReturn, stepUp = 0, lumpSum = 0 }: { months: number; monthlyStart: number; annualReturn: number; stepUp?: number; lumpSum?: number }) {
  const r = annualReturn / 12
  let value = lumpSum * (1 + r)
  const values: number[] = []
  let contrib = monthlyStart
  for (let m = 1; m <= months; m++) {
    if (m > 1 && (m - 1) % 12 === 0) contrib *= (1 + stepUp)
    if (m > 1) value *= (1 + r)
    value += contrib
    values.push(value)
  }
  return values
}

function applyLTCGTax(amount: number, taxRate: number, principal: number): number {
  const gain = Math.max(0, amount - principal)
  const tax = gain * taxRate
  return amount - tax
}

function summarizeScenario({ label, returnPa, months, sipStart, stepUp, lumpSum, loanSched, ltcgTaxRate }: { label: string; returnPa: number; months: number; sipStart: number; stepUp: number; lumpSum: number; loanSched: LoanScheduleItem[]; ltcgTaxRate: number }): ScenarioSummary {
  const inv = sipGrowth({ months, monthlyStart: sipStart, annualReturn: returnPa, stepUp, lumpSum })
  
  let totalInvested = lumpSum
  let contrib = sipStart
  for (let m = 1; m <= months; m++) {
    if (m > 1 && (m - 1) % 12 === 0) contrib *= (1 + stepUp)
    totalInvested += contrib
  }
  
  const invAfterTax = inv.map(amount => applyLTCGTax(amount, ltcgTaxRate, totalInvested))
  
  let crossover: number | null = null
  for (let i = 0; i < months; i++) {
    if (invAfterTax[i] >= loanSched[i].balance) { crossover = i + 1; break }
  }
  const pick = (m: number) => inv[Math.min(m - 1, months - 1)]
  const pickAfterTax = (m: number) => invAfterTax[Math.min(m - 1, months - 1)]
  
  return {
    Scenario: label,
    AnnualReturn: `${Math.round(returnPa * 100)}%`,
    CrossoverMonth: crossover,
    CrossoverYear: crossover ? (crossover / 12).toFixed(1) : null,
    P5Y: pick(60), P10Y: pick(120), P15Y: pick(180), P20Y: pick(240),
    P5Y_AfterTax: pickAfterTax(60), P10Y_AfterTax: pickAfterTax(120), P15Y_AfterTax: pickAfterTax(180), P20Y_AfterTax: pickAfterTax(240),
    trajectory: inv,
    trajectoryAfterTax: invAfterTax,
  }
}

export default function MortgageVsSIPApp() {
  const [state, setState] = useState<State>(() => ({
    homePrice: 1.5e7,
    savings: 4.0e6,
    downPayment: 3.0e6,
    ratePa: 0.09,
    tenorYears: 20,
    sip: 1.0e5,
    stepUp: 0.05,
    reserveMonths: 9,
    returns: "0.10,0.12,0.14",
    lumpSum: 0,
    ltcgTaxRate: 0.10,
  }))

  const [passphrase, setPassphrase] = useState("")
  const [encPreview, setEncPreview] = useState<string | null>(null)
  const [scenarioId, setScenarioId] = useState<string>("my-scenario")
  const [saveStatus, setSaveStatus] = useState<string | null>(null)
  const [loadStatus, setLoadStatus] = useState<string | null>(null)
  // const [loadedScenario, setLoadedScenario] = useState<unknown | null>(null)

  const isSupabaseConfigured = Boolean(supabase)
  const [userEmail, setUserEmail] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    if (!supabase) return
    supabase.auth.getUser().then(({ data }) => {
      if (mounted) setUserEmail(data.user?.email ?? null)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUserEmail(session?.user?.email ?? null)
    })
    return () => { sub?.subscription?.unsubscribe?.(); mounted = false }
  }, [])

  const months = useMemo(() => state.tenorYears * 12, [state.tenorYears])
  const principal = useMemo(() => Math.max(0, state.homePrice - state.downPayment), [state])
  const E = useMemo(() => emi(principal, state.ratePa, months), [principal, state.ratePa, months])

  const schedules = useMemo(() => amortization(principal, state.ratePa, months), [principal, state.ratePa, months])

  const reserveTarget = useMemo(() => state.reserveMonths * E, [state.reserveMonths, E])
  const lumpSumInvestible = useMemo(() => Math.max(0, state.savings - state.downPayment - reserveTarget), [state, reserveTarget])
  const lumpSumTotal = useMemo(() => Math.max(0, lumpSumInvestible + (state.lumpSum || 0)), [lumpSumInvestible, state.lumpSum])

  const scenarioRows: ScenarioSummary[] = useMemo(() => {
    const list = state.returns.split(",").map((s) => parseFloat(s.trim())).filter((x) => isFinite(x) && x > 0)
    return list.map((r) => summarizeScenario({
      label: `${Math.round(r*100)}% p.a.`,
      returnPa: r,
      months,
      sipStart: state.sip,
      stepUp: state.stepUp,
      lumpSum: lumpSumTotal,
      loanSched: schedules,
      ltcgTaxRate: state.ltcgTaxRate,
    }))
  }, [state, lumpSumTotal, schedules, months])

  const base = scenarioRows[1] || scenarioRows[0]

  const chartData: ChartRow[] = useMemo(() => {
    const data: ChartRow[] = []
    for (let i = 0; i < months; i++) {
      const row: ChartRow = { month: i + 1, Loan: schedules[i]?.balance ?? 0 }
      scenarioRows.forEach((sc) => {
        row[`Inv ${sc.Scenario}`] = sc.trajectory[i] ?? null
        row[`Inv ${sc.Scenario} (After Tax)`] = sc.trajectoryAfterTax[i] ?? null
      })
      data.push(row)
    }
    return data
  }, [months, schedules, scenarioRows])

  const reset = () => setState({
    homePrice: 1.5e7,
    savings: 4.0e6,
    downPayment: 3.0e6,
    ratePa: 0.09,
    tenorYears: 20,
    sip: 1.0e5,
    stepUp: 0.05,
    reserveMonths: 9,
    returns: "0.10,0.12,0.14",
    lumpSum: 0,
    ltcgTaxRate: 0.10,
  })

  const demoEncrypt = async () => {
    try {
      const payload = { state }
      const enc = await encryptJson(passphrase || "demo-pass", payload)
      setEncPreview(enc as string)
    } catch (err) {
      setEncPreview((err as Error).message)
    }
  }

  const saveScenario = async () => {
    if (!isSupabaseConfigured) return setSaveStatus("Supabase not configured")
    if (!userEmail) return setSaveStatus("Please sign in to save to cloud")
    if (!scenarioId) return setSaveStatus("Provide an id to save")
    setSaveStatus("Saving...")
    try {
      await saveEncryptedScenario({ id: scenarioId, data: { state }, passphrase: passphrase || "demo-pass" })
      setSaveStatus("Saved")
    } catch (err) {
      setSaveStatus((err as Error).message)
    }
  }

  const loadScenario = async () => {
    if (!isSupabaseConfigured) return setLoadStatus("Supabase not configured")
    if (!userEmail) return setLoadStatus("Please sign in to load from cloud")
    if (!scenarioId) return setLoadStatus("Provide an id to load")
    setLoadStatus("Loading...")
    try {
      const payload = await loadDecryptedScenario({ id: scenarioId, passphrase: passphrase || "demo-pass" })
      const parsed = payload as { state?: Partial<State> }
      if (parsed?.state) {
        setState((s) => ({ ...s, ...parsed.state } as State))
        setLoadStatus("Loaded and applied")
      } else {
        setLoadStatus("Loaded (no state found)")
      }
    } catch (err) {
      setLoadStatus((err as Error).message)
    }
  }

  const handleExcelExport = () => {
    const exportData = {
      homePrice: state.homePrice,
      downPayment: state.downPayment,
      loanAmount: principal,
      ratePa: state.ratePa,
      tenorYears: state.tenorYears,
      emi: E,
      sip: state.sip,
      stepUp: state.stepUp,
      ltcgTaxRate: state.ltcgTaxRate,
      schedules: schedules.map(item => ({
        ...item,
        year: Math.ceil(item.month / 12)
      })),
      scenarios: scenarioRows
    };
    
    exportMortgageToExcel(exportData);
  };

  const fields: [string, keyof State][] = [
    ["Home Price (₹)", "homePrice"],
    ["Current Savings (₹)", "savings"],
    ["Down Payment (₹)", "downPayment"],
    ["Loan Rate p.a.", "ratePa"],
    ["Tenor (years)", "tenorYears"],
    ["Monthly SIP (₹)", "sip"],
    ["SIP Step-up /yr", "stepUp"],
    ["Reserve (months of EMI)", "reserveMonths"],
    ["One-time Lump Sum (₹)", "lumpSum"],
    ["LTCG Tax Rate", "ltcgTaxRate"],
    ["Return Scenarios p.a.", "returns"],
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 -mt-20">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-200/20 rounded-full blur-3xl animate-pulse-slow"></div>
        <div className="absolute top-3/4 right-1/4 w-96 h-96 bg-purple-200/20 rounded-full blur-3xl animate-float"></div>
      </div>

      <div className="relative z-10 pt-32 px-4 md:px-8 pb-16">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <motion.div 
            initial={{ opacity: 0, y: -20 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <div className="inline-block mb-4 px-4 py-2 bg-white/70 backdrop-blur-sm rounded-full text-sm font-medium text-blue-600 border border-blue-200">
              🏠 Financial Planning Tool
            </div>
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-4">
              Mortgage vs SIP Planner
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Model whether a disciplined SIP can outgrow your home loan over time. 
              Edit inputs and watch the crossover point move with tax calculations.
            </p>
          </motion.div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Assumptions Card */}
            <Card className="lg:col-span-2 bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-800">
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center">
                    <IndianRupee className="w-5 h-5 text-white" />
                  </div>
                  Investment Parameters
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {fields.map(([label, key]) => (
                  <div key={String(key)} className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-700">{String(label)}</Label>
                    <Input
                      type={key === "returns" ? "text" : "number"}
                      step={key === "ltcgTaxRate" ? "0.01" : undefined}
                      value={key === "ltcgTaxRate" ? (Number(state[key]) * 100).toFixed(1) : String(state[key])}
                      onChange={(e) => {
                        const input = (e.target as HTMLInputElement).value
                        let v: string | number
                        if (key === "returns") {
                          v = input
                        } else if (key === "ltcgTaxRate") {
                          v = Number(input) / 100 // Convert percentage to decimal
                        } else {
                          v = Number(input)
                        }
                        setState((s) => ({ ...s, [key]: v } as State))
                      }}
                      className="border-gray-200 focus:border-blue-400 focus:ring-blue-400 rounded-xl"
                    />
                    {key === "ltcgTaxRate" && (
                      <p className="text-xs text-blue-600 font-medium">
                        Enter as percentage (e.g., 10 for 10%)
                      </p>
                    )}
                  </div>
                ))}
                <div className="lg:col-span-3 flex gap-3 pt-4">
                  <Button 
                    variant="outline" 
                    className="bg-white/50 border-2 border-blue-200 hover:border-blue-300 rounded-xl px-6 py-2 text-blue-600 hover:bg-blue-50 transition-all duration-300" 
                    onClick={reset}
                  >
                    <RefreshCw className="w-4 h-4 mr-2"/>
                    Reset to Defaults
                  </Button>
                  <Button 
                    className="bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 text-white rounded-xl px-6 py-2 transition-all duration-300" 
                    onClick={handleExcelExport}
                  >
                    <Download className="w-4 h-4 mr-2"/>
                    Export to Excel
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats Card */}
            <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-800">
                  <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-white" />
                  </div>
                  Quick Stats
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-blue-50 rounded-xl">
                    <span className="text-sm font-medium text-gray-700">Loan Principal</span>
                    <span className="font-bold text-blue-600">₹ {fmtINR(principal)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-indigo-50 rounded-xl">
                    <span className="text-sm font-medium text-gray-700">EMI / month</span>
                    <span className="font-bold text-indigo-600">₹ {fmtINR(E)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-purple-50 rounded-xl">
                    <span className="text-sm font-medium text-gray-700">Reserve Target</span>
                    <span className="font-bold text-purple-600">₹ {fmtINR(reserveTarget)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-green-50 rounded-xl">
                    <span className="text-sm font-medium text-gray-700">Total Lump Sum</span>
                    <span className="font-bold text-green-600">₹ {fmtINR(lumpSumTotal)}</span>
                  </div>
                  {base && (
                    <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border border-blue-200">
                      <div className="text-xs text-gray-600 mb-1">Base Crossover</div>
                      <div className="font-bold text-gray-800">
                        {base.CrossoverMonth ? `${base.CrossoverMonth} mo (~${base.CrossoverYear} yr)` : "No crossover in term"}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Chart Card */}
          <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-800">
                <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-teal-500 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
                Investment Trajectory Analysis
              </CardTitle>
              <p className="text-gray-600 mt-2">
                Compare your investment growth vs loan balance over time. Dashed lines show after-tax values.
              </p>
            </CardHeader>
            <CardContent>
              <div className="w-full h-[400px] p-4 bg-gradient-to-br from-gray-50 to-white rounded-xl">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 20, right: 30, bottom: 20, left: 20 }}>
                    <XAxis dataKey="month" tickLine={false} axisLine={false} className="text-xs" />
                    <YAxis width={120} tickFormatter={(v)=>`₹ ${fmtINR(v as number)}`} tickLine={false} axisLine={false} className="text-xs" />
                    <Tooltip 
                      formatter={(v: number | string | undefined) => `₹ ${fmtINR(Number(v ?? 0))}`}
                      contentStyle={{ 
                        backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                        backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(0, 0, 0, 0.1)',
                        borderRadius: '12px'
                      }}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="Loan" dot={false} strokeWidth={3} stroke="#ef4444" />
                    {scenarioRows.map((sc: ScenarioSummary, idx) => (
                      <Line 
                        key={sc.Scenario} 
                        type="monotone" 
                        dataKey={`Inv ${sc.Scenario}`} 
                        dot={false} 
                        strokeWidth={3}
                        stroke={`hsl(${200 + idx * 60}, 70%, 50%)`}
                      />
                    ))}
                    {scenarioRows.map((sc: ScenarioSummary, idx) => (
                      <Line 
                        key={`${sc.Scenario}-after-tax`} 
                        type="monotone" 
                        dataKey={`Inv ${sc.Scenario} (After Tax)`} 
                        dot={false} 
                        strokeWidth={2} 
                        strokeDasharray="8 4"
                        stroke={`hsl(${200 + idx * 60}, 70%, 40%)`}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Scenario Summary Card */}
          <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-800">
                <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
                Scenario Comparison
              </CardTitle>
              <p className="text-gray-600 mt-2">
                Compare investment values across different time horizons, including tax impact.
              </p>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm bg-white rounded-xl overflow-hidden">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                    <tr className="text-left text-gray-700">
                      <th className="p-4 font-semibold">Scenario</th>
                      <th className="p-4 font-semibold">Crossover Point</th>
                      <th className="p-4 font-semibold">5Y Value</th>
                      <th className="p-4 font-semibold text-green-600">5Y After Tax</th>
                      <th className="p-4 font-semibold">10Y Value</th>
                      <th className="p-4 font-semibold text-green-600">10Y After Tax</th>
                      <th className="p-4 font-semibold">15Y Value</th>
                      <th className="p-4 font-semibold text-green-600">15Y After Tax</th>
                      <th className="p-4 font-semibold">20Y Value</th>
                      <th className="p-4 font-semibold text-green-600">20Y After Tax</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scenarioRows.map((r: ScenarioSummary, idx) => (
                      <tr key={r.Scenario} className={`border-t hover:bg-blue-50 transition-colors ${idx % 2 === 0 ? 'bg-gray-50/50' : ''}`}>
                        <td className="p-4 font-medium text-gray-800">{r.Scenario}</td>
                        <td className="p-4 text-gray-600">{r.CrossoverMonth ? `${r.CrossoverMonth} mo (~${r.CrossoverYear} yr)` : "No crossover"}</td>
                        <td className="p-4 font-medium">₹ {fmtINR(r.P5Y)}</td>
                        <td className="p-4 font-bold text-green-600">₹ {fmtINR(r.P5Y_AfterTax)}</td>
                        <td className="p-4 font-medium">₹ {fmtINR(r.P10Y)}</td>
                        <td className="p-4 font-bold text-green-600">₹ {fmtINR(r.P10Y_AfterTax)}</td>
                        <td className="p-4 font-medium">₹ {fmtINR(r.P15Y)}</td>
                        <td className="p-4 font-bold text-green-600">₹ {fmtINR(r.P15Y_AfterTax)}</td>
                        <td className="p-4 font-medium">₹ {fmtINR(r.P20Y)}</td>
                        <td className="p-4 font-bold text-green-600">₹ {fmtINR(r.P20Y_AfterTax)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Persistence & Features */}
          <div className="grid md:grid-cols-2 gap-8">
            {/* Encryption & Persistence Card */}
            <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-800">
                  <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-sm">🔒</span>
                  </div>
                  Save & Load Scenarios
                </CardTitle>
                {userEmail && (
                  <div className="text-xs text-gray-600">Signed in as {userEmail}</div>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-700">Passphrase</Label>
                    <Input 
                      type="password" 
                      value={passphrase} 
                      onChange={(e)=>setPassphrase(e.target.value)}
                      className="border-gray-200 focus:border-purple-400 focus:ring-purple-400 rounded-xl"
                      placeholder="Enter encryption passphrase"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-700">Scenario ID</Label>
                    <Input 
                      value={scenarioId} 
                      onChange={(e)=>setScenarioId(e.target.value)}
                      className="border-gray-200 focus:border-purple-400 focus:ring-purple-400 rounded-xl"
                      placeholder="Enter scenario name"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      onClick={demoEncrypt}
                      className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl flex-1"
                    >
                      Test Encrypt
                    </Button>
                    <Button 
                      onClick={saveScenario} 
                      disabled={!isSupabaseConfigured}
                      className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-xl flex-1"
                    >
                      Save
                    </Button>
                    <Button 
                      onClick={loadScenario} 
                      disabled={!isSupabaseConfigured}
                      className="bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 text-white rounded-xl flex-1"
                    >
                      Load
                    </Button>
                  </div>
                  {!isSupabaseConfigured && (
                    <div className="text-xs text-amber-600 bg-amber-50 p-3 rounded-xl border border-amber-200">
                      ⚠️ Supabase not configured — set environment variables to enable save/load
                    </div>
                  )}
                  {isSupabaseConfigured && !userEmail && (
                    <div className="text-xs text-amber-600 bg-amber-50 p-3 rounded-xl border border-amber-200">
                      ⚠️ You are not signed in — click Sign in on the home page or visit /auth to enable cloud save/load
                    </div>
                  )}
                  {saveStatus && <div className="text-sm text-green-600 bg-green-50 p-3 rounded-xl">✅ {saveStatus}</div>}
                  {loadStatus && <div className="text-sm text-blue-600 bg-blue-50 p-3 rounded-xl">📂 {loadStatus}</div>}
                  {encPreview && <div className="text-xs text-gray-600 bg-gray-50 p-3 rounded-xl break-all">{encPreview}</div>}
                </div>
              </CardContent>
            </Card>

            {/* How to Use Card */}
            <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-3 text-xl font-bold text-gray-800">
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-teal-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-sm">💡</span>
                  </div>
                  How to Use
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3 text-gray-700">
                  <div className="flex gap-3">
                    <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold mt-1">1</div>
                    <div>
                      <p className="font-medium">Enter Your Numbers</p>
                      <p className="text-sm text-gray-600">Input your actual home price, savings, loan details, and SIP amounts.</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-6 h-6 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center text-xs font-bold mt-1">2</div>
                    <div>
                      <p className="font-medium">Set Reserve Fund</p>
                      <p className="text-sm text-gray-600">Maintain 6–12 months of EMI in liquid/overnight debt for emergencies.</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-xs font-bold mt-1">3</div>
                    <div>
                      <p className="font-medium">Analyze Crossover</p>
                      <p className="text-sm text-gray-600">Compare investment trajectory with loan balance to find optimal strategy.</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-6 h-6 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-xs font-bold mt-1">4</div>
                    <div>
                      <p className="font-medium">Consider Tax Impact</p>
                      <p className="text-sm text-gray-600">LTCG tax is included in calculations for realistic projections.</p>
                    </div>
                  </div>
                </div>
                <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                  <p className="text-sm text-amber-800">
                    <strong>Disclaimer:</strong> This tool is educational, not financial advice. 
                    Markets fluctuate; use rolling returns and avoid extrapolating short-term performance.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
