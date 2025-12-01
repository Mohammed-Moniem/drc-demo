import { useState, useEffect } from 'react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Employee, StaffType } from '@/lib/types';
import { generateId } from '@/lib/helpers';
import { toast } from 'sonner';

interface EmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee: Employee | null;
  onSave: (employee: Employee) => void;
}

export function EmployeeModal({ isOpen, onClose, employee, onSave }: EmployeeModalProps) {
  const [formData, setFormData] = useState<Partial<Employee>>({
    firstName: '',
    lastName: '',
    staffId: '',
    nationality: '',
    staffType: 'NATIONAL',
    location: '',
    department: '',
    grade: '',
    position: '',
    baseSalary: 0,
    bankName: '',
    bankAccountNumber: '',
    iban: '',
    taxNumber: '',
    socialInsuranceNumber: '',
    zakatNumber: '',
    hireDate: '',
    isActive: true,
  });

  useEffect(() => {
    if (employee) {
      setFormData(employee);
    } else {
      setFormData({
        firstName: '',
        lastName: '',
        staffId: '',
        nationality: 'Sudanese',
        staffType: 'NATIONAL',
        location: '',
        department: '',
        grade: '',
        position: '',
        baseSalary: 0,
        bankName: '',
        bankAccountNumber: '',
        iban: '',
        taxNumber: '',
        socialInsuranceNumber: '',
        zakatNumber: '',
        hireDate: new Date().toISOString().split('T')[0],
        isActive: true,
      });
    }
  }, [employee, isOpen]);

  const handleSubmit = () => {
    if (!formData.firstName || !formData.lastName || !formData.staffId || !formData.department) {
      toast.error('Please fill in all required fields');
      return;
    }

    const now = new Date().toISOString();
    const employeeData: Employee = {
      ...formData,
      id: employee?.id || generateId(),
      firstName: formData.firstName!,
      lastName: formData.lastName!,
      staffId: formData.staffId!,
      nationality: formData.nationality!,
      staffType: formData.staffType as StaffType,
      location: formData.location!,
      department: formData.department!,
      grade: formData.grade!,
      position: formData.position!,
      baseSalary: Number(formData.baseSalary) || 0,
      bankName: formData.bankName!,
      bankAccountNumber: formData.bankAccountNumber!,
      iban: formData.iban,
      taxNumber: formData.taxNumber,
      socialInsuranceNumber: formData.socialInsuranceNumber,
      zakatNumber: formData.zakatNumber,
      allowances: [],
      isActive: formData.isActive!,
      hireDate: formData.hireDate!,
      terminationDate: formData.terminationDate,
      createdAt: employee?.createdAt || now,
      updatedAt: now,
    };

    onSave(employeeData);
    toast.success(employee ? 'Employee updated successfully' : 'Employee created successfully');
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{employee ? 'Edit Employee' : 'Add New Employee'}</DialogTitle>
          <DialogDescription>
            {employee ? 'Update employee information' : 'Enter employee details below'}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="personal" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="personal">Personal</TabsTrigger>
            <TabsTrigger value="job">Job Details</TabsTrigger>
            <TabsTrigger value="financial">Financial</TabsTrigger>
          </TabsList>

          <TabsContent value="personal" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">
                  First Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="firstName"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="lastName">
                  Last Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="lastName"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="staffId">
                  Staff ID <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="staffId"
                  value={formData.staffId}
                  onChange={(e) => setFormData({ ...formData, staffId: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="nationality">Nationality</Label>
                <Input
                  id="nationality"
                  value={formData.nationality}
                  onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="staffType">Staff Type</Label>
              <Select
                value={formData.staffType}
                onValueChange={(value) => setFormData({ ...formData, staffType: value as StaffType })}
              >
                <SelectTrigger id="staffType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NATIONAL">National</SelectItem>
                  <SelectItem value="INTERNATIONAL">International</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="hireDate">Hire Date</Label>
              <Input
                id="hireDate"
                type="date"
                value={formData.hireDate}
                onChange={(e) => setFormData({ ...formData, hireDate: e.target.value })}
              />
            </div>
          </TabsContent>

          <TabsContent value="job" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="department">
                  Department <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="department"
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  placeholder="e.g., Protection, Logistics"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="e.g., Khartoum, Darfur"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="position">Position</Label>
                <Input
                  id="position"
                  value={formData.position}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                  placeholder="e.g., Protection Officer"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="grade">Grade</Label>
                <Input
                  id="grade"
                  value={formData.grade}
                  onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                  placeholder="e.g., G7, G8"
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="financial" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="baseSalary">Base Salary (SDG)</Label>
              <Input
                id="baseSalary"
                type="number"
                value={formData.baseSalary}
                onChange={(e) => setFormData({ ...formData, baseSalary: Number(e.target.value) })}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="bankName">Bank Name</Label>
                <Input
                  id="bankName"
                  value={formData.bankName}
                  onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                  placeholder="e.g., Bank of Khartoum"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="bankAccountNumber">Account Number</Label>
                <Input
                  id="bankAccountNumber"
                  value={formData.bankAccountNumber}
                  onChange={(e) => setFormData({ ...formData, bankAccountNumber: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="iban">IBAN (Optional)</Label>
              <Input
                id="iban"
                value={formData.iban}
                onChange={(e) => setFormData({ ...formData, iban: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="taxNumber">Tax Number</Label>
                <Input
                  id="taxNumber"
                  value={formData.taxNumber}
                  onChange={(e) => setFormData({ ...formData, taxNumber: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="socialInsuranceNumber">Social Insurance Number</Label>
                <Input
                  id="socialInsuranceNumber"
                  value={formData.socialInsuranceNumber}
                  onChange={(e) => setFormData({ ...formData, socialInsuranceNumber: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="zakatNumber">Zakat Number</Label>
              <Input
                id="zakatNumber"
                value={formData.zakatNumber}
                onChange={(e) => setFormData({ ...formData, zakatNumber: e.target.value })}
              />
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>
            {employee ? 'Update' : 'Create'} Employee
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
