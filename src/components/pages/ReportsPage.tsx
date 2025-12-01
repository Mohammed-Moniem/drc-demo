import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  downloadCSV,
  formatCurrency,
  generateCSV,
  getPeriodDisplay,
} from "@/lib/helpers";
import type { Employee, PayrollItem, PayrollRun } from "@/lib/types";
import { useKV } from "@github/spark/hooks";
import {
  ChartBar,
  Download,
  Info,
  Money,
  TrendUp,
  Users,
} from "@phosphor-icons/react";
import { useState } from "react";
import {
  Bar,
  BarChart,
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

interface ReportsPageProps {
  payrollRuns?: PayrollRun[];
  employees?: Employee[];
  payrollItems?: PayrollItem[];
}

export function ReportsPage({
  payrollRuns: propPayrollRuns,
  employees: propEmployees,
  payrollItems: propPayrollItems,
}: ReportsPageProps) {
  const [kvPayrollRuns] = useKV<PayrollRun[]>("payroll-runs", []);
  const [kvEmployees] = useKV<Employee[]>("employees", []);
  const [kvPayrollItems] = useKV<PayrollItem[]>("payroll-items", []);

  const payrollRuns = propPayrollRuns || kvPayrollRuns;
  const employees = propEmployees || kvEmployees;
  const payrollItems = propPayrollItems || kvPayrollItems;

  const [selectedYear, setSelectedYear] = useState<number>(
    new Date().getFullYear()
  );
  const [selectedPeriod, setSelectedPeriod] = useState<string>("");
  const [isExporting, setIsExporting] = useState<string | null>(null);

  const currentYear = new Date().getFullYear();
  const payrollYears =
    payrollRuns && payrollRuns.length > 0
      ? Array.from(new Set(payrollRuns.map((pr) => pr.year)))
      : [];
  const years =
    payrollYears.length > 0
      ? payrollYears.sort((a, b) => b - a)
      : [currentYear, currentYear - 1, currentYear - 2];

  const periodsForYear =
    payrollRuns
      ?.filter((pr) => pr.year === selectedYear)
      ?.map((pr) => ({
        value: pr.id,
        label: getPeriodDisplay(pr.month, pr.year),
      })) || [];

  const yearlyData =
    payrollRuns && payrollRuns.length > 0
      ? payrollRuns
          .filter((pr) => pr.year === selectedYear)
          .sort((a, b) => a.month - b.month)
          .map((pr) => ({
            month: getPeriodDisplay(pr.month, pr.year)
              .split(" ")[0]
              .substring(0, 3),
            gross: pr.totalGross,
            net: pr.totalNet,
            tax: pr.totalTax,
            socialInsurance: pr.totalSocialInsurance,
            zakat: pr.totalZakat,
            totalDeductions:
              pr.totalTax + pr.totalSocialInsurance + pr.totalZakat,
          }))
      : [];

  const departmentCosts =
    employees && employees.length > 0
      ? employees.reduce((acc, emp) => {
          if (!emp.isActive) return acc;
          const dept = emp.department || "Unassigned";
          if (!acc[dept]) {
            acc[dept] = { department: dept, cost: 0, count: 0 };
          }
          acc[dept].cost += emp.baseSalary;
          acc[dept].count += 1;
          return acc;
        }, {} as Record<string, { department: string; cost: number; count: number }>)
      : {};

  const departmentData = Object.values(departmentCosts);

  const locationCosts =
    employees && employees.length > 0
      ? employees.reduce((acc, emp) => {
          if (!emp.isActive) return acc;
          const loc = emp.location || "Unassigned";
          if (!acc[loc]) {
            acc[loc] = { location: loc, cost: 0, count: 0 };
          }
          acc[loc].cost += emp.baseSalary;
          acc[loc].count += 1;
          return acc;
        }, {} as Record<string, { location: string; cost: number; count: number }>)
      : {};

  const locationData = Object.values(locationCosts);

  const staffTypeData = [
    {
      name: "National Staff",
      value:
        employees && employees.length > 0
          ? employees.filter((e) => e.isActive && e.staffType === "NATIONAL")
              .length
          : 0,
      cost:
        employees && employees.length > 0
          ? employees
              .filter((e) => e.isActive && e.staffType === "NATIONAL")
              .reduce((sum, e) => sum + e.baseSalary, 0)
          : 0,
      color: "oklch(0.42 0.15 15)",
    },
    {
      name: "International Staff",
      value:
        employees && employees.length > 0
          ? employees.filter(
              (e) => e.isActive && e.staffType === "INTERNATIONAL"
            ).length
          : 0,
      cost:
        employees && employees.length > 0
          ? employees
              .filter((e) => e.isActive && e.staffType === "INTERNATIONAL")
              .reduce((sum, e) => sum + e.baseSalary, 0)
          : 0,
      color: "oklch(0.65 0.12 40)",
    },
  ];

  const deductionBreakdown = yearlyData.reduce(
    (acc, curr) => {
      acc.tax += curr.tax;
      acc.socialInsurance += curr.socialInsurance;
      acc.zakat += curr.zakat;
      return acc;
    },
    { tax: 0, socialInsurance: 0, zakat: 0 }
  );

  const deductionPieData = [
    {
      name: "Income Tax",
      value: deductionBreakdown.tax,
      color: "oklch(0.55 0.22 25)",
    },
    {
      name: "Social Insurance",
      value: deductionBreakdown.socialInsurance,
      color: "oklch(0.42 0.15 15)",
    },
    {
      name: "Zakat",
      value: deductionBreakdown.zakat,
      color: "oklch(0.65 0.12 40)",
    },
  ];

  const exportPayrollSummary = async () => {
    if (!payrollRuns || payrollRuns.length === 0) {
      toast.error("No payroll data to export");
      return;
    }

    setIsExporting("payroll-summary");

    try {
      const headers = [
        "Period",
        "Status",
        "Employee Count",
        "Total Gross",
        "Total Tax",
        "Total Social Insurance",
        "Total Zakat",
        "Total Deductions",
        "Total Net",
      ];

      const rows = payrollRuns
        .filter((pr) => pr.year === selectedYear)
        .sort((a, b) => a.month - b.month)
        .map((pr) => [
          getPeriodDisplay(pr.month, pr.year),
          pr.status,
          pr.employeeCount.toString(),
          pr.totalGross.toFixed(2),
          pr.totalTax.toFixed(2),
          pr.totalSocialInsurance.toFixed(2),
          pr.totalZakat.toFixed(2),
          (pr.totalTax + pr.totalSocialInsurance + pr.totalZakat).toFixed(2),
          pr.totalNet.toFixed(2),
        ]);

      const csv = generateCSV(headers, rows);
      downloadCSV(`payroll-summary-${selectedYear}.csv`, csv);
      toast.success("Payroll summary exported successfully");
    } catch (error) {
      toast.error("Failed to export payroll summary");
    } finally {
      setIsExporting(null);
    }
  };

  const exportDepartmentCosts = async () => {
    if (!departmentData || departmentData.length === 0) {
      toast.error("No department data to export");
      return;
    }

    setIsExporting("department-costs");

    try {
      const headers = [
        "Department",
        "Employee Count",
        "Total Monthly Cost",
        "Average Salary",
      ];
      const rows = departmentData.map((dept) => [
        dept.department,
        dept.count.toString(),
        dept.cost.toFixed(2),
        (dept.cost / dept.count).toFixed(2),
      ]);

      const csv = generateCSV(headers, rows);
      downloadCSV(`department-costs-${selectedYear}.csv`, csv);
      toast.success("Department costs exported successfully");
    } catch (error) {
      toast.error("Failed to export department costs");
    } finally {
      setIsExporting(null);
    }
  };

  const exportStatutoryReport = async () => {
    if (!yearlyData || yearlyData.length === 0) {
      toast.error("No statutory data to export");
      return;
    }

    setIsExporting("statutory-report");

    try {
      const headers = [
        "Month",
        "Total Tax",
        "Total Social Insurance",
        "Total Zakat",
        "Total Statutory",
      ];
      const rows = yearlyData.map((data) => [
        data.month,
        data.tax.toFixed(2),
        data.socialInsurance.toFixed(2),
        data.zakat.toFixed(2),
        (data.tax + data.socialInsurance + data.zakat).toFixed(2),
      ]);

      const csv = generateCSV(headers, rows);
      downloadCSV(`statutory-report-${selectedYear}.csv`, csv);
      toast.success("Statutory report exported successfully");
    } catch (error) {
      toast.error("Failed to export statutory report");
    } finally {
      setIsExporting(null);
    }
  };

  const exportPayrollDetail = async () => {
    if (!selectedPeriod) {
      toast.error("Please select a period first");
      return;
    }

    setIsExporting("payroll-detail");

    try {
      const items =
        payrollItems?.filter((pi) => pi.payrollRunId === selectedPeriod) || [];

      if (items.length === 0) {
        toast.error("No payroll items found for selected period");
        return;
      }

      const headers = [
        "Staff ID",
        "Employee Name",
        "Department",
        "Basic Salary",
        "Allowances",
        "Overtime",
        "Arrears",
        "Gross Salary",
        "Income Tax",
        "Social Insurance",
        "Zakat",
        "Loan Deduction",
        "Other Deductions",
        "Total Deductions",
        "Net Salary",
      ];

      const rows = items.map((item) => [
        item.staffId,
        item.employeeName,
        item.department,
        item.basicSalary.toFixed(2),
        item.totalAllowances.toFixed(2),
        item.overtime.toFixed(2),
        item.arrears.toFixed(2),
        item.grossSalary.toFixed(2),
        item.incomeTax.toFixed(2),
        item.socialInsurance.toFixed(2),
        item.zakat.toFixed(2),
        item.loanDeduction.toFixed(2),
        item.otherDeductions.toFixed(2),
        item.totalDeductions.toFixed(2),
        item.netSalary.toFixed(2),
      ]);

      const csv = generateCSV(headers, rows);
      const period = payrollRuns?.find((pr) => pr.id === selectedPeriod);
      const filename = period
        ? `payroll-detail-${period.year}-${String(period.month).padStart(
            2,
            "0"
          )}.csv`
        : `payroll-detail.csv`;
      downloadCSV(filename, csv);
      toast.success("Payroll detail exported successfully");
    } catch (error) {
      toast.error("Failed to export payroll detail");
    } finally {
      setIsExporting(null);
    }
  };

  return (
    <div className="p-6 lg:p-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-foreground tracking-tight">
            Reports & Analytics
          </h1>
          <p className="text-muted-foreground mt-1">
            Comprehensive payroll and cost analysis
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <Label htmlFor="year-select">Year:</Label>
          <Select
            value={selectedYear.toString()}
            onValueChange={(value) => setSelectedYear(Number(value))}
          >
            <SelectTrigger id="year-select" className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((year) => (
                <SelectItem key={year} value={year.toString()}>
                  {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 px-3 py-2 rounded-md">
          <Info size={16} />
          <span>Reports showing data for {selectedYear}</span>
        </div>
      </div>

      <Tabs defaultValue="payroll" className="space-y-6">
        <TabsList>
          <TabsTrigger value="payroll">
            <Money className="mr-2" size={16} />
            Payroll Analysis
          </TabsTrigger>
          <TabsTrigger value="statutory">
            <ChartBar className="mr-2" size={16} />
            Statutory Reports
          </TabsTrigger>
          <TabsTrigger value="cost">
            <TrendUp className="mr-2" size={16} />
            Cost Analysis
          </TabsTrigger>
          <TabsTrigger value="headcount">
            <Users className="mr-2" size={16} />
            Headcount
          </TabsTrigger>
        </TabsList>

        <TabsContent value="payroll" className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Payroll Summary</h2>
            <Button
              onClick={exportPayrollSummary}
              variant="outline"
              disabled={isExporting === "payroll-summary"}
            >
              <Download className="mr-2" size={16} />
              {isExporting === "payroll-summary"
                ? "Exporting..."
                : "Export Summary"}
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Gross vs Net Payroll Trend</CardTitle>
                <CardDescription>
                  Monthly comparison for {selectedYear}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {yearlyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart
                      data={yearlyData}
                      margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="oklch(0.90 0.005 0)"
                        opacity={0.5}
                      />
                      <XAxis
                        dataKey="month"
                        tick={{ fill: "oklch(0.45 0 0)", fontSize: 12 }}
                        stroke="oklch(0.90 0.005 0)"
                      />
                      <YAxis
                        tick={{ fill: "oklch(0.45 0 0)", fontSize: 12 }}
                        tickFormatter={(value) =>
                          `${(value / 1000).toFixed(0)}K`
                        }
                        stroke="oklch(0.90 0.005 0)"
                      />
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{
                          backgroundColor: "oklch(0.98 0 0)",
                          border: "1px solid oklch(0.90 0.005 0)",
                          borderRadius: "0.5rem",
                          padding: "8px 12px",
                        }}
                      />
                      <Legend wrapperStyle={{ paddingTop: "20px" }} />
                      <Line
                        type="monotone"
                        dataKey="gross"
                        stroke="oklch(0.42 0.15 15)"
                        strokeWidth={3}
                        name="Gross Salary"
                        dot={{ r: 4, fill: "oklch(0.42 0.15 15)" }}
                        activeDot={{ r: 6 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="net"
                        stroke="oklch(0.65 0.12 40)"
                        strokeWidth={3}
                        name="Net Salary"
                        dot={{ r: 4, fill: "oklch(0.65 0.12 40)" }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex flex-col items-center justify-center text-muted-foreground gap-3">
                    <ChartBar size={48} className="text-muted-foreground/50" />
                    <div className="text-center">
                      <p className="font-medium">No payroll data available</p>
                      <p className="text-sm mt-1">
                        Create a payroll run for {selectedYear} to see trends
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Total Deductions by Month</CardTitle>
                <CardDescription>
                  All statutory deductions for {selectedYear}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {yearlyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                      data={yearlyData}
                      margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="oklch(0.90 0.005 0)"
                        opacity={0.5}
                      />
                      <XAxis
                        dataKey="month"
                        tick={{ fill: "oklch(0.45 0 0)", fontSize: 12 }}
                        stroke="oklch(0.90 0.005 0)"
                      />
                      <YAxis
                        tick={{ fill: "oklch(0.45 0 0)", fontSize: 12 }}
                        tickFormatter={(value) =>
                          `${(value / 1000).toFixed(0)}K`
                        }
                        stroke="oklch(0.90 0.005 0)"
                      />
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{
                          backgroundColor: "oklch(0.98 0 0)",
                          border: "1px solid oklch(0.90 0.005 0)",
                          borderRadius: "0.5rem",
                          padding: "8px 12px",
                        }}
                      />
                      <Bar
                        dataKey="totalDeductions"
                        fill="oklch(0.55 0.22 25)"
                        name="Total Deductions"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex flex-col items-center justify-center text-muted-foreground gap-3">
                    <ChartBar size={48} className="text-muted-foreground/50" />
                    <div className="text-center">
                      <p className="font-medium">No deduction data available</p>
                      <p className="text-sm mt-1">
                        Deductions will appear once payroll is processed
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>Detailed Payroll Export</CardTitle>
                  <CardDescription>
                    Export complete payroll breakdown for a specific period
                  </CardDescription>
                </div>
                <Button
                  onClick={exportPayrollDetail}
                  disabled={!selectedPeriod || isExporting === "payroll-detail"}
                  variant="outline"
                >
                  <Download className="mr-2" size={16} />
                  {isExporting === "payroll-detail"
                    ? "Exporting..."
                    : "Export Detail"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Label htmlFor="period-select">Select Period:</Label>
                <Select
                  value={selectedPeriod}
                  onValueChange={setSelectedPeriod}
                  disabled={periodsForYear.length === 0}
                >
                  <SelectTrigger id="period-select" className="w-64">
                    <SelectValue
                      placeholder={
                        periodsForYear.length === 0
                          ? "No periods available"
                          : "Choose a payroll period"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {periodsForYear.length > 0 ? (
                      periodsForYear.map((period) => (
                        <SelectItem key={period.value} value={period.value}>
                          {period.label}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="none" disabled>
                        No payroll periods for {selectedYear}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
              {periodsForYear.length === 0 && (
                <p className="text-sm text-muted-foreground mt-3">
                  Create payroll runs for {selectedYear} to export detailed
                  reports.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="statutory" className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">
              Statutory Compliance Reports
            </h2>
            <Button
              onClick={exportStatutoryReport}
              variant="outline"
              disabled={isExporting === "statutory-report"}
            >
              <Download className="mr-2" size={16} />
              {isExporting === "statutory-report"
                ? "Exporting..."
                : "Export Statutory"}
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Statutory Deductions Breakdown</CardTitle>
                <CardDescription>
                  Tax, Social Insurance, and Zakat for {selectedYear}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {yearlyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                      data={yearlyData}
                      margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="oklch(0.90 0.005 0)"
                        opacity={0.5}
                      />
                      <XAxis
                        dataKey="month"
                        tick={{ fill: "oklch(0.45 0 0)", fontSize: 12 }}
                        stroke="oklch(0.90 0.005 0)"
                      />
                      <YAxis
                        tick={{ fill: "oklch(0.45 0 0)", fontSize: 12 }}
                        tickFormatter={(value) =>
                          `${(value / 1000).toFixed(0)}K`
                        }
                        stroke="oklch(0.90 0.005 0)"
                      />
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{
                          backgroundColor: "oklch(0.98 0 0)",
                          border: "1px solid oklch(0.90 0.005 0)",
                          borderRadius: "0.5rem",
                          padding: "8px 12px",
                        }}
                      />
                      <Legend wrapperStyle={{ paddingTop: "20px" }} />
                      <Bar
                        dataKey="tax"
                        fill="oklch(0.55 0.22 25)"
                        name="Income Tax"
                        stackId="a"
                        radius={[0, 0, 0, 0]}
                      />
                      <Bar
                        dataKey="socialInsurance"
                        fill="oklch(0.42 0.15 15)"
                        name="Social Insurance"
                        stackId="a"
                        radius={[0, 0, 0, 0]}
                      />
                      <Bar
                        dataKey="zakat"
                        fill="oklch(0.65 0.12 40)"
                        name="Zakat"
                        stackId="a"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex flex-col items-center justify-center text-muted-foreground gap-3">
                    <ChartBar size={48} className="text-muted-foreground/50" />
                    <div className="text-center">
                      <p className="font-medium">No statutory data available</p>
                      <p className="text-sm mt-1">
                        Process payroll to see statutory deductions breakdown
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Annual Statutory Distribution</CardTitle>
                <CardDescription>
                  Total deductions by type for {selectedYear}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {yearlyData.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart
                        margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
                      >
                        <Pie
                          data={deductionPieData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) =>
                            `${name}: ${(percent * 100).toFixed(1)}%`
                          }
                          outerRadius={90}
                          fill="#8884d8"
                          dataKey="value"
                          strokeWidth={2}
                          stroke="oklch(0.98 0 0)"
                        >
                          {deductionPieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value: number) => formatCurrency(value)}
                          contentStyle={{
                            backgroundColor: "oklch(0.98 0 0)",
                            border: "1px solid oklch(0.90 0.005 0)",
                            borderRadius: "0.5rem",
                            padding: "8px 12px",
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="mt-4 space-y-2 border-t pt-4">
                      <div className="flex justify-between text-sm">
                        <span>Total Tax:</span>
                        <span className="font-semibold tabular-nums">
                          {formatCurrency(deductionBreakdown.tax)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Total Social Insurance:</span>
                        <span className="font-semibold tabular-nums">
                          {formatCurrency(deductionBreakdown.socialInsurance)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Total Zakat:</span>
                        <span className="font-semibold tabular-nums">
                          {formatCurrency(deductionBreakdown.zakat)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm font-bold border-t pt-2 mt-2">
                        <span>Grand Total:</span>
                        <span className="tabular-nums">
                          {formatCurrency(
                            deductionBreakdown.tax +
                              deductionBreakdown.socialInsurance +
                              deductionBreakdown.zakat
                          )}
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="h-[300px] flex flex-col items-center justify-center text-muted-foreground gap-3">
                    <ChartBar size={48} className="text-muted-foreground/50" />
                    <div className="text-center">
                      <p className="font-medium">
                        No distribution data available
                      </p>
                      <p className="text-sm mt-1">
                        Annual statutory distribution will appear here
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="cost" className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">
              Cost Analysis by Structure
            </h2>
            <Button
              onClick={exportDepartmentCosts}
              variant="outline"
              disabled={isExporting === "department-costs"}
            >
              <Download className="mr-2" size={16} />
              {isExporting === "department-costs"
                ? "Exporting..."
                : "Export Costs"}
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Cost by Department</CardTitle>
                <CardDescription>
                  Monthly base salary costs per department
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {departmentData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                      data={departmentData}
                      layout="vertical"
                      margin={{ top: 5, right: 30, left: 5, bottom: 5 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="oklch(0.90 0.005 0)"
                        opacity={0.5}
                      />
                      <XAxis
                        type="number"
                        tick={{ fill: "oklch(0.45 0 0)", fontSize: 12 }}
                        tickFormatter={(value) =>
                          `${(value / 1000).toFixed(0)}K`
                        }
                        stroke="oklch(0.90 0.005 0)"
                      />
                      <YAxis
                        type="category"
                        dataKey="department"
                        tick={{ fill: "oklch(0.45 0 0)", fontSize: 11 }}
                        width={100}
                        stroke="oklch(0.90 0.005 0)"
                      />
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{
                          backgroundColor: "oklch(0.98 0 0)",
                          border: "1px solid oklch(0.90 0.005 0)",
                          borderRadius: "0.5rem",
                          padding: "8px 12px",
                        }}
                      />
                      <Bar
                        dataKey="cost"
                        fill="oklch(0.42 0.15 15)"
                        name="Monthly Cost"
                        radius={[0, 4, 4, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex flex-col items-center justify-center text-muted-foreground gap-3">
                    <Users size={48} className="text-muted-foreground/50" />
                    <div className="text-center">
                      <p className="font-medium">No department data</p>
                      <p className="text-sm mt-1">
                        Add employees to see cost breakdown by department
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Cost by Location</CardTitle>
                <CardDescription>
                  Monthly base salary costs per location
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {locationData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                      data={locationData}
                      layout="vertical"
                      margin={{ top: 5, right: 30, left: 5, bottom: 5 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="oklch(0.90 0.005 0)"
                        opacity={0.5}
                      />
                      <XAxis
                        type="number"
                        tick={{ fill: "oklch(0.45 0 0)", fontSize: 12 }}
                        tickFormatter={(value) =>
                          `${(value / 1000).toFixed(0)}K`
                        }
                        stroke="oklch(0.90 0.005 0)"
                      />
                      <YAxis
                        type="category"
                        dataKey="location"
                        tick={{ fill: "oklch(0.45 0 0)", fontSize: 11 }}
                        width={100}
                        stroke="oklch(0.90 0.005 0)"
                      />
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{
                          backgroundColor: "oklch(0.98 0 0)",
                          border: "1px solid oklch(0.90 0.005 0)",
                          borderRadius: "0.5rem",
                          padding: "8px 12px",
                        }}
                      />
                      <Bar
                        dataKey="cost"
                        fill="oklch(0.65 0.12 40)"
                        name="Monthly Cost"
                        radius={[0, 4, 4, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex flex-col items-center justify-center text-muted-foreground gap-3">
                    <Users size={48} className="text-muted-foreground/50" />
                    <div className="text-center">
                      <p className="font-medium">No location data</p>
                      <p className="text-sm mt-1">
                        Add employees to see cost breakdown by location
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Cost by Staff Type</CardTitle>
              <CardDescription>
                Comparison of National vs International staff costs
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {staffTypeData.map((type) => (
                  <div key={type.name} className="p-4 bg-muted/50 rounded-lg">
                    <h3 className="font-semibold mb-2">{type.name}</h3>
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          Headcount:
                        </span>
                        <span className="font-semibold tabular-nums">
                          {type.value}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          Total Cost:
                        </span>
                        <span className="font-semibold tabular-nums">
                          {formatCurrency(type.cost)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          Average Salary:
                        </span>
                        <span className="font-semibold tabular-nums">
                          {type.value > 0
                            ? formatCurrency(type.cost / type.value)
                            : formatCurrency(0)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="headcount" className="space-y-6">
          <h2 className="text-xl font-semibold">Headcount Reports</h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Headcount by Department</CardTitle>
                <CardDescription>
                  Employee distribution across departments
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {departmentData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                      data={departmentData}
                      layout="vertical"
                      margin={{ top: 5, right: 30, left: 5, bottom: 5 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="oklch(0.90 0.005 0)"
                        opacity={0.5}
                      />
                      <XAxis
                        type="number"
                        tick={{ fill: "oklch(0.45 0 0)", fontSize: 12 }}
                        stroke="oklch(0.90 0.005 0)"
                        allowDecimals={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="department"
                        tick={{ fill: "oklch(0.45 0 0)", fontSize: 11 }}
                        width={100}
                        stroke="oklch(0.90 0.005 0)"
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "oklch(0.98 0 0)",
                          border: "1px solid oklch(0.90 0.005 0)",
                          borderRadius: "0.5rem",
                          padding: "8px 12px",
                        }}
                      />
                      <Bar
                        dataKey="count"
                        fill="oklch(0.42 0.15 15)"
                        name="Employees"
                        radius={[0, 4, 4, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex flex-col items-center justify-center text-muted-foreground gap-3">
                    <Users size={48} className="text-muted-foreground/50" />
                    <div className="text-center">
                      <p className="font-medium">No employee data</p>
                      <p className="text-sm mt-1">
                        Add employees to see headcount by department
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Headcount by Location</CardTitle>
                <CardDescription>
                  Employee distribution across locations
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {locationData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                      data={locationData}
                      layout="vertical"
                      margin={{ top: 5, right: 30, left: 5, bottom: 5 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="oklch(0.90 0.005 0)"
                        opacity={0.5}
                      />
                      <XAxis
                        type="number"
                        tick={{ fill: "oklch(0.45 0 0)", fontSize: 12 }}
                        stroke="oklch(0.90 0.005 0)"
                        allowDecimals={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="location"
                        tick={{ fill: "oklch(0.45 0 0)", fontSize: 11 }}
                        width={100}
                        stroke="oklch(0.90 0.005 0)"
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "oklch(0.98 0 0)",
                          border: "1px solid oklch(0.90 0.005 0)",
                          borderRadius: "0.5rem",
                          padding: "8px 12px",
                        }}
                      />
                      <Bar
                        dataKey="count"
                        fill="oklch(0.65 0.12 40)"
                        name="Employees"
                        radius={[0, 4, 4, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex flex-col items-center justify-center text-muted-foreground gap-3">
                    <Users size={48} className="text-muted-foreground/50" />
                    <div className="text-center">
                      <p className="font-medium">No employee data</p>
                      <p className="text-sm mt-1">
                        Add employees to see headcount by location
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Staff Type Distribution</CardTitle>
                <CardDescription>
                  National vs International headcount
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {staffTypeData[0].value > 0 || staffTypeData[1].value > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                      <Pie
                        data={staffTypeData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) => `${name}: ${value}`}
                        outerRadius={90}
                        fill="#8884d8"
                        dataKey="value"
                        strokeWidth={2}
                        stroke="oklch(0.98 0 0)"
                      >
                        {staffTypeData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "oklch(0.98 0 0)",
                          border: "1px solid oklch(0.90 0.005 0)",
                          borderRadius: "0.5rem",
                          padding: "8px 12px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex flex-col items-center justify-center text-muted-foreground gap-3">
                    <Users size={48} className="text-muted-foreground/50" />
                    <div className="text-center">
                      <p className="font-medium">No employee data</p>
                      <p className="text-sm mt-1">
                        Add employees to see staff type distribution
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Department Details</CardTitle>
                <CardDescription>
                  Summary statistics by department
                </CardDescription>
              </CardHeader>
              <CardContent>
                {departmentData.length > 0 ? (
                  <div className="space-y-3">
                    {departmentData.slice(0, 6).map((dept) => (
                      <div
                        key={dept.department}
                        className="flex items-center justify-between p-3 bg-muted/50 rounded-md"
                      >
                        <span className="font-medium">{dept.department}</span>
                        <div className="text-right">
                          <p className="text-sm font-semibold tabular-nums">
                            {dept.count} employees
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Avg: {formatCurrency(dept.cost / dept.count)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 flex items-center justify-center text-muted-foreground">
                    No employee data available
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
