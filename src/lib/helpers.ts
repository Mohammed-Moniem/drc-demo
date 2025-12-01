import type { StatutoryConfig, StatutoryBracket } from './types';

export function calculateIncomeTax(grossIncome: number, config: StatutoryConfig): number {
  if (!config.brackets || config.brackets.length === 0) {
    return 0;
  }

  let tax = 0;
  const sortedBrackets = [...config.brackets].sort((a, b) => a.minIncome - b.minIncome);

  for (const bracket of sortedBrackets) {
    if (grossIncome <= bracket.minIncome) {
      break;
    }

    const taxableInThisBracket = bracket.maxIncome
      ? Math.min(grossIncome, bracket.maxIncome) - bracket.minIncome
      : grossIncome - bracket.minIncome;

    if (taxableInThisBracket > 0) {
      if (bracket.fixedAmount !== undefined) {
        tax = bracket.fixedAmount;
      }
      tax += (taxableInThisBracket * bracket.rate) / 100;
    }
  }

  return Math.max(0, Math.round(tax * 100) / 100);
}

export function calculateSocialInsurance(grossIncome: number, config: StatutoryConfig): number {
  if (config.flatRate === undefined) {
    return 0;
  }

  const threshold = config.threshold || 0;
  const applicableIncome = Math.max(0, grossIncome - threshold);
  
  return Math.round(((applicableIncome * config.flatRate) / 100) * 100) / 100;
}

export function calculateZakat(grossIncome: number, config: StatutoryConfig): number {
  if (config.flatRate === undefined) {
    return 0;
  }

  const threshold = config.threshold || 0;
  
  if (grossIncome < threshold) {
    return 0;
  }

  return Math.round(((grossIncome * config.flatRate) / 100) * 100) / 100;
}

export function formatCurrency(amount: number, currency: string = 'SDG'): string {
  return `${currency} ${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-GB', { 
    day: '2-digit', 
    month: 'short', 
    year: 'numeric' 
  });
}

export function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleString('en-GB', { 
    day: '2-digit', 
    month: 'short', 
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function getPeriodDisplay(month: number, year: number): string {
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return `${monthNames[month - 1]} ${year}`;
}

export function calculateProRata(
  baseSalary: number, 
  workingDays: number, 
  totalDaysInMonth: number
): number {
  return Math.round((baseSalary * workingDays / totalDaysInMonth) * 100) / 100;
}

export function getDaysInMonth(month: number, year: number): number {
  return new Date(year, month, 0).getDate();
}

export function generateStaffId(prefix: string, sequence: number): string {
  return `${prefix}${String(sequence).padStart(5, '0')}`;
}

export function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  
  result.push(current.trim());
  return result;
}

export function generateCSV(headers: string[], rows: string[][]): string {
  const escape = (value: string) => {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };

  const csvLines = [
    headers.map(escape).join(','),
    ...rows.map(row => row.map(escape).join(','))
  ];

  return csvLines.join('\n');
}

export function downloadCSV(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  URL.revokeObjectURL(url);
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function validateRequired(value: string | number | undefined | null): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  return true;
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null;
      func(...args);
    };

    if (timeout) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(later, wait);
  };
}
