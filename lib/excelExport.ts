import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

// Types for mortgage data
export interface LoanScheduleItem {
  month: number;
  emi: number;
  interest: number;
  principal: number;
  balance: number;
  year: number;
}

export interface ScenarioSummary {
  Scenario: string;
  AnnualReturn: string;
  CrossoverMonth: number | null;
  CrossoverYear: string | null;
  P5Y: number;
  P10Y: number;
  P15Y: number;
  P20Y: number;
  P5Y_AfterTax: number;
  P10Y_AfterTax: number;
  P15Y_AfterTax: number;
  P20Y_AfterTax: number;
  trajectory: number[];
  trajectoryAfterTax: number[];
}

export interface MortgageExportData {
  homePrice: number;
  downPayment: number;
  loanAmount: number;
  ratePa: number;
  tenorYears: number;
  emi: number;
  sip: number;
  stepUp: number;
  ltcgTaxRate: number;
  schedules: LoanScheduleItem[];
  scenarios: ScenarioSummary[];
}

export interface PrepaymentData {
  month: number;
  prepaymentAmount: number;
  newEmi: number;
  newTenor: number;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(value);
}

function formatPercentage(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

// Calculate new EMI after prepayment
function calculateNewEmiAfterPrepayment(
  currentBalance: number,
  prepaymentAmount: number,
  remainingMonths: number,
  monthlyRate: number
): { newEmi: number; newTenor: number } {
  const newBalance = Math.max(0, currentBalance - prepaymentAmount);
  
  if (newBalance === 0) {
    return { newEmi: 0, newTenor: 0 };
  }
  
  // Calculate new EMI with same tenor
  const newEmi = newBalance * monthlyRate * Math.pow(1 + monthlyRate, remainingMonths) / 
                 (Math.pow(1 + monthlyRate, remainingMonths) - 1);
  
  return { newEmi, newTenor: remainingMonths };
}

// Generate yearly breakdown
function generateYearlyBreakdown(schedules: LoanScheduleItem[], scenarios: ScenarioSummary[]): Record<string, string | number>[] {
  const yearlyData: Record<string, string | number>[] = [];
  
  for (let year = 1; year <= Math.ceil(schedules.length / 12); year++) {
    const yearStart = (year - 1) * 12;
    const yearEnd = Math.min(year * 12, schedules.length);
    const yearSchedules = schedules.slice(yearStart, yearEnd);
    
    const totalInterest = yearSchedules.reduce((sum, item) => sum + item.interest, 0);
    const totalPrincipal = yearSchedules.reduce((sum, item) => sum + item.principal, 0);
    const endBalance = yearSchedules[yearSchedules.length - 1]?.balance || 0;
    
    const yearlyRow: Record<string, string | number> = {
      Year: year,
      'Total Interest Paid': formatCurrency(totalInterest),
      'Total Principal Paid': formatCurrency(totalPrincipal),
      'Outstanding Balance': formatCurrency(endBalance),
    };
    
    // Add investment values for each scenario
    scenarios.forEach(scenario => {
      const monthIndex = Math.min(yearEnd - 1, scenario.trajectory.length - 1);
      yearlyRow[`Investment ${scenario.Scenario}`] = formatCurrency(scenario.trajectory[monthIndex] || 0);
      yearlyRow[`Investment ${scenario.Scenario} (After Tax)`] = formatCurrency(scenario.trajectoryAfterTax[monthIndex] || 0);
    });
    
    yearlyData.push(yearlyRow);
  }
  
  return yearlyData;
}

// Generate prepayment analysis sheet
function generatePrepaymentAnalysis(data: MortgageExportData): Record<string, string | number>[] {
  const prepaymentAnalysis: Record<string, string | number>[] = [];
  const monthlyRate = data.ratePa / 12;
  
  // Add header
  prepaymentAnalysis.push({
    'Prepayment Month': 'Month',
    'Current Balance': 'Current Balance',
    'Prepayment Amount': 'Prepayment Amount',
    'New Balance': 'New Balance',
    'Old EMI': 'Old EMI',
    'New EMI': 'New EMI',
    'EMI Savings': 'EMI Savings',
    'Interest Saved': 'Interest Saved',
    'Tenor Reduction': 'Tenor Reduction (Months)'
  });
  
  // Generate sample prepayment scenarios
  const prepaymentAmounts = [500000, 1000000, 2000000]; // Sample amounts
  const prepaymentMonths = [12, 24, 36, 60]; // Year 1, 2, 3, 5
  
  prepaymentMonths.forEach(month => {
    if (month < data.schedules.length) {
      const currentSchedule = data.schedules[month - 1];
      const remainingMonths = data.schedules.length - month;
      
      prepaymentAmounts.forEach(prepaymentAmount => {
        if (prepaymentAmount < currentSchedule.balance) {
          const newBalance = currentSchedule.balance - prepaymentAmount;
          const newEmiCalc = calculateNewEmiAfterPrepayment(
            currentSchedule.balance,
            prepaymentAmount,
            remainingMonths,
            monthlyRate
          );
          
          // Calculate total interest savings
          const oldTotalInterest = data.schedules.slice(month).reduce((sum, item) => sum + item.interest, 0);
          const newTotalInterest = newEmiCalc.newEmi * newEmiCalc.newTenor - newBalance;
          const interestSaved = oldTotalInterest - newTotalInterest;
          
          prepaymentAnalysis.push({
            'Prepayment Month': month,
            'Current Balance': formatCurrency(currentSchedule.balance),
            'Prepayment Amount': formatCurrency(prepaymentAmount),
            'New Balance': formatCurrency(newBalance),
            'Old EMI': formatCurrency(data.emi),
            'New EMI': formatCurrency(newEmiCalc.newEmi),
            'EMI Savings': formatCurrency(data.emi - newEmiCalc.newEmi),
            'Interest Saved': formatCurrency(interestSaved),
            'Tenor Reduction': remainingMonths - newEmiCalc.newTenor
          });
        }
      });
    }
  });
  
  return prepaymentAnalysis;
}

export function exportMortgageToExcel(data: MortgageExportData): void {
  const workbook = XLSX.utils.book_new();
  
  // 1. Summary Sheet
  const summaryData = [
    ['Mortgage vs SIP Analysis Summary', ''],
    ['', ''],
    ['Loan Details', ''],
    ['Home Price', formatCurrency(data.homePrice)],
    ['Down Payment', formatCurrency(data.downPayment)],
    ['Loan Amount', formatCurrency(data.loanAmount)],
    ['Interest Rate (p.a.)', formatPercentage(data.ratePa)],
    ['Loan Tenor', `${data.tenorYears} years`],
    ['Monthly EMI', formatCurrency(data.emi)],
    ['', ''],
    ['Investment Details', ''],
    ['Monthly SIP', formatCurrency(data.sip)],
    ['Annual Step-up', formatPercentage(data.stepUp)],
    ['LTCG Tax Rate', formatPercentage(data.ltcgTaxRate)],
    ['', ''],
    ['Scenario Analysis', ''],
  ];
  
  data.scenarios.forEach(scenario => {
    summaryData.push([`${scenario.Scenario} Returns`, '']);
    summaryData.push(['Crossover Point', scenario.CrossoverMonth ? `${scenario.CrossoverMonth} months (${scenario.CrossoverYear} years)` : 'No crossover']);
    summaryData.push(['5 Year Value', formatCurrency(scenario.P5Y)]);
    summaryData.push(['5 Year Value (After Tax)', formatCurrency(scenario.P5Y_AfterTax)]);
    summaryData.push(['10 Year Value', formatCurrency(scenario.P10Y)]);
    summaryData.push(['10 Year Value (After Tax)', formatCurrency(scenario.P10Y_AfterTax)]);
    summaryData.push(['15 Year Value', formatCurrency(scenario.P15Y)]);
    summaryData.push(['15 Year Value (After Tax)', formatCurrency(scenario.P15Y_AfterTax)]);
    summaryData.push(['20 Year Value', formatCurrency(scenario.P20Y)]);
    summaryData.push(['20 Year Value (After Tax)', formatCurrency(scenario.P20Y_AfterTax)]);
    summaryData.push(['', '']);
  });
  
  const summaryWS = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(workbook, summaryWS, 'Summary');
  
  // 2. EMI Schedule Sheet
  const emiScheduleData = data.schedules.map(item => ({
    'Month': item.month,
    'Year': Math.ceil(item.month / 12),
    'EMI': formatCurrency(item.emi),
    'Interest': formatCurrency(item.interest),
    'Principal': formatCurrency(item.principal),
    'Outstanding Balance': formatCurrency(item.balance)
  }));
  
  const emiScheduleWS = XLSX.utils.json_to_sheet(emiScheduleData);
  XLSX.utils.book_append_sheet(workbook, emiScheduleWS, 'EMI Schedule');
  
  // 3. Investment Trajectory Sheet
  const investmentData: Record<string, string | number>[] = [];
  const maxLength = Math.max(...data.scenarios.map(s => s.trajectory.length));
  
  for (let i = 0; i < maxLength; i++) {
    const month = i + 1;
    const row: Record<string, string | number> = {
      'Month': month,
      'Year': Math.ceil(month / 12),
      'Loan Balance': formatCurrency(data.schedules[i]?.balance || 0)
    };
    
    data.scenarios.forEach(scenario => {
      row[`Investment ${scenario.Scenario}`] = formatCurrency(scenario.trajectory[i] || 0);
      row[`Investment ${scenario.Scenario} (After Tax)`] = formatCurrency(scenario.trajectoryAfterTax[i] || 0);
    });
    
    investmentData.push(row);
  }
  
  const investmentWS = XLSX.utils.json_to_sheet(investmentData);
  XLSX.utils.book_append_sheet(workbook, investmentWS, 'Investment Trajectory');
  
  // 4. Yearly Breakdown Sheet
  const yearlyData = generateYearlyBreakdown(data.schedules, data.scenarios);
  const yearlyWS = XLSX.utils.json_to_sheet(yearlyData);
  XLSX.utils.book_append_sheet(workbook, yearlyWS, 'Yearly Breakdown');
  
  // 5. Prepayment Analysis Sheet
  const prepaymentData = generatePrepaymentAnalysis(data);
  const prepaymentWS = XLSX.utils.json_to_sheet(prepaymentData);
  XLSX.utils.book_append_sheet(workbook, prepaymentWS, 'Prepayment Analysis');
  
  // Generate and download the file
  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  
  const timestamp = new Date().toISOString().slice(0, 10);
  saveAs(blob, `Mortgage_vs_SIP_Analysis_${timestamp}.xlsx`);
}

// MF data upload functionality
export interface MFDataRow {
  date: string;
  nav: number;
}

export interface MFData {
  name: string;
  data: MFDataRow[];
}

export function parseMFExcelFile(file: File): Promise<MFData[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const funds: MFData[] = [];
        
        workbook.SheetNames.forEach(sheetName => {
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as (string | number)[][];
          
          // Skip empty sheets
          if (jsonData.length <= 1) return;
          
          // Find header row (look for Date and NAV columns)
          let headerRowIndex = -1;
          for (let i = 0; i < Math.min(5, jsonData.length); i++) {
            const row = jsonData[i];
            if (row.some(cell => String(cell).toLowerCase().includes('date')) &&
                row.some(cell => String(cell).toLowerCase().includes('nav'))) {
              headerRowIndex = i;
              break;
            }
          }
          
          if (headerRowIndex === -1) {
            console.warn(`No valid header found in sheet: ${sheetName}`);
            return;
          }
          
          const headers = jsonData[headerRowIndex].map(h => String(h).toLowerCase());
          const dateColIndex = headers.findIndex(h => h.includes('date'));
          const navColIndex = headers.findIndex(h => h.includes('nav'));
          
          if (dateColIndex === -1 || navColIndex === -1) {
            console.warn(`Missing date or NAV column in sheet: ${sheetName}`);
            return;
          }
          
          const fundData: MFDataRow[] = [];
          
          for (let i = headerRowIndex + 1; i < jsonData.length; i++) {
            const row = jsonData[i];
            if (!row || row.length === 0) continue;
            
            const dateValue = row[dateColIndex];
            const navValue = row[navColIndex];
            
            if (!dateValue || !navValue) continue;
            
            // Parse date
            let date: string;
            if (typeof dateValue === 'number') {
              // Excel date number
              const excelDate = new Date((dateValue - 25569) * 86400 * 1000);
              date = excelDate.toISOString().slice(0, 10);
            } else {
              // String date
              const parsedDate = new Date(String(dateValue));
              if (isNaN(parsedDate.getTime())) continue;
              date = parsedDate.toISOString().slice(0, 10);
            }
            
            // Parse NAV
            const nav = typeof navValue === 'number' ? navValue : parseFloat(String(navValue));
            if (isNaN(nav)) continue;
            
            fundData.push({ date, nav });
          }
          
          if (fundData.length > 0) {
            // Sort by date
            fundData.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
            funds.push({
              name: sheetName,
              data: fundData
            });
          }
        });
        
        resolve(funds);
      } catch (error) {
        reject(new Error(`Failed to parse Excel file: ${error instanceof Error ? error.message : 'Unknown error'}`));
      }
    };
    
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsArrayBuffer(file);
  });
}

