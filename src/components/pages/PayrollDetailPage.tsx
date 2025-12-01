import { useState, useMemo } from 'react';
import { useKV } from '@github/spark/hooks';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Download, CheckCircle, Warning, MagnifyingGlass } from '@phosphor-icons/react';
import type { PayrollRun, PayrollItem } from '@/lib/types';
import { formatCurrency, getPeriodDisplay, formatDate, generateCSV, downloadCSV } from '@/lib/helpers';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface PayrollDetailPageProps {
  payrollRun: PayrollRun;
  onNavigate: (page: string, data?: unknown) => void;
  payrollItems?: PayrollItem[];
}

export function PayrollDetailPage({ payrollRun, onNavigate, payrollItems: propPayrollItems }: PayrollDetailPageProps) {
  const { user } = useAuth();
  const [kvPayrollItems] = useKV<PayrollItem[]>('payroll-items', []);
  const [payrollRuns, setPayrollRuns] = useKV<PayrollRun[]>('payroll-runs', []);
  
  const payrollItems = propPayrollItems || kvPayrollItems;

  const [searchTerm, setSearchTerm] = useState('');
  const [filterDepartment, setFilterDepartment] = useState<string>('all');

  const items = useMemo(() => {
    return (payrollItems || []).filter(item => item.payrollRunId === payrollRun.id);
  }, [payrollItems, payrollRun.id]);

  const departments = useMemo(() => {
    const depts = new Set(items.map(item => item.department).filter(Boolean));
    return Array.from(depts).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchesSearch =
        item.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.staffId.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesDepartment =
        filterDepartment === 'all' || item.department === filterDepartment;

      return matchesSearch && matchesDepartment;
    });
  }, [items, searchTerm, filterDepartment]);

  const handleExport = () => {
    if (!filteredItems.length) return;

    const headers = [
      'Staff ID',
      'Employee Name',
      'Department',
      'Basic Salary',
      'Allowances',
      'Overtime',
      'Arrears',
      'Gross Salary',
      'Income Tax',
      'Social Insurance',
      'Zakat',
      'Loan Deduction',
      'Total Deductions',
      'Net Salary',
      'Currency',
    ];

    const rows = filteredItems.map(item => [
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
      item.totalDeductions.toFixed(2),
      item.netSalary.toFixed(2),
      item.currency,
    ]);

    const csv = generateCSV(headers, rows);
    downloadCSV(`payroll-${payrollRun.period.replace(' ', '-')}.csv`, csv);
    toast.success('Payroll exported successfully');
  };

  const handleStatusChange = (newStatus: 'IN_REVIEW' | 'APPROVED' | 'PAID' | 'CANCELLED') => {
    setPayrollRuns((current) =>
      (current || []).map(run =>
        run.id === payrollRun.id
          ? {
              ...run,
              status: newStatus,
              updatedAt: new Date().toISOString(),
              ...(newStatus === 'APPROVED' && { approvedBy: user?.id, approvedAt: new Date().toISOString() }),
              ...(newStatus === 'PAID' && { paidAt: new Date().toISOString() }),
            }
          : run
      )
    );
    toast.success(`Payroll status updated to ${newStatus.replace('_', ' ')}`);
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'outline'> = {
      DRAFT: 'secondary',
      IN_REVIEW: 'default',
      APPROVED: 'outline',
      PAID: 'default',
      CANCELLED: 'secondary',
    };

    return (
      <Badge variant={variants[status] || 'secondary'}>
        {status.replace('_', ' ')}
      </Badge>
    );
  };

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onNavigate('payroll')}
        >
          <ArrowLeft size={20} />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-semibold text-foreground tracking-tight">
            {getPeriodDisplay(payrollRun.month, payrollRun.year)} Payroll
          </h1>
          <p className="text-muted-foreground mt-1">
            Created on {formatDate(payrollRun.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {getStatusBadge(payrollRun.status)}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Employees</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{payrollRun.employeeCount}</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Gross Total</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{formatCurrency(payrollRun.totalGross)}</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Deductions</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {formatCurrency(payrollRun.totalTax + payrollRun.totalSocialInsurance + payrollRun.totalZakat)}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Net Total</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{formatCurrency(payrollRun.totalNet)}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle>Payroll Items</CardTitle>
              <CardDescription>Individual employee salary details</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {payrollRun.status === 'DRAFT' && (
                <Button
                  onClick={() => handleStatusChange('IN_REVIEW')}
                  variant="default"
                  size="sm"
                >
                  <CheckCircle className="mr-2" size={16} />
                  Submit for Review
                </Button>
              )}
              {payrollRun.status === 'IN_REVIEW' && user?.role === 'ADMIN' && (
                <Button
                  onClick={() => handleStatusChange('APPROVED')}
                  variant="default"
                  size="sm"
                >
                  <CheckCircle className="mr-2" size={16} />
                  Approve
                </Button>
              )}
              {payrollRun.status === 'APPROVED' && user?.role === 'FINANCE' && (
                <Button
                  onClick={() => handleStatusChange('PAID')}
                  variant="default"
                  size="sm"
                >
                  <CheckCircle className="mr-2" size={16} />
                  Mark as Paid
                </Button>
              )}
              <Button onClick={handleExport} variant="outline" size="sm">
                <Download className="mr-2" size={16} />
                Export CSV
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="relative flex-1">
              <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
              <Input
                placeholder="Search by name or staff ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterDepartment} onValueChange={setFilterDepartment}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="All Departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((dept) => (
                  <SelectItem key={dept} value={dept}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="border rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Staff ID</TableHead>
                    <TableHead>Employee</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead className="text-right">Basic Salary</TableHead>
                    <TableHead className="text-right">Gross</TableHead>
                    <TableHead className="text-right">Tax</TableHead>
                    <TableHead className="text-right">Deductions</TableHead>
                    <TableHead className="text-right">Net Salary</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.length > 0 ? (
                    filteredItems.map((item) => (
                      <TableRow key={item.id} className="hover:bg-muted/50">
                        <TableCell className="font-mono text-sm">{item.staffId}</TableCell>
                        <TableCell className="font-medium">{item.employeeName}</TableCell>
                        <TableCell>{item.department}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatCurrency(item.basicSalary)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatCurrency(item.grossSalary)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatCurrency(item.incomeTax)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatCurrency(item.totalDeductions)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums font-semibold">
                          {formatCurrency(item.netSalary)}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                        No payroll items found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
