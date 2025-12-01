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
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { generateId } from "@/lib/helpers";
import {
  mockEmployees,
  mockLeaveRequests,
  mockPayrollItems,
  mockPayrollRuns,
  mockUsers,
} from "@/lib/mockData";
import type {
  AllowanceConfig,
  Employee,
  LeaveRequest,
  PayrollItem,
  PayrollRun,
  StatutoryBracket,
  StatutoryConfig,
  User,
} from "@/lib/types";
import { useKV } from "@github/spark/hooks";
import {
  Calculator,
  Database,
  FloppyDisk,
  Gear,
  Info,
  Money,
} from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";

export function SettingsPage() {
  const { user, hasRole } = useAuth();
  const [taxConfig, setTaxConfig] = useKV<StatutoryConfig | null>(
    "statutory-config-tax",
    null
  );
  const [siConfig, setSiConfig] = useKV<StatutoryConfig | null>(
    "statutory-config-si",
    null
  );
  const [zakatConfig, setZakatConfig] = useKV<StatutoryConfig | null>(
    "statutory-config-zakat",
    null
  );
  const [allowances, setAllowances] = useKV<AllowanceConfig[]>(
    "allowances",
    []
  );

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

  const [fxRate, setFxRate] = useKV<number>("default-fx-rate", 1);
  const [tempFxRate, setTempFxRate] = useState<string>("");

  const [editingTax, setEditingTax] = useState<StatutoryConfig | null>(null);
  const [editingSi, setEditingSi] = useState<StatutoryConfig | null>(null);
  const [editingZakat, setEditingZakat] = useState<StatutoryConfig | null>(
    null
  );

  const [newAllowance, setNewAllowance] = useState({
    name: "",
    code: "",
    type: "FIXED" as "FIXED" | "PERCENTAGE",
    value: "",
    appliesTo: "ALL",
    isTaxable: true,
  });

  const canManageSettings = hasRole(["ADMIN", "FINANCE"]);

  const handleResetData = () => {
    if (
      confirm(
        "Are you sure you want to reset all data to the default demo data? This cannot be undone."
      )
    ) {
      setEmployees(mockEmployees);
      setPayrollRuns(mockPayrollRuns);
      setPayrollItems(mockPayrollItems);
      setUsers(mockUsers);
      setLeaveRequests(mockLeaveRequests);
      toast.success("Demo data has been reset successfully");
    }
  };

  const initializeTaxConfig = () => {
    const defaultConfig: StatutoryConfig = {
      id: generateId(),
      type: "PAYE",
      description: "Sudan Income Tax (PAYE)",
      brackets: [
        { minIncome: 0, maxIncome: 15000, rate: 0, fixedAmount: 0 },
        { minIncome: 15000, maxIncome: 30000, rate: 5, fixedAmount: 0 },
        { minIncome: 30000, maxIncome: 50000, rate: 10, fixedAmount: 750 },
        { minIncome: 50000, maxIncome: null, rate: 15, fixedAmount: 2750 },
      ],
      updatedAt: new Date().toISOString(),
      updatedBy: user?.id || "",
    };
    setTaxConfig(defaultConfig);
    setEditingTax(defaultConfig);
  };

  const initializeSiConfig = () => {
    const defaultConfig: StatutoryConfig = {
      id: generateId(),
      type: "SOCIAL_INSURANCE",
      description: "Sudan Social Insurance Contribution",
      flatRate: 17,
      threshold: 0,
      updatedAt: new Date().toISOString(),
      updatedBy: user?.id || "",
    };
    setSiConfig(defaultConfig);
    setEditingSi(defaultConfig);
  };

  const initializeZakatConfig = () => {
    const defaultConfig: StatutoryConfig = {
      id: generateId(),
      type: "ZAKAT",
      description: "Sudan Zakat Deduction",
      flatRate: 2.5,
      threshold: 5000,
      updatedAt: new Date().toISOString(),
      updatedBy: user?.id || "",
    };
    setZakatConfig(defaultConfig);
    setEditingZakat(defaultConfig);
  };

  const handleSaveTaxConfig = () => {
    if (!editingTax || !user) return;

    const updatedConfig = {
      ...editingTax,
      updatedAt: new Date().toISOString(),
      updatedBy: user.id,
    };

    setTaxConfig(updatedConfig);
    toast.success("Income tax configuration saved");
  };

  const handleSaveSiConfig = () => {
    if (!editingSi || !user) return;

    const updatedConfig = {
      ...editingSi,
      updatedAt: new Date().toISOString(),
      updatedBy: user.id,
    };

    setSiConfig(updatedConfig);
    toast.success("Social insurance configuration saved");
  };

  const handleSaveZakatConfig = () => {
    if (!editingZakat || !user) return;

    const updatedConfig = {
      ...editingZakat,
      updatedAt: new Date().toISOString(),
      updatedBy: user.id,
    };

    setZakatConfig(updatedConfig);
    toast.success("Zakat configuration saved");
  };

  const handleSaveFxRate = () => {
    const rate = parseFloat(tempFxRate);
    if (isNaN(rate) || rate <= 0) {
      toast.error("Please enter a valid exchange rate");
      return;
    }

    setFxRate(rate);
    setTempFxRate("");
    toast.success("Default FX rate updated");
  };

  const handleAddAllowance = () => {
    if (
      !newAllowance.name.trim() ||
      !newAllowance.code.trim() ||
      !newAllowance.value
    ) {
      toast.error("Please fill in all required fields");
      return;
    }

    const value = parseFloat(newAllowance.value);
    if (isNaN(value) || value <= 0) {
      toast.error("Please enter a valid value");
      return;
    }

    if (
      allowances?.some(
        (a) => a.code.toUpperCase() === newAllowance.code.toUpperCase()
      )
    ) {
      toast.error("An allowance with this code already exists");
      return;
    }

    const allowance: AllowanceConfig = {
      id: generateId(),
      name: newAllowance.name.trim(),
      code: newAllowance.code.toUpperCase().trim(),
      type: newAllowance.type,
      value,
      appliesTo: newAllowance.appliesTo,
      isTaxable: newAllowance.isTaxable,
      createdAt: new Date().toISOString(),
    };

    setAllowances((current) => [...(current || []), allowance]);
    setNewAllowance({
      name: "",
      code: "",
      type: "FIXED",
      value: "",
      appliesTo: "ALL",
      isTaxable: true,
    });
    toast.success("Allowance added successfully");
  };

  const handleDeleteAllowance = (id: string) => {
    setAllowances((current) => (current || []).filter((a) => a.id !== id));
    toast.success("Allowance deleted");
  };

  const updateTaxBracket = (
    index: number,
    field: keyof StatutoryBracket,
    value: number | null
  ) => {
    if (!editingTax?.brackets) return;

    const newBrackets = [...editingTax.brackets];
    newBrackets[index] = { ...newBrackets[index], [field]: value };
    setEditingTax({ ...editingTax, brackets: newBrackets });
  };

  if (!canManageSettings) {
    return (
      <div className="p-6 lg:p-8">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Gear size={48} className="text-muted-foreground mb-4" />
            <p className="text-lg font-semibold mb-2">Access Denied</p>
            <p className="text-muted-foreground text-center">
              You don't have permission to manage system settings. This feature
              is only available to administrators and finance users.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-semibold text-foreground tracking-tight">
          Settings
        </h1>
        <p className="text-muted-foreground mt-1">
          Configure payroll calculations and system parameters
        </p>
      </div>

      <Tabs defaultValue="statutory" className="space-y-6">
        <TabsList>
          <TabsTrigger value="statutory">
            <Calculator className="mr-2" size={16} />
            Statutory
          </TabsTrigger>
          <TabsTrigger value="allowances">
            <Money className="mr-2" size={16} />
            Allowances
          </TabsTrigger>
          <TabsTrigger value="general">
            <Gear className="mr-2" size={16} />
            General
          </TabsTrigger>
        </TabsList>

        <TabsContent value="statutory" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Income Tax (PAYE) Configuration</CardTitle>
              <CardDescription>
                Configure progressive tax brackets for Sudan income tax
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!taxConfig ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">
                    No tax configuration found
                  </p>
                  <Button onClick={initializeTaxConfig}>
                    Initialize Default Configuration
                  </Button>
                </div>
              ) : (
                <>
                  {editingTax && (
                    <div className="space-y-4">
                      <div className="bg-muted/50 p-4 rounded-lg">
                        <div className="flex items-start gap-2 mb-2">
                          <Info
                            size={16}
                            className="text-muted-foreground mt-0.5"
                          />
                          <p className="text-sm text-muted-foreground">
                            Configure tax brackets with minimum income, maximum
                            income (null for unlimited), tax rate percentage,
                            and fixed amount.
                          </p>
                        </div>
                      </div>

                      {editingTax.brackets?.map((bracket, index) => (
                        <div
                          key={index}
                          className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted/30 rounded-lg"
                        >
                          <div>
                            <Label className="text-xs">Min Income (SDG)</Label>
                            <Input
                              type="number"
                              value={bracket.minIncome}
                              onChange={(e) =>
                                updateTaxBracket(
                                  index,
                                  "minIncome",
                                  parseFloat(e.target.value)
                                )
                              }
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Max Income (SDG)</Label>
                            <Input
                              type="number"
                              value={bracket.maxIncome ?? ""}
                              onChange={(e) =>
                                updateTaxBracket(
                                  index,
                                  "maxIncome",
                                  e.target.value
                                    ? parseFloat(e.target.value)
                                    : null
                                )
                              }
                              placeholder="Unlimited"
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Rate (%)</Label>
                            <Input
                              type="number"
                              step="0.1"
                              value={bracket.rate}
                              onChange={(e) =>
                                updateTaxBracket(
                                  index,
                                  "rate",
                                  parseFloat(e.target.value)
                                )
                              }
                            />
                          </div>
                          <div>
                            <Label className="text-xs">
                              Fixed Amount (SDG)
                            </Label>
                            <Input
                              type="number"
                              value={bracket.fixedAmount ?? 0}
                              onChange={(e) =>
                                updateTaxBracket(
                                  index,
                                  "fixedAmount",
                                  parseFloat(e.target.value)
                                )
                              }
                            />
                          </div>
                        </div>
                      ))}

                      <Button onClick={handleSaveTaxConfig}>
                        <FloppyDisk className="mr-2" size={16} />
                        Save Tax Configuration
                      </Button>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Social Insurance Configuration</CardTitle>
              <CardDescription>
                Configure flat-rate social insurance contribution
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!siConfig ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">
                    No social insurance configuration found
                  </p>
                  <Button onClick={initializeSiConfig}>
                    Initialize Default Configuration
                  </Button>
                </div>
              ) : (
                <>
                  {editingSi && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="si-rate">Contribution Rate (%)</Label>
                          <Input
                            id="si-rate"
                            type="number"
                            step="0.1"
                            value={editingSi.flatRate ?? ""}
                            onChange={(e) =>
                              setEditingSi({
                                ...editingSi,
                                flatRate: parseFloat(e.target.value),
                              })
                            }
                          />
                        </div>
                        <div>
                          <Label htmlFor="si-threshold">
                            Exemption Threshold (SDG)
                          </Label>
                          <Input
                            id="si-threshold"
                            type="number"
                            value={editingSi.threshold ?? 0}
                            onChange={(e) =>
                              setEditingSi({
                                ...editingSi,
                                threshold: parseFloat(e.target.value),
                              })
                            }
                          />
                        </div>
                      </div>

                      <Button onClick={handleSaveSiConfig}>
                        <FloppyDisk className="mr-2" size={16} />
                        Save Social Insurance Configuration
                      </Button>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Zakat Configuration</CardTitle>
              <CardDescription>
                Configure Zakat deduction rate and threshold
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!zakatConfig ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">
                    No Zakat configuration found
                  </p>
                  <Button onClick={initializeZakatConfig}>
                    Initialize Default Configuration
                  </Button>
                </div>
              ) : (
                <>
                  {editingZakat && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="zakat-rate">Zakat Rate (%)</Label>
                          <Input
                            id="zakat-rate"
                            type="number"
                            step="0.1"
                            value={editingZakat.flatRate ?? ""}
                            onChange={(e) =>
                              setEditingZakat({
                                ...editingZakat,
                                flatRate: parseFloat(e.target.value),
                              })
                            }
                          />
                        </div>
                        <div>
                          <Label htmlFor="zakat-threshold">
                            Minimum Income Threshold (SDG)
                          </Label>
                          <Input
                            id="zakat-threshold"
                            type="number"
                            value={editingZakat.threshold ?? 0}
                            onChange={(e) =>
                              setEditingZakat({
                                ...editingZakat,
                                threshold: parseFloat(e.target.value),
                              })
                            }
                          />
                        </div>
                      </div>

                      <Button onClick={handleSaveZakatConfig}>
                        <FloppyDisk className="mr-2" size={16} />
                        Save Zakat Configuration
                      </Button>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="allowances" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Add New Allowance</CardTitle>
              <CardDescription>
                Create allowances that can be applied to employee salaries
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="allowance-name">Allowance Name *</Label>
                  <Input
                    id="allowance-name"
                    value={newAllowance.name}
                    onChange={(e) =>
                      setNewAllowance({ ...newAllowance, name: e.target.value })
                    }
                    placeholder="Housing Allowance"
                  />
                </div>
                <div>
                  <Label htmlFor="allowance-code">Code *</Label>
                  <Input
                    id="allowance-code"
                    value={newAllowance.code}
                    onChange={(e) =>
                      setNewAllowance({
                        ...newAllowance,
                        code: e.target.value.toUpperCase(),
                      })
                    }
                    placeholder="HOUSE"
                  />
                </div>
                <div>
                  <Label htmlFor="allowance-type">Type *</Label>
                  <select
                    id="allowance-type"
                    value={newAllowance.type}
                    onChange={(e) =>
                      setNewAllowance({
                        ...newAllowance,
                        type: e.target.value as "FIXED" | "PERCENTAGE",
                      })
                    }
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="FIXED">Fixed Amount</option>
                    <option value="PERCENTAGE">Percentage of Base</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="allowance-value">
                    Value *{" "}
                    {newAllowance.type === "PERCENTAGE" ? "(%)" : "(SDG)"}
                  </Label>
                  <Input
                    id="allowance-value"
                    type="number"
                    step="0.01"
                    value={newAllowance.value}
                    onChange={(e) =>
                      setNewAllowance({
                        ...newAllowance,
                        value: e.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="allowance-applies">Applies To</Label>
                  <Input
                    id="allowance-applies"
                    value={newAllowance.appliesTo}
                    onChange={(e) =>
                      setNewAllowance({
                        ...newAllowance,
                        appliesTo: e.target.value,
                      })
                    }
                    placeholder="ALL, NATIONAL, INTERNATIONAL"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="allowance-taxable"
                    type="checkbox"
                    checked={newAllowance.isTaxable}
                    onChange={(e) =>
                      setNewAllowance({
                        ...newAllowance,
                        isTaxable: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <Label
                    htmlFor="allowance-taxable"
                    className="font-normal cursor-pointer"
                  >
                    Taxable
                  </Label>
                </div>
              </div>

              <Button onClick={handleAddAllowance}>
                <FloppyDisk className="mr-2" size={16} />
                Add Allowance
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Existing Allowances</CardTitle>
              <CardDescription>Manage configured allowances</CardDescription>
            </CardHeader>
            <CardContent>
              {allowances && allowances.length > 0 ? (
                <div className="space-y-2">
                  {allowances.map((allowance) => (
                    <div
                      key={allowance.id}
                      className="flex items-center justify-between p-4 bg-muted/50 rounded-lg"
                    >
                      <div>
                        <p className="font-semibold">
                          {allowance.name} ({allowance.code})
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {allowance.type === "FIXED"
                            ? `SDG ${allowance.value.toFixed(2)}`
                            : `${allowance.value}% of base salary`}
                          {" • "}
                          {allowance.isTaxable ? "Taxable" : "Non-taxable"}
                          {" • "}
                          Applies to: {allowance.appliesTo}
                        </p>
                      </div>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDeleteAllowance(allowance.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  No allowances configured yet
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="general" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Exchange Rate Settings</CardTitle>
              <CardDescription>
                Configure default FX rate for currency conversions
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-end gap-4">
                <div className="flex-1">
                  <Label htmlFor="fx-rate">Current Default FX Rate</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-2xl font-semibold tabular-nums">
                      {(fxRate || 1).toFixed(4)}
                    </span>
                    <span className="text-muted-foreground">USD/SDG</span>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <div>
                  <Label htmlFor="new-fx-rate">New FX Rate</Label>
                  <Input
                    id="new-fx-rate"
                    type="number"
                    step="0.0001"
                    value={tempFxRate}
                    onChange={(e) => setTempFxRate(e.target.value)}
                    placeholder={`Current: ${fxRate || 1}`}
                  />
                </div>

                <Button onClick={handleSaveFxRate} disabled={!tempFxRate}>
                  <FloppyDisk className="mr-2" size={16} />
                  Update FX Rate
                </Button>
              </div>

              <div className="bg-muted/50 p-4 rounded-lg">
                <div className="flex items-start gap-2">
                  <Info size={16} className="text-muted-foreground mt-0.5" />
                  <p className="text-sm text-muted-foreground">
                    This rate will be used as the default for new payroll runs.
                    Each payroll run can override this with a specific rate.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Data Management</CardTitle>
              <CardDescription>
                Manage application data and reset to defaults
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Reset Demo Data</h4>
                  <p className="text-sm text-muted-foreground">
                    Reset all employees, payroll runs, and other data to the
                    initial demo state.
                  </p>
                </div>
                <Button variant="destructive" onClick={handleResetData}>
                  <Database className="mr-2" size={16} />
                  Reset Data
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>System Information</CardTitle>
              <CardDescription>
                Application details and version information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Application Name:</span>
                <span className="font-semibold">
                  DRC Sudan Payroll Management
                </span>
              </div>
              <Separator />
              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Version:</span>
                <span className="font-semibold">1.0.0</span>
              </div>
              <Separator />
              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Logged in as:</span>
                <span className="font-semibold">
                  {user?.name} ({user?.role})
                </span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
