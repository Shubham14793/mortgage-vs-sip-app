// Popular mutual fund data download links and resources

export interface MFDataSource {
  name: string;
  url: string;
  description: string;
  format: 'CSV' | 'Excel' | 'API';
  category: 'Official' | 'Third Party' | 'Aggregator';
  instructions?: string[];
}

export const MF_DATA_SOURCES: MFDataSource[] = [
  // Official AMC Sources
  {
    name: 'HDFC Mutual Fund',
    url: 'https://www.hdfcfund.com/schemes/nav-database',
    description: 'Official NAV database from HDFC Mutual Fund',
    format: 'Excel',
    category: 'Official',
    instructions: [
      'Visit the HDFC Fund NAV Database page',
      'Select your desired scheme',
      'Choose date range',
      'Download as Excel file',
      'Upload the Excel file to our analyzer'
    ]
  },
  {
    name: 'ICICI Prudential Mutual Fund',
    url: 'https://www.icicipruamc.com/nav-database',
    description: 'Official NAV data from ICICI Prudential',
    format: 'Excel',
    category: 'Official',
    instructions: [
      'Go to ICICI Prudential NAV database',
      'Select scheme and date range',
      'Download historical NAV data',
      'Upload the file to analyze'
    ]
  },
  {
    name: 'SBI Mutual Fund',
    url: 'https://www.sbimf.com/nav-database',
    description: 'Official NAV database from SBI Mutual Fund',
    format: 'Excel',
    category: 'Official'
  },
  {
    name: 'Axis Mutual Fund',
    url: 'https://www.axismf.com/nav-performance/nav-database',
    description: 'NAV database from Axis Mutual Fund',
    format: 'Excel',
    category: 'Official'
  },
  {
    name: 'Kotak Mutual Fund',
    url: 'https://www.kotakmf.com/nav-database',
    description: 'Official NAV data from Kotak Mahindra Asset Management',
    format: 'Excel',
    category: 'Official'
  },
  
  // Third Party Aggregators
  {
    name: 'AMFI India',
    url: 'https://www.amfiindia.com/nav-history-download',
    description: 'Association of Mutual Funds in India - Official industry body',
    format: 'CSV',
    category: 'Official',
    instructions: [
      'Visit AMFI official website',
      'Go to NAV History Download section',
      'Select scheme code or name',
      'Choose date range',
      'Download CSV file',
      'Upload to our analyzer'
    ]
  },
  {
    name: 'BSE StAR MF',
    url: 'https://www.bsestarmf.in/Index.aspx',
    description: 'BSE StAR Mutual Fund platform with comprehensive NAV data',
    format: 'Excel',
    category: 'Official',
    instructions: [
      'Register/Login to BSE StAR MF',
      'Navigate to Reports section',
      'Select NAV Report',
      'Choose fund and date range',
      'Download Excel report'
    ]
  },
  {
    name: 'NSE India',
    url: 'https://www.nseindia.com/products-services/mutual-funds',
    description: 'National Stock Exchange mutual fund data',
    format: 'CSV',
    category: 'Official'
  },
  {
    name: 'Morningstar India',
    url: 'https://www.morningstar.in/mutualfunds/default.aspx',
    description: 'Comprehensive mutual fund research and data',
    format: 'Excel',
    category: 'Third Party',
    instructions: [
      'Visit Morningstar India',
      'Search for your mutual fund',
      'Go to Performance tab',
      'Look for Historical NAV download option',
      'Download data file'
    ]
  },
  {
    name: 'Value Research Online',
    url: 'https://www.valueresearchonline.com/funds/',
    description: 'Popular mutual fund research platform',
    format: 'Excel',
    category: 'Third Party',
    instructions: [
      'Search for fund on Value Research',
      'Go to fund detail page',
      'Look for NAV history or download options',
      'Export historical data'
    ]
  },
  {
    name: 'MoneyControl',
    url: 'https://www.moneycontrol.com/mutual-funds/',
    description: 'Financial portal with mutual fund data',
    format: 'Excel',
    category: 'Third Party'
  },
  {
    name: 'ET Money',
    url: 'https://www.etmoney.com/mutual-funds',
    description: 'Economic Times mutual fund platform',
    format: 'Excel',
    category: 'Third Party'
  },
  
  // API Sources (for advanced users)
  {
    name: 'MF API',
    url: 'https://api.mfapi.in/',
    description: 'Free API for Indian mutual fund NAV data',
    format: 'API',
    category: 'Third Party',
    instructions: [
      'Use API endpoint: https://api.mfapi.in/mf/{scheme_code}',
      'Get scheme codes from: https://api.mfapi.in/mf',
      'Convert API response to CSV/Excel format',
      'Upload the formatted data'
    ]
  },
  {
    name: 'RapidAPI MF Data',
    url: 'https://rapidapi.com/hub',
    description: 'Various mutual fund data APIs available',
    format: 'API',
    category: 'Third Party'
  }
];