// CSV parsing for MF data
export function parseMFCSVFile(file: File): Promise<MFData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const lines = text.split('\n').filter(line => line.trim());
        
        if (lines.length <= 1) {
          reject(new Error('CSV file is empty or has no data rows'));
          return;
        }
        
        // Find header row
        let headerRowIndex = -1;
        for (let i = 0; i < Math.min(5, lines.length); i++) {
          const headers = lines[i].split(',').map(h => h.trim().toLowerCase());
          if (headers.some(h => h.includes('date')) && headers.some(h => h.includes('nav'))) {
            headerRowIndex = i;
            break;
          }
        }
        
        if (headerRowIndex === -1) {
          reject(new Error('No valid header row found. Expected columns: Date, NAV'));
          return;
        }
        
        const headers = lines[headerRowIndex].split(',').map(h => h.trim().toLowerCase());
        const dateColIndex = headers.findIndex(h => h.includes('date'));
        const navColIndex = headers.findIndex(h => h.includes('nav'));
        
        const fundData: MFDataRow[] = [];
        
        for (let i = headerRowIndex + 1; i < lines.length; i++) {
          const values = lines[i].split(',').map(v => v.trim());
          if (values.length <= Math.max(dateColIndex, navColIndex)) continue;
          
          const dateStr = values[dateColIndex];
          const navStr = values[navColIndex];
          
          if (!dateStr || !navStr) continue;
          
          const date = new Date(dateStr);
          const nav = parseFloat(navStr);
          
          if (isNaN(date.getTime()) || isNaN(nav)) continue;
          
          fundData.push({
            date: date.toISOString().slice(0, 10),
            nav
          });
        }
        
        if (fundData.length === 0) {
          reject(new Error('No valid data rows found'));
          return;
        }
        
        // Sort by date
        fundData.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        
        resolve({
          name: file.name.replace(/\.[^/.]+$/, ''), // Remove file extension
          data: fundData
        });
      } catch (error) {
        reject(new Error(`Failed to parse CSV file: ${error instanceof Error ? error.message : 'Unknown error'}`));
      }
    };
    
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

