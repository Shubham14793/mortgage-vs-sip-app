// API client utilities for connecting frontend to backend APIs

// Get API base URL from environment for deployment flexibility  
const getApiBaseUrl = () => {
  // In production, this will be your backend server URL
  // In development, it defaults to the local Next.js server
  return process.env.NEXT_PUBLIC_API_BASE_URL || ''
}

// Common headers for all API requests
const getApiHeaders = () => ({
  'Content-Type': 'application/json',
  // Add authentication headers here if needed
  // 'Authorization': `Bearer ${getAuthToken()}`,
})

export interface MortgageCalculationRequest {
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

export interface MortgageCalculationResponse {
  calculations: {
    principal: number
    emi: number
    reserveTarget: number
    lumpSumInvestible: number
    lumpSumTotal: number
    months: number
  }
  schedules: Array<{
    month: number
    emi: number
    interest: number
    principal: number
    balance: number
  }>
  scenarios: Array<{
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
    totalInvested: number
    trajectory: number[]
    trajectoryAfterTax: number[]
  }>
  chartData: Array<Record<string, number | null>>
}

export interface MFDataPoint {
  date: string
  nav: number
}

export interface MutualFundData {
  name: string
  data: MFDataPoint[]
}

export interface FundAnalysis {
  name: string
  totalReturn: number
  cagr: number
  volatility: number
  sharpeRatio: number
  maxDrawdown: number
  sortino: number
  alpha: number
  beta: number
  rSquared: number
  treynorRatio: number
  dataPoints: number
  startDate: string
  endDate: string
  currentNAV: number
  minNAV: number
  maxNAV: number
}

export interface MFAnalysisResponse {
  funds: FundAnalysis[]
  summary: {
    bestPerformer: FundAnalysis
    leastVolatile: FundAnalysis
    bestSharpe: FundAnalysis
  }
}

export interface MFUploadResponse {
  success: boolean
  message: string
  funds: MutualFundData[]
}

export interface MFComparisonResponse {
  comparison: Array<{
    metric: string
    funds: Array<{
      name: string
      value: number
      rank: number
      category: 'Excellent' | 'Good' | 'Average' | 'Poor'
    }>
  }>
  overallScores: Array<{
    name: string
    score: number
    rank: number
  }>
  portfolioSuggestions: Array<{
    name: string
    allocation: number
    rationale: string
  }>
  summary: {
    totalFunds: number
    bestOverallFund: string
    avgCAGR: number
    avgVolatility: number
    avgSharpeRatio: number
  }
}

// Mortgage API functions
export const mortgageAPI = {
  async calculate(params: MortgageCalculationRequest): Promise<MortgageCalculationResponse> {
    const response = await fetch(`${getApiBaseUrl()}/api/mortgage/calculate`, {
      method: 'POST',
      headers: getApiHeaders(),
      body: JSON.stringify(params),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to calculate mortgage scenarios')
    }

    return response.json()
  },

  async exportExcel(data: {
    calculations: MortgageCalculationResponse['calculations']
    schedules: MortgageCalculationResponse['schedules']
    scenarios: MortgageCalculationResponse['scenarios']
    parameters: MortgageCalculationRequest
  }): Promise<Blob> {
    const response = await fetch(`${getApiBaseUrl()}/api/mortgage/export`, {
      method: 'POST',
      headers: getApiHeaders(),
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to generate Excel file')
    }

    return response.blob()
  }
}

// Mutual Fund API functions
export const mfAPI = {
  async analyze(funds: MutualFundData[]): Promise<MFAnalysisResponse> {
    const response = await fetch(`${getApiBaseUrl()}/api/mf/analyze`, {
      method: 'POST',
      headers: getApiHeaders(),
      body: JSON.stringify({ funds }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to analyze mutual funds')
    }

    return response.json()
  },

  async uploadFile(file: File): Promise<MFUploadResponse> {
    const formData = new FormData()
    formData.append('file', file)

    const response = await fetch(`${getApiBaseUrl()}/api/mf/upload`, {
      method: 'POST',
      body: formData,
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to upload file')
    }

    return response.json()
  },

  async compare(funds: FundAnalysis[]): Promise<MFComparisonResponse> {
    const response = await fetch(`${getApiBaseUrl()}/api/mf/compare`, {
      method: 'POST',
      headers: getApiHeaders(),
      body: JSON.stringify({ funds }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to compare funds')
    }

    return response.json()
  }
}

// Utility functions for API integration
export const apiUtils = {
  /**
   * Download a blob as a file
   */
  downloadBlob(blob: Blob, filename: string) {
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.style.display = 'none'
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    window.URL.revokeObjectURL(url)
    document.body.removeChild(a)
  },

  /**
   * Format error messages for display
   */
  formatError(error: unknown): string {
    if (error instanceof Error) {
      return error.message
    }
    return 'An unexpected error occurred'
  },

  /**
   * Validate file before upload
   */
  validateFile(file: File): { valid: boolean; error?: string } {
    const maxSize = 10 * 1024 * 1024 // 10MB
    const allowedTypes = ['text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
    const allowedExtensions = ['csv', 'xls', 'xlsx']

    if (file.size > maxSize) {
      return { valid: false, error: 'File size exceeds 10MB limit' }
    }

    const extension = file.name.toLowerCase().split('.').pop()
    if (!extension || !allowedExtensions.includes(extension)) {
      return { valid: false, error: 'Invalid file type. Please upload CSV, XLS, or XLSX files.' }
    }

    if (!allowedTypes.includes(file.type) && file.type !== '') {
      // Some browsers don't set MIME type correctly, so we also check extension
      const extensionCheck = allowedExtensions.includes(extension)
      if (!extensionCheck) {
        return { valid: false, error: 'Invalid file type. Please upload CSV, XLS, or XLSX files.' }
      }
    }

    return { valid: true }
  }
}
