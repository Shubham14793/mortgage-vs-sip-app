import { describe, it, expect } from 'vitest'
import { parseCsv, analyzeNavs } from '../lib/mf'

const sampleCsv = `2020-01-01,100
2020-01-02,101
2020-01-03,102
2020-01-04,101
2020-01-05,103`

describe('mf analysis', () => {
  it('parses csv', () => {
    const pts = parseCsv(sampleCsv)
    expect(pts.length).toBe(5)
    expect(pts[0].nav).toBe(100)
  })

  it('analyzes navs and computes positive cagr', () => {
    const pts = parseCsv(sampleCsv)
    const res = analyzeNavs(pts)
    expect(res.cagr).toBeGreaterThanOrEqual(0)
    expect(res.points).toBe(5)
    expect(res.sharpe).toBeDefined()
  })
})