// Utility to validate MF data
export function validateMFData(funds: MFData[]): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (funds.length === 0) {
    errors.push('No funds data provided');
    return { isValid: false, errors };
  }
  
  funds.forEach((fund, index) => {
    if (!fund.name || fund.name.trim() === '') {
      errors.push(`Fund ${index + 1}: Missing fund name`);
    }
    
    if (!fund.data || fund.data.length === 0) {
      errors.push(`Fund ${index + 1}: No data points`);
      return;
    }
    
    if (fund.data.length < 10) {
      errors.push(`Fund ${index + 1}: Too few data points (minimum 10 required)`);
    }
    
    // Check for date continuity and valid NAV values
    let prevDate: Date | null = null;
    fund.data.forEach((row, rowIndex) => {
      const currentDate = new Date(row.date);
      if (isNaN(currentDate.getTime())) {
        errors.push(`Fund ${index + 1}, Row ${rowIndex + 1}: Invalid date format`);
      }
      
      if (isNaN(row.nav) || row.nav <= 0) {
        errors.push(`Fund ${index + 1}, Row ${rowIndex + 1}: Invalid NAV value`);
      }
      
      if (prevDate && currentDate <= prevDate) {
        errors.push(`Fund ${index + 1}, Row ${rowIndex + 1}: Dates must be in ascending order`);
      }
      
      prevDate = currentDate;
    });
  });
  
  return { isValid: errors.length === 0, errors };
}
