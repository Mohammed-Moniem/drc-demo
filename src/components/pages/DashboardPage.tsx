import { CreatePayrollModal } from "@/components/modals/CreatePayrollModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import { formatCurrency, getPeriodDisplay } from "@/lib/helpers";
import type { Employee, Loan, PayrollRun, SupportTicket } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useKV } from "@github/spark/hooks";
import {
  ArrowRight,
  Buildings,
  ChartLineUp,
  CheckCircle,
  Clock,
  Money,
  Plus,
  TrendDown,
  TrendUp,
  Users,
  UsersThree,
  Warning,
} from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface DashboardPageProps {
  onNavigate: (page: string, data?: unknown) => void;
  employees?: Employee[];
  payrollRuns?: PayrollRun[];
}

export function DashboardPage({
  onNavigate,
  employees: propEmployees,
  payrollRuns: propPayrollRuns,
}: DashboardPageProps) {
  const { user } = useAuth();
  const { t, isRTL } = useLanguage();
  const [kvPayrollRuns] = useKV<PayrollRun[]>("payroll-runs", []);
  const [kvEmployees] = useKV<Employee[]>("employees", []);

  const payrollRuns = propPayrollRuns || kvPayrollRuns;
  const employees = propEmployees || kvEmployees;
  const [tickets] = useKV<SupportTicket[]>("support-tickets", []);
  const [loans] = useKV<Loan[]>("loans", []);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const activeEmployees = employees?.filter((e) => e.isActive) || [];
  const nationalStaff = activeEmployees.filter(
    (e) => e.staffType === "NATIONAL"
  );
  const internationalStaff = activeEmployees.filter(
    (e) => e.staffType === "INTERNATIONAL"
  );

  const currentDate = new Date();
  const currentMonth = currentDate.getMonth() + 1;
  const currentYear = currentDate.getFullYear();

  const currentPayroll = payrollRuns?.find(
    (pr) => pr.month === currentMonth && pr.year === currentYear
  );

  const openTickets = tickets?.filter((t) => t.status !== "RESOLVED") || [];
  const activeLoans = loans?.filter((l) => l.status === "ACTIVE") || [];

  const last6Months = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(currentYear, currentMonth - 6 + i, 1);
    return {
      month: date.getMonth() + 1,
      year: date.getFullYear(),
    };
  });

  const trendData = last6Months.map(({ month, year }) => {
    const run = payrollRuns?.find(
      (pr) => pr.month === month && pr.year === year
    );
    return {
      period: getPeriodDisplay(month, year).split(" ")[0].substring(0, 3),
      gross: run?.totalGross || 0,
      net: run?.totalNet || 0,
      deductions:
        (run?.totalTax || 0) +
        (run?.totalSocialInsurance || 0) +
        (run?.totalZakat || 0),
    };
  });

  const departmentData = activeEmployees.reduce((acc, emp) => {
    const dept = emp.department || "Unassigned";
    if (!acc[dept]) {
      acc[dept] = { department: dept, count: 0, totalSalary: 0 };
    }
    acc[dept].count += 1;
    acc[dept].totalSalary += emp.baseSalary;
    return acc;
  }, {} as Record<string, { department: string; count: number; totalSalary: number }>);

  const departmentChartData = Object.values(departmentData).sort(
    (a, b) => b.totalSalary - a.totalSalary
  );

  const staffTypeData = [
    {
      name: "National Staff",
      value: nationalStaff.length,
      color: "oklch(0.42 0.15 15)",
    },
    {
      name: "International Staff",
      value: internationalStaff.length,
      color: "oklch(0.65 0.12 40)",
    },
  ];

  const locationData = useMemo(() => {
    const locMap = activeEmployees.reduce((acc, emp) => {
      const loc = emp.location || "Unknown";
      if (!acc[loc]) {
        acc[loc] = { location: loc, count: 0, totalCost: 0 };
      }
      acc[loc].count += 1;
      acc[loc].totalCost += emp.baseSalary;
      return acc;
    }, {} as Record<string, { location: string; count: number; totalCost: number }>);
    return Object.values(locMap).sort((a, b) => b.count - a.count);
  }, [activeEmployees]);

  const previousMonth = currentMonth === 1 ? 12 : currentMonth - 1;
  const previousYear = currentMonth === 1 ? currentYear - 1 : currentYear;
  const previousPayroll = payrollRuns?.find(
    (pr) => pr.month === previousMonth && pr.year === previousYear
  );

  const payrollGrowth = useMemo(() => {
    if (!currentPayroll || !previousPayroll) return null;
    const growth =
      ((currentPayroll.totalNet - previousPayroll.totalNet) /
        previousPayroll.totalNet) *
      100;
    return {
      value: growth,
      isPositive: growth >= 0,
    };
  }, [currentPayroll, previousPayroll]);

  const recentHires = useMemo(() => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    return activeEmployees.filter((e) => new Date(e.hireDate) >= thirtyDaysAgo)
      .length;
  }, [activeEmployees]);

  const totalPayrollCost = useMemo(() => {
    return activeEmployees.reduce((sum, emp) => sum + emp.baseSalary, 0);
  }, [activeEmployees]);

  const averageSalary = useMemo(() => {
    return activeEmployees.length > 0
      ? totalPayrollCost / activeEmployees.length
      : 0;
  }, [activeEmployees, totalPayrollCost]);

  const getStatusBadge = (status: string) => {
    const variants: Record<
      string,
      {
        variant: "default" | "secondary" | "destructive" | "outline";
        icon: typeof Clock;
      }
    > = {
      DRAFT: { variant: "secondary", icon: Clock },
      IN_REVIEW: { variant: "default", icon: Warning },
      APPROVED: { variant: "outline", icon: CheckCircle },
      PAID: { variant: "default", icon: CheckCircle },
    };

    const config = variants[status] || variants.DRAFT;
    const Icon = config.icon;

    return (
      <Badge
        variant={config.variant}
        className={cn("gap-1", isRTL && "flex-row-reverse")}
      >
        <Icon size={14} />
        {t(`payroll.${status.toLowerCase().replace("_", "")}`)}
      </Badge>
    );
  };

  return (
    <div className="p-6 lg:p-8 space-y-8">
      <div
        className={cn(
          "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4",
          isRTL && "sm:flex-row-reverse"
        )}
      >
        <div>
          <h1 className="text-3xl font-semibold text-foreground tracking-tight">
            {t("dashboard.title")}
          </h1>
          <p className="text-muted-foreground mt-1">
            {t("dashboard.overview")}, {user?.name}
          </p>
        </div>
        <Button
          onClick={() => setIsCreateModalOpen(true)}
          size="lg"
          className={cn(isRTL && "flex-row-reverse")}
        >
          <Plus className={cn(isRTL ? "ml-2" : "mr-2")} size={20} />
          {t("dashboard.newPayrollRun")}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-primary">
          <CardHeader className="pb-2">
            <div
              className={cn(
                "flex items-center justify-between",
                isRTL && "flex-row-reverse"
              )}
            >
              <CardDescription>{t("dashboard.totalEmployees")}</CardDescription>
              <Users size={20} className="text-primary" />
            </div>
            <CardTitle className="text-3xl tabular-nums">
              {activeEmployees.length}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={cn(
                "flex items-center gap-4 text-sm",
                isRTL && "flex-row-reverse"
              )}
            >
              <div>
                <p className="text-muted-foreground">
                  {t("employees.national")}
                </p>
                <p className="font-semibold tabular-nums">
                  {nationalStaff.length}
                </p>
              </div>
              <div className="h-8 w-px bg-border" />
              <div>
                <p className="text-muted-foreground">
                  {t("employees.international")}
                </p>
                <p className="font-semibold tabular-nums">
                  {internationalStaff.length}
                </p>
              </div>
            </div>
            {recentHires > 0 && (
              <div
                className={cn(
                  "mt-2 flex items-center gap-1 text-xs text-muted-foreground",
                  isRTL && "flex-row-reverse"
                )}
              >
                <TrendUp size={14} className="text-green-600" />
                <span>+{recentHires} new (30d)</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-accent">
          <CardHeader className="pb-2">
            <div
              className={cn(
                "flex items-center justify-between",
                isRTL && "flex-row-reverse"
              )}
            >
              <CardDescription>Monthly Payroll Cost</CardDescription>
              <Money size={20} className="text-accent" />
            </div>
            <CardTitle className="text-2xl tabular-nums">
              {formatCurrency(totalPayrollCost)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">
                Avg: {formatCurrency(averageSalary)}
              </p>
              {payrollGrowth && (
                <div
                  className={cn(
                    "flex items-center gap-1 text-xs",
                    isRTL && "flex-row-reverse"
                  )}
                >
                  {payrollGrowth.isPositive ? (
                    <TrendUp size={14} className="text-orange-600" />
                  ) : (
                    <TrendDown size={14} className="text-green-600" />
                  )}
                  <span
                    className={
                      payrollGrowth.isPositive
                        ? "text-orange-600"
                        : "text-green-600"
                    }
                  >
                    {Math.abs(payrollGrowth.value).toFixed(1)}% vs last month
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-secondary">
          <CardHeader className="pb-2">
            <div
              className={cn(
                "flex items-center justify-between",
                isRTL && "flex-row-reverse"
              )}
            >
              <CardDescription>{t("dashboard.pendingPayroll")}</CardDescription>
              <Clock size={20} className="text-secondary" />
            </div>
            <CardTitle className="text-xl">
              {currentPayroll
                ? getPeriodDisplay(currentPayroll.month, currentPayroll.year)
                : t("common.noData")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {currentPayroll ? (
              <div className="space-y-2">
                {getStatusBadge(currentPayroll.status)}
                <p className="text-sm text-muted-foreground">
                  {t("payroll.netPay")}:{" "}
                  {formatCurrency(currentPayroll.totalNet)}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t("common.noData")}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-muted-foreground">
          <CardHeader className="pb-2">
            <div
              className={cn(
                "flex items-center justify-between",
                isRTL && "flex-row-reverse"
              )}
            >
              <CardDescription>{t("support.open")}</CardDescription>
              <Warning size={20} className="text-muted-foreground" />
            </div>
            <CardTitle className="text-3xl tabular-nums">
              {openTickets.length}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Button
              variant="link"
              className={cn("p-0 h-auto text-sm", isRTL && "flex-row-reverse")}
              onClick={() => onNavigate("support")}
            >
              {t("support.myTickets")}{" "}
              <ArrowRight className={cn(isRTL ? "mr-1" : "ml-1")} size={14} />
            </Button>
            {activeLoans.length > 0 && (
              <div className="mt-2 pt-2 border-t">
                <p className="text-xs text-muted-foreground">
                  {activeLoans.length} Active Loans:{" "}
                  {formatCurrency(
                    activeLoans.reduce((sum, l) => sum + l.remainingAmount, 0)
                  )}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div
              className={cn(
                "flex items-center justify-between",
                isRTL && "flex-row-reverse"
              )}
            >
              <div>
                <CardTitle>Payroll Trends</CardTitle>
                <CardDescription>Last 6 months</CardDescription>
              </div>
              <ChartLineUp size={24} className="text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart
                data={trendData}
                margin={{ top: 5, right: 30, left: 0, bottom: 5 }}
              >
                <defs>
                  <linearGradient
                    id="grossGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="oklch(0.42 0.15 15)"
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor="oklch(0.42 0.15 15)"
                      stopOpacity={0}
                    />
                  </linearGradient>
                  <linearGradient id="netGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="oklch(0.65 0.12 40)"
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor="oklch(0.65 0.12 40)"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="oklch(0.90 0.005 0)"
                  opacity={0.3}
                />
                <XAxis
                  dataKey="period"
                  tick={{ fill: "oklch(0.45 0 0)", fontSize: 12 }}
                  stroke="oklch(0.90 0.005 0)"
                />
                <YAxis
                  tick={{ fill: "oklch(0.45 0 0)", fontSize: 12 }}
                  tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
                  stroke="oklch(0.90 0.005 0)"
                />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{
                    backgroundColor: "oklch(0.98 0 0)",
                    border: "1px solid oklch(0.88 0.01 250)",
                    borderRadius: "0.5rem",
                    padding: "8px 12px",
                  }}
                />
                <Legend wrapperStyle={{ paddingTop: "20px" }} />
                <Area
                  type="monotone"
                  dataKey="gross"
                  stroke="oklch(0.42 0.15 15)"
                  strokeWidth={2}
                  fill="url(#grossGradient)"
                  name="Gross"
                />
                <Area
                  type="monotone"
                  dataKey="net"
                  stroke="oklch(0.65 0.12 40)"
                  strokeWidth={2}
                  fill="url(#netGradient)"
                  name="Net"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div
              className={cn(
                "flex items-center justify-between",
                isRTL && "flex-row-reverse"
              )}
            >
              <div>
                <CardTitle>{t("employees.staffType")}</CardTitle>
                <CardDescription>Distribution</CardDescription>
              </div>
              <UsersThree size={24} className="text-accent" />
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart margin={{ top: 20, right: 20, left: 20, bottom: 20 }}>
                <Pie
                  data={staffTypeData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) =>
                    `${(percent * 100).toFixed(0)}%`
                  }
                  outerRadius={90}
                  innerRadius={50}
                  fill="#8884d8"
                  dataKey="value"
                  strokeWidth={3}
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
            <div className="space-y-2 mt-4">
              {staffTypeData.map((item, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "flex items-center justify-between text-sm",
                    isRTL && "flex-row-reverse"
                  )}
                >
                  <div
                    className={cn(
                      "flex items-center gap-2",
                      isRTL && "flex-row-reverse"
                    )}
                  >
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-muted-foreground">{item.name}</span>
                  </div>
                  <span className="font-semibold">{item.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div
              className={cn(
                "flex items-center justify-between",
                isRTL && "flex-row-reverse"
              )}
            >
              <div>
                <CardTitle>Cost by Department</CardTitle>
                <CardDescription>Total Salary</CardDescription>
              </div>
              <Buildings size={24} className="text-secondary" />
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={departmentChartData}
                margin={{ top: 5, right: 30, left: 0, bottom: 80 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="oklch(0.90 0.005 0)"
                  opacity={0.3}
                />
                <XAxis
                  dataKey="department"
                  tick={{ fill: "oklch(0.45 0 0)", fontSize: 11 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  stroke="oklch(0.90 0.005 0)"
                />
                <YAxis
                  tick={{ fill: "oklch(0.45 0 0)", fontSize: 12 }}
                  tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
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
                  dataKey="totalSalary"
                  fill="oklch(0.42 0.15 15)"
                  name="Total Salary"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div
              className={cn(
                "flex items-center justify-between",
                isRTL && "flex-row-reverse"
              )}
            >
              <div>
                <CardTitle>Location Distribution</CardTitle>
                <CardDescription>Employees by Location</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {locationData.slice(0, 6).map((loc, idx) => {
                const percentage = (loc.count / activeEmployees.length) * 100;
                return (
                  <div key={idx} className="space-y-2">
                    <div
                      className={cn(
                        "flex items-center justify-between text-sm",
                        isRTL && "flex-row-reverse"
                      )}
                    >
                      <span className="font-medium">{loc.location}</span>
                      <span className="text-muted-foreground">
                        {loc.count} ({percentage.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-primary h-full rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            {locationData.length > 6 && (
              <Button
                variant="link"
                className={cn("w-full mt-4", isRTL && "flex-row-reverse")}
                onClick={() => onNavigate("employees")}
              >
                View All{" "}
                <ArrowRight className={cn(isRTL ? "mr-1" : "ml-1")} size={14} />
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("payroll.payrollRuns")}</CardTitle>
          <CardDescription>Recent Activity</CardDescription>
        </CardHeader>
        <CardContent>
          {payrollRuns && payrollRuns.length > 0 ? (
            <div className="space-y-3">
              {payrollRuns
                .sort(
                  (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime()
                )
                .slice(0, 5)
                .map((run) => (
                  <div
                    key={run.id}
                    className={cn(
                      "flex items-center justify-between p-3 bg-muted/50 rounded-md hover:bg-muted transition-colors cursor-pointer",
                      isRTL && "flex-row-reverse"
                    )}
                    onClick={() => onNavigate("payroll-detail", run)}
                  >
                    <div>
                      <p className="font-medium text-sm">
                        {getPeriodDisplay(run.month, run.year)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {run.employeeCount} employees
                      </p>
                    </div>
                    <div className={cn("text-right", isRTL && "text-left")}>
                      {getStatusBadge(run.status)}
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatCurrency(run.totalNet)}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">
              {t("common.noData")}
            </p>
          )}
        </CardContent>
      </Card>

      <CreatePayrollModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={(run) => {
          setIsCreateModalOpen(false);
          onNavigate("payroll-detail", run);
        }}
      />
    </div>
  );
}
