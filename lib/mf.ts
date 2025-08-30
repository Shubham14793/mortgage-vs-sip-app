import { supabase } from './supabaseClient'

export type NavPoint = { date: string; nav: number }

export type AnalysisResult = {
  fundId?: string
  points: number
  from: string
  to: string
  days: number
  cagr: number
  annualVolatility: number
  maxDrawdown: number
  sharpe: number
  score: number
}

export type SavedAnalysisRow = {
  id: string
  user_id: string
  fund_id: string | null
  analysis_json: AnalysisResult
  updated_at: string
  nav_points?: NavPoint[]
}

export type CompareResult = { better: 'A' | 'B'; probabilityA: number; probabilityB: number }

function parseNumber(v: string) {
  const n = Number(v.replace(/[^0-9.\-]/g, ''))
  return Number.isFinite(n) ? n : NaN
}

export function parseCsv(text: string): NavPoint[] {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  const out: NavPoint[] = []
  for (const line of lines) {
    const parts = line.split(/[,;\t]/).map(p => p.trim())
    if (parts.length < 2) continue
    const date = parts[0]
    const nav = parseNumber(parts[1])
    if (!Number.isFinite(nav)) continue
    out.push({ date, nav })
  }
  // sort by date ascending
  out.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  return out
}

function daysBetween(a: string, b: string) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / (1000 * 60 * 60 * 24))
}

function mean(xs: number[]) { return xs.reduce((s, v) => s + v, 0) / (xs.length || 1) }

function std(xs: number[]) {
  const m = mean(xs)
  const s = Math.sqrt(xs.reduce((acc, v) => acc + (v - m) ** 2, 0) / (xs.length || 1))
  return s
}

export function analyzeNavs(points: NavPoint[], fundId?: string, riskFree = 0.04): AnalysisResult {
  if (points.length < 2) throw new Error('Need at least 2 NAV points')
  const from = points[0].date
  const to = points[points.length - 1].date
  const days = daysBetween(from, to) || 1
  const start = points[0].nav
  const end = points[points.length - 1].nav
  const cagr = Math.pow(end / start, 365.25 / days) - 1

  const returns: number[] = []
  for (let i = 1; i < points.length; i++) {
    const r = points[i].nav / points[i - 1].nav - 1
    if (Number.isFinite(r)) returns.push(r)
  }

  const stdDaily = std(returns)
  const annualVolatility = stdDaily * Math.sqrt(365.25)

  const sharpe = annualVolatility === 0 ? 0 : (cagr - riskFree) / annualVolatility

  // max drawdown
  let peak = -Infinity
  let maxDd = 0
  for (const p of points) {
    if (p.nav > peak) peak = p.nav
    const dd = (peak - p.nav) / peak
    if (dd > maxDd) maxDd = dd
  }

  // score: weighted combination (tunable)
  // scale components to comparable ranges
  const score = (cagr * 100) * 0.6 + sharpe * 10 * 0.25 - maxDd * 100 * 0.15

  return {
    fundId,
    points: points.length,
    from,
    to,
    days,
    cagr,
    annualVolatility,
    maxDrawdown: maxDd,
    sharpe,
    score,
  }
}

function sigmoid(x: number) {
  return 1 / (1 + Math.exp(-x))
}

export function compareAnalyses(a: AnalysisResult, b: AnalysisResult): CompareResult {
  const diff = a.score - b.score
  const pA_win = sigmoid(diff / 10) // scale factor for interpretability
  return { better: pA_win > 0.5 ? 'A' : 'B', probabilityA: pA_win, probabilityB: 1 - pA_win }
}

export async function saveAnalysis({ id, user_id, fundId, analysis }: { id: string; user_id?: string; fundId?: string; analysis: AnalysisResult }) {
  if (!supabase) throw new Error('Supabase not configured')
  const row = {
    id,
    user_id: user_id || 'anon',
    fund_id: fundId || null,
    analysis_json: analysis,
    updated_at: new Date().toISOString(),
  }
  const { error } = await supabase.from('mf_analyses').upsert(row, { onConflict: 'id' })
  if (error) throw error
  return true
}

export async function loadAnalysesByUser(user_id?: string): Promise<SavedAnalysisRow[]> {
  if (!supabase) throw new Error('Supabase not configured')
  const q = user_id ? supabase.from('mf_analyses').select('*').eq('user_id', user_id) : supabase.from('mf_analyses').select('*')
  const { data, error } = await q
  if (error) throw error
  return data as SavedAnalysisRow[]
}
