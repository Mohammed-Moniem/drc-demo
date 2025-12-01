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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/hooks/useAuth";
import { formatDateTime, generateId, validateEmail } from "@/lib/helpers";
import type { User, UserRole } from "@/lib/types";
import { useKV } from "@github/spark/hooks";
import {
  CheckCircle,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Rows,
  Shield,
  SquaresFour,
  User as UserIcon,
  XCircle,
} from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";

interface UsersPageProps {
  users?: User[];
}

export function UsersPage({ users: propUsers }: UsersPageProps) {
  const { user: currentUser, hasRole } = useAuth();
  const [kvUsers, setKvUsers] = useKV<User[]>("users", []);
  const users = propUsers || kvUsers;
  const setUsers = setKvUsers;

  const [searchQuery, setSearchQuery] = useState("");
  const [filterRole, setFilterRole] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");

  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    role: "HR" as UserRole,
  });

  const canManageUsers = hasRole(["ADMIN"]);

  const filteredUsers =
    users?.filter((user) => {
      const matchesSearch =
        !searchQuery ||
        user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesRole = filterRole === "all" || user.role === filterRole;
      const matchesStatus =
        filterStatus === "all" ||
        (filterStatus === "active" && user.isActive) ||
        (filterStatus === "inactive" && !user.isActive);

      return matchesSearch && matchesRole && matchesStatus;
    }) || [];

  const activeUsers = users?.filter((u) => u.isActive).length || 0;
  const inactiveUsers = users?.filter((u) => !u.isActive).length || 0;
  const adminCount =
    users?.filter((u) => u.role === "ADMIN" && u.isActive).length || 0;

  const handleCreateUser = () => {
    if (!newUser.name.trim() || !newUser.email.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!validateEmail(newUser.email)) {
      toast.error("Please enter a valid email address");
      return;
    }

    if (
      users?.some((u) => u.email.toLowerCase() === newUser.email.toLowerCase())
    ) {
      toast.error("A user with this email already exists");
      return;
    }

    const user: User = {
      id: generateId(),
      name: newUser.name.trim(),
      email: newUser.email.trim().toLowerCase(),
      role: newUser.role,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setUsers((current) => [...(current || []), user]);

    setNewUser({ name: "", email: "", role: "HR" });
    setIsCreateOpen(false);
    toast.success('User created successfully. Default password is "demo123"');
  };

  const handleEditUser = () => {
    if (!editingUser) return;

    if (!editingUser.name.trim() || !editingUser.email.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!validateEmail(editingUser.email)) {
      toast.error("Please enter a valid email address");
      return;
    }

    if (
      users?.some(
        (u) =>
          u.id !== editingUser.id &&
          u.email.toLowerCase() === editingUser.email.toLowerCase()
      )
    ) {
      toast.error("A user with this email already exists");
      return;
    }

    setUsers((current) =>
      (current || []).map((user) =>
        user.id === editingUser.id
          ? {
              ...editingUser,
              email: editingUser.email.toLowerCase(),
              updatedAt: new Date().toISOString(),
            }
          : user
      )
    );

    setEditingUser(null);
    setIsEditOpen(false);
    toast.success("User updated successfully");
  };

  const handleToggleUserStatus = (userId: string) => {
    const user = users?.find((u) => u.id === userId);
    if (!user) return;

    if (user.id === currentUser?.id) {
      toast.error("You cannot deactivate your own account");
      return;
    }

    setUsers((current) =>
      (current || []).map((u) =>
        u.id === userId
          ? {
              ...u,
              isActive: !u.isActive,
              updatedAt: new Date().toISOString(),
            }
          : u
      )
    );

    toast.success(
      `User ${user.isActive ? "deactivated" : "activated"} successfully`
    );
  };

  const openEditDialog = (user: User) => {
    setEditingUser({ ...user });
    setIsEditOpen(true);
  };

  const getRoleBadge = (role: UserRole) => {
    const variants: Record<UserRole, { className: string }> = {
      ADMIN: { className: "bg-purple-100 text-purple-800 border-purple-200" },
      HR: { className: "bg-blue-100 text-blue-800 border-blue-200" },
      FINANCE: { className: "bg-green-100 text-green-800 border-green-200" },
      AUDITOR: { className: "bg-amber-100 text-amber-800 border-amber-200" },
      EMPLOYEE: { className: "bg-gray-100 text-gray-800 border-gray-200" },
    };

    const config = variants[role];

    return (
      <Badge variant="outline" className={config.className}>
        {role}
      </Badge>
    );
  };

  if (!canManageUsers) {
    return (
      <div className="p-6 lg:p-8">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Shield size={48} className="text-muted-foreground mb-4" />
            <p className="text-lg font-semibold mb-2">Access Denied</p>
            <p className="text-muted-foreground text-center">
              You don't have permission to manage users. This feature is only
              available to administrators.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-foreground tracking-tight">
            User Management
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage system users and permissions
          </p>
        </div>

        <div className="flex gap-2">
          <div className="flex border rounded-md">
            <Button
              variant={viewMode === "table" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("table")}
              className="rounded-r-none"
            >
              <Rows size={18} />
            </Button>
            <Button
              variant={viewMode === "cards" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("cards")}
              className="rounded-l-none"
            >
              <SquaresFour size={18} />
            </Button>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button size="lg">
                <Plus className="mr-2" size={20} />
                Add User
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Create New User</DialogTitle>
                <DialogDescription>
                  Add a new user to the payroll system
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="user-name">Full Name *</Label>
                  <Input
                    id="user-name"
                    value={newUser.name}
                    onChange={(e) =>
                      setNewUser({ ...newUser, name: e.target.value })
                    }
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <Label htmlFor="user-email">Email *</Label>
                  <Input
                    id="user-email"
                    type="email"
                    value={newUser.email}
                    onChange={(e) =>
                      setNewUser({ ...newUser, email: e.target.value })
                    }
                    placeholder="john.doe@example.com"
                  />
                </div>

                <div>
                  <Label htmlFor="user-role">Role *</Label>
                  <Select
                    value={newUser.role}
                    onValueChange={(value) =>
                      setNewUser({ ...newUser, role: value as UserRole })
                    }
                  >
                    <SelectTrigger id="user-role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ADMIN">Admin</SelectItem>
                      <SelectItem value="HR">HR</SelectItem>
                      <SelectItem value="FINANCE">Finance</SelectItem>
                      <SelectItem value="AUDITOR">Auditor</SelectItem>
                      <SelectItem value="EMPLOYEE">Employee</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="bg-muted/50 p-3 rounded-md">
                  <p className="text-sm text-muted-foreground">
                    Default password will be set to{" "}
                    <code className="font-mono font-semibold">demo123</code>
                  </p>
                </div>

                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => setIsCreateOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleCreateUser}>Create User</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Users</CardDescription>
            <CardTitle className="text-3xl tabular-nums">
              {activeUsers}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Inactive Users</CardDescription>
            <CardTitle className="text-3xl tabular-nums">
              {inactiveUsers}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Administrators</CardDescription>
            <CardTitle className="text-3xl tabular-nums">
              {adminCount}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1 min-w-64">
          <MagnifyingGlass
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            size={16}
          />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search users..."
            className="pl-10"
          />
        </div>

        <Select value={filterRole} onValueChange={setFilterRole}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="ADMIN">Admin</SelectItem>
            <SelectItem value="HR">HR</SelectItem>
            <SelectItem value="FINANCE">Finance</SelectItem>
            <SelectItem value="AUDITOR">Auditor</SelectItem>
            <SelectItem value="EMPLOYEE">Employee</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {viewMode === "table" ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length > 0 ? (
                  filteredUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <UserIcon
                            size={16}
                            className="text-muted-foreground"
                          />
                          {user.name}
                        </div>
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{getRoleBadge(user.role)}</TableCell>
                      <TableCell>
                        {user.isActive ? (
                          <Badge
                            variant="outline"
                            className="gap-1 bg-green-100 text-green-800 border-green-200"
                          >
                            <CheckCircle size={14} />
                            Active
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="gap-1 bg-gray-100 text-gray-800 border-gray-200"
                          >
                            <XCircle size={14} />
                            Inactive
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDateTime(user.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditDialog(user)}
                          >
                            <PencilSimple size={16} />
                          </Button>
                          <Button
                            size="sm"
                            variant={user.isActive ? "outline" : "default"}
                            onClick={() => handleToggleUserStatus(user.id)}
                            disabled={user.id === currentUser?.id}
                          >
                            {user.isActive ? "Deactivate" : "Activate"}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="text-center py-8 text-muted-foreground"
                    >
                      No users found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredUsers.length > 0 ? (
            filteredUsers.map((user) => (
              <Card key={user.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <CardTitle className="text-base flex items-center gap-2">
                        <UserIcon size={16} className="text-muted-foreground" />
                        {user.name}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {user.email}
                      </CardDescription>
                    </div>
                    {user.isActive ? (
                      <Badge
                        variant="outline"
                        className="gap-1 bg-green-100 text-green-800 border-green-200"
                      >
                        <CheckCircle size={14} />
                        Active
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="gap-1 bg-gray-100 text-gray-800 border-gray-200"
                      >
                        <XCircle size={14} />
                        Inactive
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Role:</span>
                    {getRoleBadge(user.role)}
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Created:</span>
                    <span className="text-xs">
                      {formatDateTime(user.createdAt)}
                    </span>
                  </div>
                  <div className="flex gap-2 pt-2 border-t">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditDialog(user)}
                      className="flex-1"
                    >
                      <PencilSimple className="mr-1" size={16} />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant={user.isActive ? "outline" : "default"}
                      onClick={() => handleToggleUserStatus(user.id)}
                      disabled={user.id === currentUser?.id}
                      className="flex-1"
                    >
                      {user.isActive ? "Deactivate" : "Activate"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card className="col-span-full">
              <CardContent className="text-center py-8 text-muted-foreground">
                No users found
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {editingUser && (
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Edit User</DialogTitle>
              <DialogDescription>
                Update user information and permissions
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-user-name">Full Name *</Label>
                <Input
                  id="edit-user-name"
                  value={editingUser.name}
                  onChange={(e) =>
                    setEditingUser({ ...editingUser, name: e.target.value })
                  }
                />
              </div>

              <div>
                <Label htmlFor="edit-user-email">Email *</Label>
                <Input
                  id="edit-user-email"
                  type="email"
                  value={editingUser.email}
                  onChange={(e) =>
                    setEditingUser({ ...editingUser, email: e.target.value })
                  }
                />
              </div>

              <div>
                <Label htmlFor="edit-user-role">Role *</Label>
                <Select
                  value={editingUser.role}
                  onValueChange={(value) =>
                    setEditingUser({ ...editingUser, role: value as UserRole })
                  }
                >
                  <SelectTrigger id="edit-user-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ADMIN">Admin</SelectItem>
                    <SelectItem value="HR">HR</SelectItem>
                    <SelectItem value="FINANCE">Finance</SelectItem>
                    <SelectItem value="AUDITOR">Auditor</SelectItem>
                    <SelectItem value="EMPLOYEE">Employee</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="edit-user-active">Active Status</Label>
                <Switch
                  id="edit-user-active"
                  checked={editingUser.isActive}
                  onCheckedChange={(checked) =>
                    setEditingUser({ ...editingUser, isActive: checked })
                  }
                  disabled={editingUser.id === currentUser?.id}
                />
              </div>

              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setIsEditOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleEditUser}>Save Changes</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
