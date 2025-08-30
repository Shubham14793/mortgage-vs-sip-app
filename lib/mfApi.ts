import { parseCsv } from './mf'

export async function fetchNavCsvFromUrl(url: string) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`)
  const text = await res.text()
  const points = parseCsv(text)
  return points
}

export async function fetchNationalMutualFundNavs(schemeId: string) {
  // Placeholder: many providers have different APIs; here we try MFAPI (example)
  // e.g., https://api.mfapi.in/mf/{schemeId}
  const url = `https://api.mfapi.in/mf/${encodeURIComponent(schemeId)}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to fetch MFAPI for ${schemeId}`)
  const j = await res.json() as { data?: Array<{ date?: string; nav?: string }> }
  // j.data is expected to be [{date: 'dd-mm-yyyy', nav: '123.45'}, ...]
  const lines = (j.data || []).map((d) => `${d.date || ''},${d.nav || ''}`).join('\n')
  return parseCsv(lines)
}
