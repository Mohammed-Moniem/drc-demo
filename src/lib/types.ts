export type UserRole = "ADMIN" | "HR" | "FINANCE" | "AUDITOR" | "EMPLOYEE";

export type StaffType = "NATIONAL" | "INTERNATIONAL";

export type PayrollStatus =
  | "DRAFT"
  | "IN_REVIEW"
  | "APPROVED"
  | "PAID"
  | "CANCELLED";

export type LoanStatus = "ACTIVE" | "PAID" | "CANCELLED";

export type TicketStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED";

export type TicketPriority = "LOW" | "MEDIUM" | "HIGH";

export type StatutoryType = "PAYE" | "SOCIAL_INSURANCE" | "ZAKAT";

export type AllowanceType = "FIXED" | "PERCENTAGE";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Employee {
  id: string;
  staffId: string;
  firstName: string;
  lastName: string;
  nationality: string;
  staffType: StaffType;
  location: string;
  department: string;
  grade: string;
  position: string;
  bankName: string;
  bankAccountNumber: string;
  iban?: string;
  taxNumber?: string;
  socialInsuranceNumber?: string;
  zakatNumber?: string;
  baseSalary: number;
  allowances: string[];
  isActive: boolean;
  hireDate: string;
  terminationDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AllowanceConfig {
  id: string;
  name: string;
  code: string;
  type: AllowanceType;
  value: number;
  appliesTo: string;
  isTaxable: boolean;
  createdAt: string;
}

export interface Loan {
  id: string;
  employeeId: string;
  principalAmount: number;
  remainingAmount: number;
  monthlyInstallment: number;
  startDate: string;
  endDate: string;
  status: LoanStatus;
  createdAt: string;
}

export interface PayrollRun {
  id: string;
  period: string;
  month: number;
  year: number;
  fxRate: number;
  status: PayrollStatus;
  createdBy: string;
  approvedBy?: string;
  totalGross: number;
  totalNet: number;
  totalTax: number;
  totalSocialInsurance: number;
  totalZakat: number;
  employeeCount: number;
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
  paidAt?: string;
}

export interface PayrollItemAllowance {
  name: string;
  amount: number;
  isTaxable: boolean;
}

export interface PayrollItem {
  id: string;
  payrollRunId: string;
  employeeId: string;
  staffId: string;
  employeeName: string;
  department: string;
  basicSalary: number;
  allowances: PayrollItemAllowance[];
  totalAllowances: number;
  overtime: number;
  arrears: number;
  loanDeduction: number;
  otherDeductions: number;
  grossSalary: number;
  incomeTax: number;
  socialInsurance: number;
  zakat: number;
  totalDeductions: number;
  netSalary: number;
  currency: string;
  notes?: string;
}

export interface StatutoryBracket {
  minIncome: number;
  maxIncome: number | null;
  rate: number;
  fixedAmount?: number;
}

export interface StatutoryConfig {
  id: string;
  type: StatutoryType;
  description: string;
  brackets?: StatutoryBracket[];
  flatRate?: number;
  threshold?: number;
  updatedAt: string;
  updatedBy: string;
}

export interface AuditLog {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  performedBy: string;
  performedByName: string;
  timestamp: string;
  oldValue?: string;
  newValue?: string;
  description: string;
}

export interface Setting {
  id: string;
  key: string;
  value: string;
  description: string;
  updatedAt: string;
  updatedBy: string;
}

export interface SupportTicket {
  id: string;
  title: string;
  description: string;
  createdBy: string;
  createdByName: string;
  status: TicketStatus;
  priority: TicketPriority;
  assignedTo?: string;
  resolution?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface DashboardStats {
  currentPeriod: string;
  currentPayrollStatus: PayrollStatus | null;
  currentPayrollNet: number;
  totalEmployees: number;
  nationalStaffCount: number;
  internationalStaffCount: number;
  openTicketsCount: number;
  activeLoansCount: number;
}

export interface PayrollTrendData {
  period: string;
  gross: number;
  net: number;
  deductions: number;
}

export interface DepartmentCostData {
  department: string;
  amount: number;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  type: "annual" | "sick" | "unpaid" | "emergency";
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
}