// Popular mutual fund schemes for quick reference
export const POPULAR_MF_SCHEMES = [
  {
    name: 'SBI Bluechip Fund',
    schemeCode: '119570',
    category: 'Large Cap'
  },
  {
    name: 'HDFC Top 100 Fund',
    schemeCode: '119533',
    category: 'Large Cap'
  },
  {
    name: 'ICICI Prudential Value Discovery Fund',
    schemeCode: '120503',
    category: 'Multi Cap'
  },
  {
    name: 'Axis Long Term Equity Fund',
    schemeCode: '120503',
    category: 'ELSS'
  },
  {
    name: 'Mirae Asset Large Cap Fund',
    schemeCode: '125494',
    category: 'Large Cap'
  },
  {
    name: 'Kotak Standard Multicap Fund',
    schemeCode: '119822',
    category: 'Multi Cap'
  },
  {
    name: 'Parag Parikh Long Term Equity Fund',
    schemeCode: '122639',
    category: 'Multi Cap'
  },
  {
    name: 'UTI Nifty Next 50 Index Fund',
    schemeCode: '120716',
    category: 'Index Fund'
  }
];

// File format specifications
export const FILE_FORMAT_SPECS = {
  csv: {
    requiredColumns: ['Date', 'NAV'],
    optionalColumns: ['Scheme Name', 'ISIN'],
    dateFormats: ['YYYY-MM-DD', 'DD-MM-YYYY', 'MM/DD/YYYY'],
    sampleData: `Date,NAV
2024-01-01,100.50
2024-01-02,101.20
2024-01-03,100.80`,
    instructions: [
      'First row should contain column headers',
      'Date column must be in recognizable format',
      'NAV values should be numeric',
      'Remove any summary rows or metadata'
    ]
  },
  excel: {
    sheetStructure: 'Each sheet represents one mutual fund',
    requiredColumns: ['Date', 'NAV'],
    multipleSheets: 'Supported - each sheet will be treated as separate fund',
    instructions: [
      'Place data starting from row 1 or after clear headers',
      'Each sheet can represent a different mutual fund',
      'Ensure Date and NAV columns are properly labeled',
      'Remove any charts or formatting that might interfere'
    ]
  }
};

// Helper function to get sources by category
export function getSourcesByCategory(category: 'Official' | 'Third Party' | 'Aggregator'): MFDataSource[] {
  return MF_DATA_SOURCES.filter(source => source.category === category);
}

// Helper function to get sources by format
export function getSourcesByFormat(format: 'CSV' | 'Excel' | 'API'): MFDataSource[] {
  return MF_DATA_SOURCES.filter(source => source.format === format);
}

// Generate download instructions for a specific source
export function getDownloadInstructions(sourceName: string): string[] {
  const source = MF_DATA_SOURCES.find(s => s.name === sourceName);
  return source?.instructions || [
    'Visit the source website',
    'Look for NAV history or download section',
    'Select your mutual fund scheme',
    'Choose appropriate date range',
    'Download the data file',
    'Upload the file to our analyzer'
  ];
}
