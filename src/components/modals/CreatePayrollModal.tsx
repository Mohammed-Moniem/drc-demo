import { useState } from 'react';
import { useKV } from '@github/spark/hooks';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { 
  PayrollRun, 
  PayrollItem, 
  Employee, 
  StatutoryConfig, 
  Loan 
} from '@/lib/types';
import { 
  generateId, 
  getPeriodDisplay,
  calculateIncomeTax,
  calculateSocialInsurance,
  calculateZakat
} from '@/lib/helpers';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface CreatePayrollModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (run: PayrollRun) => void;
}

export function CreatePayrollModal({ isOpen, onClose, onSuccess }: CreatePayrollModalProps) {
  const { user } = useAuth();
  const [employees] = useKV<Employee[]>('employees', []);
  const [statutoryConfigs] = useKV<StatutoryConfig[]>('statutory-configs', []);
  const [loans] = useKV<Loan[]>('loans', []);
  const [payrollRuns, setPayrollRuns] = useKV<PayrollRun[]>('payroll-runs', []);
  const [payrollItems, setPayrollItems] = useKV<PayrollItem[]>('payroll-items', []);

  const currentDate = new Date();
  const [month, setMonth] = useState(String(currentDate.getMonth() + 1));
  const [year, setYear] = useState(String(currentDate.getFullYear()));
  const [fxRate, setFxRate] = useState('1.00');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleCreate = async () => {
    if (!user) return;

    setIsProcessing(true);

    try {
      const activeEmployees = (employees || []).filter(e => e.isActive);

      if (activeEmployees.length === 0) {
        toast.error('No active employees found');
        setIsProcessing(false);
        return;
      }

      const payeTax = statutoryConfigs?.find(c => c.type === 'PAYE');
      const socialIns = statutoryConfigs?.find(c => c.type === 'SOCIAL_INSURANCE');
      const zakatConf = statutoryConfigs?.find(c => c.type === 'ZAKAT');

      const runId = generateId();
      const now = new Date().toISOString();

      const items: PayrollItem[] = activeEmployees.map(emp => {
        const basicSalary = emp.baseSalary;
        const totalAllowances = 0;
        const overtime = 0;
        const arrears = 0;
        const grossSalary = basicSalary + totalAllowances + overtime + arrears;

        const empLoans = (loans || []).filter(l => l.employeeId === emp.id && l.status === 'ACTIVE');
        const loanDeduction = empLoans.reduce((sum, l) => sum + l.monthlyInstallment, 0);

        const incomeTax = payeTax ? calculateIncomeTax(grossSalary, payeTax) : 0;
        const socialInsurance = socialIns ? calculateSocialInsurance(grossSalary, socialIns) : 0;
        const zakat = zakatConf ? calculateZakat(grossSalary, zakatConf) : 0;
        
        const otherDeductions = loanDeduction;
        const totalDeductions = incomeTax + socialInsurance + zakat + otherDeductions;
        const netSalary = grossSalary - totalDeductions;

        return {
          id: generateId(),
          payrollRunId: runId,
          employeeId: emp.id,
          staffId: emp.staffId,
          employeeName: `${emp.firstName} ${emp.lastName}`,
          department: emp.department,
          basicSalary,
          allowances: [],
          totalAllowances,
          overtime,
          arrears,
          loanDeduction,
          otherDeductions,
          grossSalary,
          incomeTax,
          socialInsurance,
          zakat,
          totalDeductions,
          netSalary,
          currency: 'SDG',
        };
      });

      const run: PayrollRun = {
        id: runId,
        period: getPeriodDisplay(Number(month), Number(year)),
        month: Number(month),
        year: Number(year),
        fxRate: Number(fxRate),
        status: 'DRAFT',
        createdBy: user.id,
        totalGross: items.reduce((sum, i) => sum + i.grossSalary, 0),
        totalNet: items.reduce((sum, i) => sum + i.netSalary, 0),
        totalTax: items.reduce((sum, i) => sum + i.incomeTax, 0),
        totalSocialInsurance: items.reduce((sum, i) => sum + i.socialInsurance, 0),
        totalZakat: items.reduce((sum, i) => sum + i.zakat, 0),
        employeeCount: items.length,
        createdAt: now,
        updatedAt: now,
      };

      setPayrollRuns((current) => [...(current || []), run]);
      setPayrollItems((current) => [...(current || []), ...items]);

      toast.success(`Payroll run created for ${run.period}`);
      onSuccess(run);
    } catch (error) {
      toast.error('Failed to create payroll run');
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Payroll Run</DialogTitle>
          <DialogDescription>
            Select the period and exchange rate for the payroll run
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="month">Month</Label>
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger id="month">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 12 }, (_, i) => {
                  const m = i + 1;
                  const date = new Date(2024, i, 1);
                  return (
                    <SelectItem key={m} value={String(m)}>
                      {date.toLocaleString('en-US', { month: 'long' })}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="year">Year</Label>
            <Select value={year} onValueChange={setYear}>
              <SelectTrigger id="year">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[2023, 2024, 2025, 2026].map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="fxRate">Exchange Rate (USD to SDG)</Label>
            <Input
              id="fxRate"
              type="number"
              step="0.01"
              value={fxRate}
              onChange={(e) => setFxRate(e.target.value)}
            />
          </div>

          <div className="p-4 bg-muted rounded-md">
            <p className="text-sm font-medium">Preview</p>
            <p className="text-2xl font-semibold mt-1">
              {getPeriodDisplay(Number(month), Number(year))}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {(employees || []).filter(e => e.isActive).length} active employees will be included
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isProcessing}>
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={isProcessing}>
            {isProcessing ? 'Creating...' : 'Create Payroll Run'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
