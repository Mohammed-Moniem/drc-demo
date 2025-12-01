import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import {
  mockEmployees,
  mockLeaveRequests,
  mockPayrollItems,
  mockPayrollRuns,
} from "@/lib/mockData";
import type {
  Employee,
  LeaveRequest,
  PayrollItem,
  PayrollRun,
} from "@/lib/types";
import { useKV } from "@github/spark/hooks";
import {
  Airplane,
  Bank,
  Calendar,
  ChartLine,
  Download,
  FileText,
  MapPin,
  Receipt,
  SignOut,
  Translate,
  TrendUp,
  User as UserIcon,
  Wallet,
} from "@phosphor-icons/react";
import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

interface EmployeeDashboardPageProps {
  employees?: Employee[];
  payrollRuns?: PayrollRun[];
  payrollItems?: PayrollItem[];
  leaveRequests?: LeaveRequest[];
}

export function EmployeeDashboardPage({
  employees: propEmployees,
  payrollRuns: propPayrollRuns,
  payrollItems: propPayrollItems,
  leaveRequests: propLeaveRequests,
}: EmployeeDashboardPageProps) {
  const { user, logout } = useAuth();
  const { t, isRTL, setLanguage, language } = useLanguage();

  const [kvEmployees, setKvEmployees] = useKV<Employee[]>("employees", []);
  const [kvPayrollRuns, setKvPayrollRuns] = useKV<PayrollRun[]>(
    "payroll-runs",
    []
  );
  const [kvPayrollItems, setKvPayrollItems] = useKV<PayrollItem[]>(
    "payroll-items",
    []
  );
  const [kvLeaveRequests, setKvLeaveRequests] = useKV<LeaveRequest[]>(
    "leave-requests",
    []
  );

  const employees = propEmployees || kvEmployees;
  const payrollRuns = propPayrollRuns || kvPayrollRuns;
  const payrollItems = propPayrollItems || kvPayrollItems;
  const leaveRequests = propLeaveRequests || kvLeaveRequests;

  // Keep setters for internal logic if needed, but rely on props for data if provided
  const setEmployees = setKvEmployees;
  const setPayrollRuns = setKvPayrollRuns;
  const setPayrollItems = setKvPayrollItems;
  const setLeaveRequests = setKvLeaveRequests;

  const [selectedPayslip, setSelectedPayslip] = useState<string | null>(null);
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    type: "annual" as LeaveRequest["type"],
    startDate: "",
    endDate: "",
    reason: "",
  });

  useEffect(() => {
    if (!employees || employees.length === 0) {
      setEmployees(mockEmployees);
    }
    if (!payrollRuns || payrollRuns.length === 0) {
      setPayrollRuns(mockPayrollRuns);
    }
    if (!payrollItems || payrollItems.length === 0) {
      setPayrollItems(mockPayrollItems);
    }
    if (!leaveRequests || leaveRequests.length === 0) {
      setLeaveRequests(mockLeaveRequests);
    }
  }, []);

  const employee = employees?.find(
    (emp) => emp.firstName + " " + emp.lastName === user?.name
  );

  const employeePayslips = (payrollItems || [])
    .filter((item) => item.employeeId === employee?.id)
    .sort((a, b) => {
      const runA = payrollRuns?.find((r) => r.id === a.payrollRunId);
      const runB = payrollRuns?.find((r) => r.id === b.payrollRunId);
      if (!runA || !runB) return 0;
      return (
        new Date(runB.createdAt).getTime() - new Date(runA.createdAt).getTime()
      );
    });

  const employeeLeaveRequests = (leaveRequests || [])
    .filter((req) => req.employeeId === employee?.id)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  const ytdSummary = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const yearPayslips = employeePayslips.filter((item) => {
      const run = payrollRuns?.find((r) => r.id === item.payrollRunId);
      if (!run) return false;
      return new Date(run.createdAt).getFullYear() === currentYear;
    });

    return {
      grossPay: yearPayslips.reduce((sum, item) => sum + item.grossSalary, 0),
      netPay: yearPayslips.reduce((sum, item) => sum + item.netSalary, 0),
      totalDeductions: yearPayslips.reduce(
        (sum, item) => sum + item.totalDeductions,
        0
      ),
      incomeTax: yearPayslips.reduce((sum, item) => sum + item.incomeTax, 0),
      socialInsurance: yearPayslips.reduce(
        (sum, item) => sum + item.socialInsurance,
        0
      ),
      zakat: yearPayslips.reduce((sum, item) => sum + item.zakat, 0),
    };
  }, [employeePayslips, payrollRuns]);

  const salaryHistoryData = useMemo(() => {
    return employeePayslips
      .slice(0, 12)
      .reverse()
      .map((item) => {
        const run = payrollRuns?.find((r) => r.id === item.payrollRunId);
        return {
          period: run?.period || "",
          gross: item.grossSalary,
          net: item.netSalary,
          deductions: item.totalDeductions,
        };
      });
  }, [employeePayslips, payrollRuns]);

  const deductionsBreakdown = useMemo(() => {
    if (!ytdSummary) return [];
    return [
      {
        name: "Income Tax",
        value: ytdSummary.incomeTax,
        color: "oklch(0.42 0.15 15)",
      },
      {
        name: "Social Insurance",
        value: ytdSummary.socialInsurance,
        color: "oklch(0.65 0.08 15)",
      },
      { name: "Zakat", value: ytdSummary.zakat, color: "oklch(0.55 0.10 15)" },
    ].filter((item) => item.value > 0);
  }, [ytdSummary]);

  const handleLeaveRequest = () => {
    if (
      !employee ||
      !leaveForm.startDate ||
      !leaveForm.endDate ||
      !leaveForm.reason
    ) {
      toast.error("Please fill all required fields");
      return;
    }

    const start = new Date(leaveForm.startDate);
    const end = new Date(leaveForm.endDate);
    const days =
      Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    if (days <= 0) {
      toast.error("End date must be after start date");
      return;
    }

    const newRequest: LeaveRequest = {
      id: `leave-${Date.now()}`,
      employeeId: employee.id,
      type: leaveForm.type,
      startDate: leaveForm.startDate,
      endDate: leaveForm.endDate,
      days,
      reason: leaveForm.reason,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    setLeaveRequests((current) => [...(current || []), newRequest]);
    toast.success("Leave request submitted successfully");
    setLeaveDialogOpen(false);
    setLeaveForm({ type: "annual", startDate: "", endDate: "", reason: "" });
  };

  const handleLanguageToggle = () => {
    setLanguage(language === "en" ? "ar" : "en");
    toast.success(
      language === "en" ? "تم التبديل إلى العربية" : "Switched to English"
    );
  };

  const generateTaxCertificate = () => {
    if (!employee) return;
    toast.success("Tax certificate generated. Ready for download.");
  };

  const selectedPayslipData = selectedPayslip
    ? employeePayslips.find((item) => item.id === selectedPayslip)
    : null;

  const selectedPayrollRun = selectedPayslipData
    ? payrollRuns?.find((run) => run.id === selectedPayslipData.payrollRunId)
    : null;

  const formatCurrency = (amount: number, currency: string = "SDG") => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<
      string,
      "default" | "secondary" | "destructive" | "outline"
    > = {
      DRAFT: "outline",
      IN_REVIEW: "secondary",
      APPROVED: "default",
      PAID: "default",
      CANCELLED: "destructive",
    };

    return (
      <Badge variant={variants[status] || "default"}>
        {status.replace("_", " ")}
      </Badge>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-semibold">
              {user?.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-semibold">{user?.name}</h1>
              <p className="text-sm text-muted-foreground">
                {employee?.position || "Employee"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={handleLanguageToggle}
            >
              <Translate />
            </Button>
            <Button variant="outline" onClick={logout}>
              <SignOut className={isRTL ? "ml-2" : "mr-2"} />
              {t("auth.logout")}
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="payslips">Payslips</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="leave">Time Off</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    YTD Gross Pay
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {formatCurrency(ytdSummary.grossPay)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Year to Date
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    YTD Net Pay
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">
                    {formatCurrency(ytdSummary.netPay)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    After Deductions
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Deductions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-destructive">
                    {formatCurrency(ytdSummary.totalDeductions)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Taxes & Insurance
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-1">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <UserIcon />
                    Personal Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {employee ? (
                    <>
                      <div>
                        <p className="text-sm text-muted-foreground">
                          Staff ID
                        </p>
                        <p className="font-medium">{employee.staffId}</p>
                      </div>
                      <Separator />
                      <div>
                        <p className="text-sm text-muted-foreground">
                          Department
                        </p>
                        <p className="font-medium">{employee.department}</p>
                      </div>
                      <Separator />
                      <div>
                        <p className="text-sm text-muted-foreground">
                          Position
                        </p>
                        <p className="font-medium">{employee.position}</p>
                      </div>
                      <Separator />
                      <div>
                        <p className="text-sm text-muted-foreground">
                          Location
                        </p>
                        <p className="font-medium flex items-center gap-2">
                          <MapPin size={16} />
                          {employee.location}
                        </p>
                      </div>
                      <Separator />
                      <div>
                        <p className="text-sm text-muted-foreground">
                          Hire Date
                        </p>
                        <p className="font-medium flex items-center gap-2">
                          <Calendar size={16} />
                          {formatDate(employee.hireDate)}
                        </p>
                      </div>
                      <Separator />
                      <div>
                        <p className="text-sm text-muted-foreground">
                          Base Salary
                        </p>
                        <p className="font-medium flex items-center gap-2">
                          <Wallet size={16} />
                          {formatCurrency(employee.baseSalary)}
                        </p>
                      </div>
                      <Separator />
                      <div>
                        <p className="text-sm text-muted-foreground">
                          Bank Details
                        </p>
                        <p className="font-medium flex items-center gap-2">
                          <Bank size={16} />
                          {employee.bankName}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                          {employee.bankAccountNumber}
                        </p>
                      </div>
                    </>
                  ) : (
                    <p className="text-muted-foreground">
                      No employee profile found.
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Receipt />
                    Recent Payslips
                  </CardTitle>
                  <CardDescription>Last 3 payments</CardDescription>
                </CardHeader>
                <CardContent>
                  {employeePayslips.length > 0 ? (
                    <div className="space-y-2">
                      {employeePayslips.slice(0, 3).map((payslip) => {
                        const payrollRun = payrollRuns?.find(
                          (r) => r.id === payslip.payrollRunId
                        );
                        return (
                          <Card key={payslip.id} className="bg-muted/30">
                            <CardContent className="py-3 px-4">
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-medium text-sm">
                                    {payrollRun?.period}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {formatDate(payrollRun?.createdAt || "")}
                                  </p>
                                </div>
                                <div className="text-right flex flex-col items-end gap-1">
                                  <p className="text-base font-bold text-primary">
                                    {formatCurrency(
                                      payslip.netSalary,
                                      payslip.currency
                                    )}
                                  </p>
                                  {getStatusBadge(
                                    payrollRun?.status || "DRAFT"
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-muted-foreground">
                      <Receipt size={48} className="mx-auto mb-4" />
                      <p>No payslips available yet.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="payslips" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Receipt />
                  All Payslips
                </CardTitle>
                <CardDescription>
                  View your complete payment history and download payslips
                </CardDescription>
              </CardHeader>
              <CardContent>
                {employeePayslips.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="font-semibold mb-3">Payment History</h3>
                      <ScrollArea className="h-[500px] pr-4">
                        <div className="space-y-2">
                          {employeePayslips.map((payslip) => {
                            const payrollRun = payrollRuns?.find(
                              (r) => r.id === payslip.payrollRunId
                            );
                            return (
                              <Card
                                key={payslip.id}
                                className={`cursor-pointer transition-colors ${
                                  selectedPayslip === payslip.id
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-muted/30 hover:bg-muted/50"
                                }`}
                                onClick={() => setSelectedPayslip(payslip.id)}
                              >
                                <CardContent className="py-3 px-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="font-medium">
                                      {payrollRun?.period}
                                    </span>
                                    {getStatusBadge(
                                      payrollRun?.status || "DRAFT"
                                    )}
                                  </div>
                                  <span className="text-sm">
                                    Net:{" "}
                                    {formatCurrency(
                                      payslip.netSalary,
                                      payslip.currency
                                    )}
                                  </span>
                                </CardContent>
                              </Card>
                            );
                          })}
                        </div>
                      </ScrollArea>
                    </div>

                    <div>
                      {selectedPayslipData && selectedPayrollRun ? (
                        <ScrollArea className="h-[500px]">
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <h3 className="font-semibold">Payslip Details</h3>
                              {getStatusBadge(selectedPayrollRun.status)}
                            </div>
                            <div className="space-y-3">
                              <Card className="bg-muted/50">
                                <CardContent className="py-3 px-4">
                                  <div className="space-y-2">
                                    <div>
                                      <p className="text-xs text-muted-foreground">
                                        Period
                                      </p>
                                      <p className="font-medium text-sm">
                                        {selectedPayrollRun.period}
                                      </p>
                                    </div>
                                    <Separator />
                                    <div>
                                      <p className="text-xs text-muted-foreground">
                                        Basic Salary
                                      </p>
                                      <p className="font-medium text-sm">
                                        {formatCurrency(
                                          selectedPayslipData.basicSalary,
                                          selectedPayslipData.currency
                                        )}
                                      </p>
                                    </div>
                                    {selectedPayslipData.allowances.length >
                                      0 && (
                                      <>
                                        <Separator />
                                        <div>
                                          <p className="text-xs text-muted-foreground mb-1">
                                            Allowances
                                          </p>
                                          {selectedPayslipData.allowances.map(
                                            (allowance, idx) => (
                                              <div
                                                key={idx}
                                                className="flex justify-between text-xs"
                                              >
                                                <span>{allowance.name}</span>
                                                <span>
                                                  {formatCurrency(
                                                    allowance.amount,
                                                    selectedPayslipData.currency
                                                  )}
                                                </span>
                                              </div>
                                            )
                                          )}
                                        </div>
                                      </>
                                    )}
                                    {selectedPayslipData.overtime > 0 && (
                                      <>
                                        <Separator />
                                        <div className="flex justify-between">
                                          <p className="text-xs text-muted-foreground">
                                            Overtime
                                          </p>
                                          <p className="font-medium text-sm">
                                            {formatCurrency(
                                              selectedPayslipData.overtime,
                                              selectedPayslipData.currency
                                            )}
                                          </p>
                                        </div>
                                      </>
                                    )}
                                    {selectedPayslipData.arrears > 0 && (
                                      <>
                                        <Separator />
                                        <div className="flex justify-between">
                                          <p className="text-xs text-muted-foreground">
                                            Arrears
                                          </p>
                                          <p className="font-medium text-sm">
                                            {formatCurrency(
                                              selectedPayslipData.arrears,
                                              selectedPayslipData.currency
                                            )}
                                          </p>
                                        </div>
                                      </>
                                    )}
                                    <Separator />
                                    <div className="flex justify-between">
                                      <p className="text-sm font-semibold">
                                        Gross Salary
                                      </p>
                                      <p className="font-semibold text-sm">
                                        {formatCurrency(
                                          selectedPayslipData.grossSalary,
                                          selectedPayslipData.currency
                                        )}
                                      </p>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>

                              <Card className="bg-muted/50">
                                <CardContent className="py-3 px-4">
                                  <h4 className="text-sm font-semibold mb-2">
                                    Deductions
                                  </h4>
                                  <div className="space-y-2">
                                    {selectedPayslipData.incomeTax > 0 && (
                                      <div className="flex justify-between text-xs">
                                        <span className="text-muted-foreground">
                                          Income Tax
                                        </span>
                                        <span className="text-destructive">
                                          {formatCurrency(
                                            selectedPayslipData.incomeTax,
                                            selectedPayslipData.currency
                                          )}
                                        </span>
                                      </div>
                                    )}
                                    {selectedPayslipData.socialInsurance >
                                      0 && (
                                      <div className="flex justify-between text-xs">
                                        <span className="text-muted-foreground">
                                          Social Insurance
                                        </span>
                                        <span className="text-destructive">
                                          {formatCurrency(
                                            selectedPayslipData.socialInsurance,
                                            selectedPayslipData.currency
                                          )}
                                        </span>
                                      </div>
                                    )}
                                    {selectedPayslipData.zakat > 0 && (
                                      <div className="flex justify-between text-xs">
                                        <span className="text-muted-foreground">
                                          Zakat
                                        </span>
                                        <span className="text-destructive">
                                          {formatCurrency(
                                            selectedPayslipData.zakat,
                                            selectedPayslipData.currency
                                          )}
                                        </span>
                                      </div>
                                    )}
                                    {selectedPayslipData.loanDeduction > 0 && (
                                      <div className="flex justify-between text-xs">
                                        <span className="text-muted-foreground">
                                          Loan Deduction
                                        </span>
                                        <span className="text-destructive">
                                          {formatCurrency(
                                            selectedPayslipData.loanDeduction,
                                            selectedPayslipData.currency
                                          )}
                                        </span>
                                      </div>
                                    )}
                                    {selectedPayslipData.otherDeductions >
                                      0 && (
                                      <div className="flex justify-between text-xs">
                                        <span className="text-muted-foreground">
                                          Other Deductions
                                        </span>
                                        <span className="text-destructive">
                                          {formatCurrency(
                                            selectedPayslipData.otherDeductions,
                                            selectedPayslipData.currency
                                          )}
                                        </span>
                                      </div>
                                    )}
                                    <Separator />
                                    <div className="flex justify-between">
                                      <p className="text-sm font-semibold">
                                        Total Deductions
                                      </p>
                                      <p className="font-semibold text-sm text-destructive">
                                        {formatCurrency(
                                          selectedPayslipData.totalDeductions,
                                          selectedPayslipData.currency
                                        )}
                                      </p>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>

                              <Card className="bg-primary/5 border-primary">
                                <CardContent className="py-3 px-4">
                                  <div className="flex justify-between items-center">
                                    <p className="font-bold">Net Salary</p>
                                    <p className="text-xl font-bold text-primary">
                                      {formatCurrency(
                                        selectedPayslipData.netSalary,
                                        selectedPayslipData.currency
                                      )}
                                    </p>
                                  </div>
                                </CardContent>
                              </Card>

                              {selectedPayslipData.notes && (
                                <Card>
                                  <CardContent className="py-3 px-4">
                                    <p className="text-xs text-muted-foreground mb-1">
                                      Notes
                                    </p>
                                    <p className="text-xs">
                                      {selectedPayslipData.notes}
                                    </p>
                                  </CardContent>
                                </Card>
                              )}

                              <Button className="w-full" variant="outline">
                                <Download className={isRTL ? "ml-2" : "mr-2"} />
                                Download Payslip
                              </Button>
                            </div>
                          </div>
                        </ScrollArea>
                      ) : (
                        <div className="flex items-center justify-center h-[500px] text-muted-foreground">
                          Select a payslip to view details
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Receipt
                      size={48}
                      className="mx-auto mb-4 text-muted-foreground"
                    />
                    <p className="text-muted-foreground">
                      No payslips available yet.
                    </p>
                    <p className="text-sm text-muted-foreground mt-2">
                      Your payslips will appear here once payroll is processed.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ChartLine />
                    Salary Trend
                  </CardTitle>
                  <CardDescription>Last 12 months</CardDescription>
                </CardHeader>
                <CardContent>
                  {salaryHistoryData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={salaryHistoryData}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="oklch(0.90 0.005 0)"
                        />
                        <XAxis
                          dataKey="period"
                          tick={{ fontSize: 12 }}
                          stroke="oklch(0.50 0 0)"
                        />
                        <YAxis
                          tick={{ fontSize: 12 }}
                          stroke="oklch(0.50 0 0)"
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "oklch(1 0 0)",
                            border: "1px solid oklch(0.90 0.005 0)",
                            borderRadius: "0.5rem",
                          }}
                        />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="gross"
                          stroke="oklch(0.42 0.15 15)"
                          strokeWidth={2}
                          name="Gross Pay"
                          dot={{ fill: "oklch(0.42 0.15 15)" }}
                        />
                        <Line
                          type="monotone"
                          dataKey="net"
                          stroke="oklch(0.55 0.10 15)"
                          strokeWidth={2}
                          name="Net Pay"
                          dot={{ fill: "oklch(0.55 0.10 15)" }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                      No salary data available
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendUp />
                    Deductions Breakdown
                  </CardTitle>
                  <CardDescription>Year to date distribution</CardDescription>
                </CardHeader>
                <CardContent>
                  {deductionsBreakdown.length > 0 ? (
                    <div className="space-y-4">
                      <ResponsiveContainer width="100%" height={200}>
                        <PieChart>
                          <Pie
                            data={deductionsBreakdown}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={80}
                            fill="oklch(0.42 0.15 15)"
                            dataKey="value"
                          >
                            {deductionsBreakdown.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "oklch(1 0 0)",
                              border: "1px solid oklch(0.90 0.005 0)",
                              borderRadius: "0.5rem",
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="space-y-2">
                        {deductionsBreakdown.map((item) => (
                          <div
                            key={item.name}
                            className="flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2">
                              <div
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="text-sm">{item.name}</span>
                            </div>
                            <span className="text-sm font-medium">
                              {formatCurrency(item.value)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                      No deduction data available
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Year-to-Date Summary</CardTitle>
                <CardDescription>
                  Complete earnings and deductions for{" "}
                  {new Date().getFullYear()}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      Gross Earnings
                    </p>
                    <p className="text-2xl font-bold">
                      {formatCurrency(ytdSummary.grossPay)}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      Total Deductions
                    </p>
                    <p className="text-2xl font-bold text-destructive">
                      {formatCurrency(ytdSummary.totalDeductions)}
                    </p>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Income Tax:
                        </span>
                        <span>{formatCurrency(ytdSummary.incomeTax)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Social Insurance:
                        </span>
                        <span>
                          {formatCurrency(ytdSummary.socialInsurance)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Zakat:</span>
                        <span>{formatCurrency(ytdSummary.zakat)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      Net Earnings
                    </p>
                    <p className="text-2xl font-bold text-primary">
                      {formatCurrency(ytdSummary.netPay)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="leave" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold">Time Off Requests</h2>
                <p className="text-muted-foreground">
                  Submit and track your leave requests
                </p>
              </div>
              <Dialog open={leaveDialogOpen} onOpenChange={setLeaveDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Airplane className={isRTL ? "ml-2" : "mr-2"} />
                    Request Leave
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Submit Leave Request</DialogTitle>
                    <DialogDescription>
                      Fill in the details for your time off request
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="leave-type">Leave Type</Label>
                      <Select
                        value={leaveForm.type}
                        onValueChange={(value) =>
                          setLeaveForm({
                            ...leaveForm,
                            type: value as LeaveRequest["type"],
                          })
                        }
                      >
                        <SelectTrigger id="leave-type">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="annual">Annual Leave</SelectItem>
                          <SelectItem value="sick">Sick Leave</SelectItem>
                          <SelectItem value="unpaid">Unpaid Leave</SelectItem>
                          <SelectItem value="emergency">
                            Emergency Leave
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="start-date">Start Date</Label>
                        <input
                          id="start-date"
                          type="date"
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                          value={leaveForm.startDate}
                          onChange={(e) =>
                            setLeaveForm({
                              ...leaveForm,
                              startDate: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="end-date">End Date</Label>
                        <input
                          id="end-date"
                          type="date"
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                          value={leaveForm.endDate}
                          onChange={(e) =>
                            setLeaveForm({
                              ...leaveForm,
                              endDate: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reason">Reason</Label>
                      <Textarea
                        id="reason"
                        placeholder="Provide a brief reason for your leave request..."
                        value={leaveForm.reason}
                        onChange={(e) =>
                          setLeaveForm({ ...leaveForm, reason: e.target.value })
                        }
                        rows={4}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      onClick={() => setLeaveDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button onClick={handleLeaveRequest}>Submit Request</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {employeeLeaveRequests.length > 0 ? (
                employeeLeaveRequests.map((request) => (
                  <Card key={request.id}>
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold capitalize">
                              {request.type.replace("-", " ")} Leave
                            </h3>
                            <Badge
                              variant={
                                request.status === "approved"
                                  ? "default"
                                  : request.status === "rejected"
                                  ? "destructive"
                                  : "secondary"
                              }
                            >
                              {request.status.toUpperCase()}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {formatDate(request.startDate)} -{" "}
                            {formatDate(request.endDate)} ({request.days}{" "}
                            {request.days === 1 ? "day" : "days"})
                          </p>
                          <p className="text-sm mt-2">{request.reason}</p>
                          <p className="text-xs text-muted-foreground mt-2">
                            Submitted on {formatDate(request.createdAt)}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <Airplane
                      size={48}
                      className="text-muted-foreground mb-4"
                    />
                    <p className="text-muted-foreground">
                      No leave requests yet
                    </p>
                    <p className="text-sm text-muted-foreground mt-2">
                      Click "Request Leave" to submit your first request
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="documents" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText />
                  Employee Documents
                </CardTitle>
                <CardDescription>
                  Access your employment documents and certificates
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card className="bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer">
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <FileText size={32} className="text-primary" />
                          <div>
                            <p className="font-semibold">Employment Contract</p>
                            <p className="text-sm text-muted-foreground">
                              PDF Document
                            </p>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon">
                          <Download />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  <Card
                    className="bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={generateTaxCertificate}
                  >
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <FileText size={32} className="text-primary" />
                          <div>
                            <p className="font-semibold">Tax Certificate</p>
                            <p className="text-sm text-muted-foreground">
                              YTD {new Date().getFullYear()}
                            </p>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon">
                          <Download />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer">
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <FileText size={32} className="text-primary" />
                          <div>
                            <p className="font-semibold">Salary Certificate</p>
                            <p className="text-sm text-muted-foreground">
                              Current
                            </p>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon">
                          <Download />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer">
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <FileText size={32} className="text-primary" />
                          <div>
                            <p className="font-semibold">Employment Letter</p>
                            <p className="text-sm text-muted-foreground">
                              Verification
                            </p>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon">
                          <Download />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
