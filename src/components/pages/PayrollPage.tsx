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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useLanguage } from "@/hooks/useLanguage";
import { formatCurrency, formatDate, getPeriodDisplay } from "@/lib/helpers";
import type { PayrollRun } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useKV } from "@github/spark/hooks";
import { Eye, Plus, Rows, SquaresFour } from "@phosphor-icons/react";
import { useState } from "react";

interface PayrollPageProps {
  onNavigate: (page: string, data?: unknown) => void;
  payrollRuns?: PayrollRun[];
}

export function PayrollPage({
  onNavigate,
  payrollRuns: propPayrollRuns,
}: PayrollPageProps) {
  const { t, isRTL } = useLanguage();
  const [kvPayrollRuns] = useKV<PayrollRun[]>("payroll-runs", []);
  const payrollRuns = propPayrollRuns || kvPayrollRuns;

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");

  const sortedRuns = [...(payrollRuns || [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "outline"> = {
      DRAFT: "secondary",
      IN_REVIEW: "default",
      APPROVED: "outline",
      PAID: "default",
      CANCELLED: "secondary",
    };

    return (
      <Badge variant={variants[status] || "secondary"}>
        {t(`payroll.${status.toLowerCase().replace("_", "")}`)}
      </Badge>
    );
  };

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div
        className={cn(
          "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4",
          isRTL && "sm:flex-row-reverse"
        )}
      >
        <div>
          <h1 className="text-3xl font-semibold text-foreground tracking-tight">
            {t("payroll.title")}
          </h1>
          <p className="text-muted-foreground mt-1">
            {t("payroll.payrollRuns")}
          </p>
        </div>
        <div className={cn("flex gap-2", isRTL && "flex-row-reverse")}>
          {sortedRuns.length > 0 && (
            <div
              className={cn(
                "flex border rounded-md",
                isRTL && "flex-row-reverse"
              )}
            >
              <Button
                variant={viewMode === "table" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("table")}
                className={cn(isRTL ? "rounded-l-none" : "rounded-r-none")}
              >
                <Rows size={18} />
              </Button>
              <Button
                variant={viewMode === "cards" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("cards")}
                className={cn(isRTL ? "rounded-r-none" : "rounded-l-none")}
              >
                <SquaresFour size={18} />
              </Button>
            </div>
          )}
          <Button
            onClick={() => setIsCreateModalOpen(true)}
            className={cn(isRTL && "flex-row-reverse")}
          >
            <Plus className={cn(isRTL ? "ml-2" : "mr-2")} size={18} />
            {t("payroll.newPayrollRun")}
          </Button>
        </div>
      </div>

      {sortedRuns.length > 0 ? (
        viewMode === "table" ? (
          <div className="border rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className={cn(isRTL && "text-right")}>
                      {t("payroll.period")}
                    </TableHead>
                    <TableHead className={cn(isRTL && "text-right")}>
                      {t("common.status")}
                    </TableHead>
                    <TableHead
                      className={cn(isRTL ? "text-left" : "text-right")}
                    >
                      {t("dashboard.employees")}
                    </TableHead>
                    <TableHead
                      className={cn(isRTL ? "text-left" : "text-right")}
                    >
                      {t("payroll.grossPay")}
                    </TableHead>
                    <TableHead
                      className={cn(isRTL ? "text-left" : "text-right")}
                    >
                      {t("payroll.netPay")}
                    </TableHead>
                    <TableHead
                      className={cn(isRTL ? "text-left" : "text-right")}
                    >
                      {t("payroll.deductions")}
                    </TableHead>
                    <TableHead className={cn(isRTL && "text-right")}>
                      {t("common.date")}
                    </TableHead>
                    <TableHead
                      className={cn(isRTL ? "text-left" : "text-right")}
                    >
                      {t("common.actions")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedRuns.map((run) => (
                    <TableRow key={run.id} className="hover:bg-muted/50">
                      <TableCell className="font-medium">
                        {getPeriodDisplay(run.month, run.year)}
                      </TableCell>
                      <TableCell>{getStatusBadge(run.status)}</TableCell>
                      <TableCell
                        className={cn(
                          "tabular-nums",
                          isRTL ? "text-left" : "text-right"
                        )}
                      >
                        {run.employeeCount}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "tabular-nums",
                          isRTL ? "text-left" : "text-right"
                        )}
                      >
                        {formatCurrency(run.totalGross)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "tabular-nums",
                          isRTL ? "text-left" : "text-right"
                        )}
                      >
                        {formatCurrency(run.totalNet)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "tabular-nums",
                          isRTL ? "text-left" : "text-right"
                        )}
                      >
                        {formatCurrency(
                          run.totalTax +
                            run.totalSocialInsurance +
                            run.totalZakat
                        )}
                      </TableCell>
                      <TableCell>{formatDate(run.createdAt)}</TableCell>
                      <TableCell
                        className={cn(isRTL ? "text-left" : "text-right")}
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onNavigate("payroll-detail", run)}
                          className="hover:bg-primary/10"
                          title={t("payroll.viewDetails")}
                        >
                          <Eye size={16} />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedRuns.map((run) => (
              <Card
                key={run.id}
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => onNavigate("payroll-detail", run)}
              >
                <CardHeader className="pb-3">
                  <div
                    className={cn(
                      "flex items-start justify-between gap-2",
                      isRTL && "flex-row-reverse"
                    )}
                  >
                    <div>
                      <CardTitle className="text-base">
                        {getPeriodDisplay(run.month, run.year)}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {run.employeeCount} {t("dashboard.employees")}
                      </CardDescription>
                    </div>
                    {getStatusBadge(run.status)}
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div
                    className={cn(
                      "flex justify-between text-sm",
                      isRTL && "flex-row-reverse"
                    )}
                  >
                    <span className="text-muted-foreground">
                      {t("payroll.grossPay")}:
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatCurrency(run.totalGross)}
                    </span>
                  </div>
                  <div
                    className={cn(
                      "flex justify-between text-sm",
                      isRTL && "flex-row-reverse"
                    )}
                  >
                    <span className="text-muted-foreground">
                      {t("payroll.netPay")}:
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatCurrency(run.totalNet)}
                    </span>
                  </div>
                  <div
                    className={cn(
                      "flex justify-between text-sm",
                      isRTL && "flex-row-reverse"
                    )}
                  >
                    <span className="text-muted-foreground">
                      {t("payroll.deductions")}:
                    </span>
                    <span className="font-medium tabular-nums">
                      {formatCurrency(
                        run.totalTax + run.totalSocialInsurance + run.totalZakat
                      )}
                    </span>
                  </div>
                  <div className="pt-2 border-t text-xs text-muted-foreground">
                    {t("common.date")}: {formatDate(run.createdAt)}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{t("common.noData")}</CardTitle>
            <CardDescription>{t("payroll.createPayroll")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={() => setIsCreateModalOpen(true)}
              className={cn(isRTL && "flex-row-reverse")}
            >
              <Plus className={cn(isRTL ? "ml-2" : "mr-2")} size={18} />
              {t("payroll.newPayrollRun")}
            </Button>
          </CardContent>
        </Card>
      )}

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
