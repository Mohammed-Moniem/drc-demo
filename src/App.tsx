import { Sidebar } from "@/components/layout/Sidebar";
import { DashboardPage } from "@/components/pages/DashboardPage";
import { EmployeeDashboardPage } from "@/components/pages/EmployeeDashboardPage";
import { EmployeesPage } from "@/components/pages/EmployeesPage";
import { LoginPage } from "@/components/pages/LoginPage";
import { PayrollDetailPage } from "@/components/pages/PayrollDetailPage";
import { PayrollPage } from "@/components/pages/PayrollPage";
import { ReportsPage } from "@/components/pages/ReportsPage";
import { SettingsPage } from "@/components/pages/SettingsPage";
import { SupportPage } from "@/components/pages/SupportPage";
import { UsersPage } from "@/components/pages/UsersPage";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { LanguageProvider, useLanguage } from "@/hooks/useLanguage";
import {
  mockEmployees,
  mockLeaveRequests,
  mockPayrollItems,
  mockPayrollRuns,
  mockUsers,
} from "@/lib/mockData";
import type {
  Employee,
  LeaveRequest,
  PayrollItem,
  PayrollRun,
  User,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { useKV } from "@github/spark/hooks";
import { useEffect, useState } from "react";

function AppContent() {
  const { isAuthenticated, user } = useAuth();
  const { isRTL, t } = useLanguage();
  const [activePage, setActivePage] = useState("dashboard");
  const [pageData, setPageData] = useState<unknown>(null);

  // Seed mock data
  const [employees, setEmployees] = useKV<Employee[]>("employees", []);
  const [payrollRuns, setPayrollRuns] = useKV<PayrollRun[]>("payroll-runs", []);
  const [payrollItems, setPayrollItems] = useKV<PayrollItem[]>(
    "payroll-items",
    []
  );
  const [users, setUsers] = useKV<User[]>("users", []);
  const [leaveRequests, setLeaveRequests] = useKV<LeaveRequest[]>(
    "leave-requests",
    []
  );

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
    if (!users || users.length === 0) {
      setUsers(mockUsers);
    }
    if (!leaveRequests || leaveRequests.length === 0) {
      setLeaveRequests(mockLeaveRequests);
    }
  }, [
    employees,
    payrollRuns,
    payrollItems,
    users,
    leaveRequests,
    setEmployees,
    setPayrollRuns,
    setPayrollItems,
    setUsers,
    setLeaveRequests,
  ]);

  useEffect(() => {
    document.documentElement.dir = isRTL ? "rtl" : "ltr";
    document.documentElement.lang = isRTL ? "ar" : "en";
  }, [isRTL]);

  const handleNavigate = (page: string, data?: unknown) => {
    setActivePage(page);
    setPageData(data);
  };

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const isEmployee = user?.role === "EMPLOYEE";

  if (isEmployee) {
    return (
      <EmployeeDashboardPage
        employees={employees}
        payrollRuns={payrollRuns}
        payrollItems={payrollItems}
        leaveRequests={leaveRequests}
      />
    );
  }

  return (
    <div
      className={cn(
        "flex min-h-screen bg-background",
        isRTL && "flex-row-reverse"
      )}
    >
      <Sidebar activePage={activePage} onNavigate={handleNavigate} />

      <main className="flex-1 overflow-y-auto">
        {activePage === "dashboard" && (
          <DashboardPage
            onNavigate={handleNavigate}
            employees={employees}
            payrollRuns={payrollRuns}
          />
        )}
        {activePage === "employees" && (
          <EmployeesPage onNavigate={handleNavigate} employees={employees} />
        )}
        {activePage === "payroll" && (
          <PayrollPage onNavigate={handleNavigate} payrollRuns={payrollRuns} />
        )}
        {activePage === "payroll-detail" && pageData ? (
          <PayrollDetailPage
            payrollRun={pageData as PayrollRun}
            onNavigate={handleNavigate}
            payrollItems={payrollItems}
          />
        ) : activePage === "payroll-detail" ? (
          <div className="p-6">
            <p>{t("common.noData")}</p>
          </div>
        ) : null}
        {activePage === "reports" && (
          <ReportsPage
            payrollRuns={payrollRuns}
            employees={employees}
            payrollItems={payrollItems}
          />
        )}
        {activePage === "support" && <SupportPage />}
        {activePage === "users" && <UsersPage users={users} />}
        {activePage === "settings" && <SettingsPage />}
      </main>
    </div>
  );
}

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <AppContent />
        <Toaster position="top-right" richColors />
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
