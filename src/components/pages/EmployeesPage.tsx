import { EmployeeModal } from "@/components/modals/EmployeeModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useLanguage } from "@/hooks/useLanguage";
import { downloadCSV, formatCurrency, generateCSV } from "@/lib/helpers";
import type { Employee } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useKV } from "@github/spark/hooks";
import {
  CaretDown,
  CaretUp,
  CheckCircle,
  Download,
  Eye,
  Funnel,
  MagnifyingGlass,
  Plus,
  Rows,
  SquaresFour,
  X,
} from "@phosphor-icons/react";
import { useMemo, useState } from "react";

interface EmployeesPageProps {
  onNavigate: (page: string, data?: unknown) => void;
  employees?: Employee[];
}

export function EmployeesPage({
  onNavigate,
  employees: propEmployees,
}: EmployeesPageProps) {
  const { t, isRTL } = useLanguage();
  const [kvEmployees, setKvEmployees] = useKV<Employee[]>("employees", []);

  // Use prop if available, otherwise use KV.
  // Note: setEmployees will only update KV, so we need to handle that if we want to support editing from props.
  // For now, we assume if props are passed, they are the source of truth or we sync back.
  // Actually, to support editing, we should probably rely on the parent updating or use the KV setter.
  // But since we are just fixing display, let's use the prop for display.
  const employees = propEmployees || kvEmployees;
  const setEmployees = setKvEmployees; // We keep using KV setter for now, assuming App will sync or we just use KV for mutations.

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStaffType, setFilterStaffType] = useState<string>("all");
  const [filterDepartment, setFilterDepartment] = useState<string>("all");
  const [filterLocation, setFilterLocation] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("active");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(
    null
  );
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [sortField, setSortField] = useState<
    "firstName" | "baseSalary" | "hireDate"
  >("firstName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [showFilters, setShowFilters] = useState(false);

  const departments = useMemo(() => {
    const depts = new Set(
      (employees || []).map((e) => e.department).filter(Boolean)
    );
    return Array.from(depts).sort();
  }, [employees]);

  const locations = useMemo(() => {
    const locs = new Set(
      (employees || []).map((e) => e.location).filter(Boolean)
    );
    return Array.from(locs).sort();
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    if (!employees) return [];

    let filtered = employees.filter((emp) => {
      const matchesSearch =
        emp.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.staffId.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStaffType =
        filterStaffType === "all" || emp.staffType === filterStaffType;

      const matchesDepartment =
        filterDepartment === "all" || emp.department === filterDepartment;

      const matchesLocation =
        filterLocation === "all" || emp.location === filterLocation;

      const matchesStatus =
        filterStatus === "all" ||
        (filterStatus === "active" && emp.isActive) ||
        (filterStatus === "inactive" && !emp.isActive);

      return (
        matchesSearch &&
        matchesStaffType &&
        matchesDepartment &&
        matchesLocation &&
        matchesStatus
      );
    });

    filtered.sort((a, b) => {
      let aVal, bVal;

      switch (sortField) {
        case "firstName":
          aVal = a.firstName.toLowerCase();
          bVal = b.firstName.toLowerCase();
          break;
        case "baseSalary":
          aVal = a.baseSalary;
          bVal = b.baseSalary;
          break;
        case "hireDate":
          aVal = new Date(a.hireDate).getTime();
          bVal = new Date(b.hireDate).getTime();
          break;
        default:
          aVal = a.firstName.toLowerCase();
          bVal = b.firstName.toLowerCase();
      }

      if (sortDirection === "asc") {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

    return filtered;
  }, [
    employees,
    searchTerm,
    filterStaffType,
    filterDepartment,
    filterLocation,
    filterStatus,
    sortField,
    sortDirection,
  ]);

  const handleExport = () => {
    if (!filteredEmployees.length) return;

    const headers = [
      "Staff ID",
      "First Name",
      "Last Name",
      "Staff Type",
      "Department",
      "Location",
      "Position",
      "Base Salary",
      "Bank Name",
      "Account Number",
      "Status",
    ];

    const rows = filteredEmployees.map((emp) => [
      emp.staffId,
      emp.firstName,
      emp.lastName,
      emp.staffType,
      emp.department,
      emp.location,
      emp.position,
      emp.baseSalary.toString(),
      emp.bankName,
      emp.bankAccountNumber,
      emp.isActive ? "Active" : "Inactive",
    ]);

    const csv = generateCSV(headers, rows);
    downloadCSV("employees-export.csv", csv);
  };

  const handleAddEmployee = () => {
    setSelectedEmployee(null);
    setIsModalOpen(true);
  };

  const handleEditEmployee = (employee: Employee) => {
    setSelectedEmployee(employee);
    setIsModalOpen(true);
  };

  const handleSort = (field: "firstName" | "baseSalary" | "hireDate") => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({
    field,
  }: {
    field: "firstName" | "baseSalary" | "hireDate";
  }) => {
    if (sortField !== field) return null;
    return sortDirection === "asc" ? (
      <CaretUp size={14} />
    ) : (
      <CaretDown size={14} />
    );
  };

  const activeFiltersCount = [
    filterStaffType !== "all",
    filterDepartment !== "all",
    filterLocation !== "all",
    filterStatus !== "active",
  ].filter(Boolean).length;

  const totalSalary = useMemo(() => {
    return filteredEmployees.reduce((sum, emp) => sum + emp.baseSalary, 0);
  }, [filteredEmployees]);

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
            {t("employees.title")}
          </h1>
          <p className="text-muted-foreground mt-1">
            {filteredEmployees.length}{" "}
            {filteredEmployees.length === 1 ? "employee" : "employees"}
            {totalSalary > 0 && ` • Total: ${formatCurrency(totalSalary)}`}
          </p>
        </div>
        <div className={cn("flex gap-2", isRTL && "flex-row-reverse")}>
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
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className={cn(isRTL && "flex-row-reverse")}
          >
            <Funnel className={cn(isRTL ? "ml-2" : "mr-2")} size={18} />
            {t("common.filters")}
            {activeFiltersCount > 0 && (
              <Badge
                variant="default"
                className="ml-1 h-5 w-5 rounded-full p-0 flex items-center justify-center"
              >
                {activeFiltersCount}
              </Badge>
            )}
          </Button>
          <Button
            variant="outline"
            onClick={handleExport}
            disabled={!filteredEmployees.length}
            className={cn(isRTL && "flex-row-reverse")}
          >
            <Download className={cn(isRTL ? "ml-2" : "mr-2")} size={18} />
            {t("common.export")}
          </Button>
          <Button
            onClick={handleAddEmployee}
            className={cn(isRTL && "flex-row-reverse")}
          >
            <Plus className={cn(isRTL ? "ml-2" : "mr-2")} size={18} />
            {t("employees.addEmployee")}
          </Button>
        </div>
      </div>

      <div className={cn("flex flex-col gap-4", isRTL && "")}>
        <div className="relative flex-1">
          <MagnifyingGlass
            className={cn(
              "absolute top-1/2 -translate-y-1/2 text-muted-foreground",
              isRTL ? "right-3" : "left-3"
            )}
            size={18}
          />
          <Input
            placeholder={t("employees.searchEmployees")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={cn(isRTL ? "pr-10" : "pl-10")}
          />
        </div>

        {showFilters && (
          <Card className="animate-in slide-in-from-top-2">
            <CardHeader className="pb-4">
              <div
                className={cn(
                  "flex items-center justify-between",
                  isRTL && "flex-row-reverse"
                )}
              >
                <CardTitle className="text-lg">Filters</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowFilters(false)}
                >
                  <X size={18} />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger>
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="active">Active Only</SelectItem>
                      <SelectItem value="inactive">Inactive Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>{t("employees.staffType")}</Label>
                  <Select
                    value={filterStaffType}
                    onValueChange={setFilterStaffType}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("employees.staffType")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">
                        {t("employees.allStatuses")}
                      </SelectItem>
                      <SelectItem value="NATIONAL">
                        {t("employees.national")}
                      </SelectItem>
                      <SelectItem value="INTERNATIONAL">
                        {t("employees.international")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>{t("employees.department")}</Label>
                  <Select
                    value={filterDepartment}
                    onValueChange={setFilterDepartment}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("employees.department")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">
                        {t("employees.allDepartments")}
                      </SelectItem>
                      {departments.map((dept) => (
                        <SelectItem key={dept} value={dept}>
                          {dept}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>{t("employees.location")}</Label>
                  <Select
                    value={filterLocation}
                    onValueChange={setFilterLocation}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("employees.location")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">
                        {t("employees.allLocations")}
                      </SelectItem>
                      {locations.map((loc) => (
                        <SelectItem key={loc} value={loc}>
                          {loc}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {activeFiltersCount > 0 && (
                <div
                  className={cn(
                    "flex items-center justify-between mt-4 pt-4 border-t",
                    isRTL && "flex-row-reverse"
                  )}
                >
                  <p className="text-sm text-muted-foreground">
                    {activeFiltersCount}{" "}
                    {activeFiltersCount === 1 ? "filter" : "filters"} active
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFilterStaffType("all");
                      setFilterDepartment("all");
                      setFilterLocation("all");
                      setFilterStatus("active");
                    }}
                    className={cn(isRTL && "flex-row-reverse")}
                  >
                    <X className={cn(isRTL ? "ml-1" : "mr-1")} size={14} />
                    Clear All
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {viewMode === "table" ? (
        <div className="border rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={cn(isRTL && "text-right")}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleSort("firstName")}
                      className={cn(
                        "hover:bg-transparent p-0 h-auto font-semibold",
                        isRTL && "flex-row-reverse"
                      )}
                    >
                      {t("employees.fullName")}
                      <SortIcon field="firstName" />
                    </Button>
                  </TableHead>
                  <TableHead className={cn(isRTL && "text-right")}>
                    {t("employees.staffId")}
                  </TableHead>
                  <TableHead className={cn(isRTL && "text-right")}>
                    {t("employees.staffType")}
                  </TableHead>
                  <TableHead className={cn(isRTL && "text-right")}>
                    {t("employees.department")}
                  </TableHead>
                  <TableHead className={cn(isRTL && "text-right")}>
                    {t("employees.location")}
                  </TableHead>
                  <TableHead className={cn(isRTL && "text-right")}>
                    {t("employees.position")}
                  </TableHead>
                  <TableHead className={cn(isRTL ? "text-left" : "text-right")}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleSort("baseSalary")}
                      className={cn(
                        "hover:bg-transparent p-0 h-auto font-semibold",
                        isRTL && "flex-row-reverse"
                      )}
                    >
                      {t("employees.baseSalary")}
                      <SortIcon field="baseSalary" />
                    </Button>
                  </TableHead>
                  <TableHead className={cn(isRTL && "text-right")}>
                    {t("common.status")}
                  </TableHead>
                  <TableHead className={cn(isRTL ? "text-left" : "text-right")}>
                    {t("common.actions")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEmployees.length > 0 ? (
                  filteredEmployees.map((employee) => (
                    <TableRow key={employee.id} className="hover:bg-muted/50">
                      <TableCell className="font-medium">
                        {employee.firstName} {employee.lastName}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {employee.staffId}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            employee.staffType === "NATIONAL"
                              ? "default"
                              : "secondary"
                          }
                        >
                          {t(`employees.${employee.staffType.toLowerCase()}`)}
                        </Badge>
                      </TableCell>
                      <TableCell>{employee.department}</TableCell>
                      <TableCell>{employee.location}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {employee.position}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "tabular-nums font-semibold",
                          isRTL ? "text-left" : "text-right"
                        )}
                      >
                        {formatCurrency(employee.baseSalary)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={employee.isActive ? "default" : "secondary"}
                          className={cn(
                            employee.isActive &&
                              "bg-green-100 text-green-800 hover:bg-green-100"
                          )}
                        >
                          <CheckCircle
                            size={14}
                            className={cn(isRTL ? "ml-1" : "mr-1")}
                            weight="fill"
                          />
                          {employee.isActive
                            ? t("employees.active")
                            : t("employees.inactive")}
                        </Badge>
                      </TableCell>
                      <TableCell
                        className={cn(isRTL ? "text-left" : "text-right")}
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditEmployee(employee)}
                          className="hover:bg-primary/10"
                          title={t("common.view")}
                        >
                          <Eye size={16} />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={9}
                      className="text-center py-12 text-muted-foreground"
                    >
                      {searchTerm || activeFiltersCount > 0
                        ? "No employees match your filters"
                        : t("common.noData")}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEmployees.length > 0 ? (
            filteredEmployees.map((employee) => (
              <Card
                key={employee.id}
                className="hover:shadow-lg transition-all cursor-pointer group border-l-4"
                style={{
                  borderLeftColor: employee.isActive
                    ? "oklch(0.45 0.12 250)"
                    : "oklch(0.65 0.02 250)",
                }}
                onClick={() => handleEditEmployee(employee)}
              >
                <CardHeader className="pb-3">
                  <div
                    className={cn(
                      "flex items-start justify-between gap-2",
                      isRTL && "flex-row-reverse"
                    )}
                  >
                    <div className="flex-1">
                      <CardTitle className="text-base group-hover:text-primary transition-colors">
                        {employee.firstName} {employee.lastName}
                      </CardTitle>
                      <CardDescription className="mt-1 flex items-center gap-2">
                        <span className="font-mono text-xs">
                          {employee.staffId}
                        </span>
                      </CardDescription>
                    </div>
                    <Badge
                      variant={employee.isActive ? "default" : "secondary"}
                      className={cn(
                        employee.isActive && "bg-green-100 text-green-800"
                      )}
                    >
                      {employee.isActive ? (
                        <CheckCircle
                          size={12}
                          className={cn(isRTL ? "ml-1" : "mr-1")}
                          weight="fill"
                        />
                      ) : null}
                      {employee.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-muted-foreground text-xs">
                        {t("employees.staffType")}
                      </p>
                      <Badge
                        variant={
                          employee.staffType === "NATIONAL"
                            ? "default"
                            : "secondary"
                        }
                        className="mt-1 text-xs"
                      >
                        {t(`employees.${employee.staffType.toLowerCase()}`)}
                      </Badge>
                    </div>
                    <div className={cn(isRTL && "text-right")}>
                      <p className="text-muted-foreground text-xs">
                        {t("employees.baseSalary")}
                      </p>
                      <p className="font-semibold tabular-nums mt-1">
                        {formatCurrency(employee.baseSalary)}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t space-y-1.5">
                    <div
                      className={cn(
                        "flex justify-between text-xs",
                        isRTL && "flex-row-reverse"
                      )}
                    >
                      <span className="text-muted-foreground">
                        {t("employees.department")}:
                      </span>
                      <span className="font-medium">{employee.department}</span>
                    </div>
                    <div
                      className={cn(
                        "flex justify-between text-xs",
                        isRTL && "flex-row-reverse"
                      )}
                    >
                      <span className="text-muted-foreground">
                        {t("employees.location")}:
                      </span>
                      <span className="font-medium">{employee.location}</span>
                    </div>
                    <div
                      className={cn(
                        "flex justify-between text-xs",
                        isRTL && "flex-row-reverse"
                      )}
                    >
                      <span className="text-muted-foreground">
                        {t("employees.position")}:
                      </span>
                      <span className="font-medium truncate ml-2">
                        {employee.position}
                      </span>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditEmployee(employee);
                    }}
                  >
                    <Eye className={cn(isRTL ? "ml-2" : "mr-2")} size={16} />
                    {t("common.view")} {t("employees.details")}
                  </Button>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card className="col-span-full">
              <CardContent className="text-center py-12 text-muted-foreground">
                {searchTerm || activeFiltersCount > 0
                  ? "No employees match your filters"
                  : t("common.noData")}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <EmployeeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        employee={selectedEmployee}
        onSave={(employee) => {
          setEmployees((current) => {
            const existing = (current || []).findIndex(
              (e) => e.id === employee.id
            );
            if (existing >= 0) {
              const updated = [...(current || [])];
              updated[existing] = employee;
              return updated;
            }
            return [...(current || []), employee];
          });
          setIsModalOpen(false);
        }}
      />
    </div>
  );
}
