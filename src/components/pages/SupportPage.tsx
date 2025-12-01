import { useState } from 'react';
import { useKV } from '@github/spark/hooks';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Plus,
  MagnifyingGlass,
  Clock,
  CheckCircle,
  Warning,
  Spinner,
  User,
  Calendar,
  SquaresFour,
  Rows,
  Eye
} from '@phosphor-icons/react';
import type { SupportTicket, TicketStatus, TicketPriority, User as UserType } from '@/lib/types';
import { generateId, formatDateTime } from '@/lib/helpers';
import { toast } from 'sonner';

export function SupportPage() {
  const { user } = useAuth();
  const [tickets, setTickets] = useKV<SupportTicket[]>('support-tickets', []);
  const [users] = useKV<UserType[]>('users', []);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('cards');

  const [newTicket, setNewTicket] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM' as TicketPriority
  });

  const [resolution, setResolution] = useState('');

  const getStatusBadge = (status: TicketStatus) => {
    const variants: Record<TicketStatus, { variant: 'default' | 'secondary' | 'outline'; icon: typeof Clock; className: string }> = {
      OPEN: { variant: 'secondary', icon: Clock, className: 'bg-amber-100 text-amber-800 border-amber-200' },
      IN_PROGRESS: { variant: 'default', icon: Spinner, className: 'bg-blue-100 text-blue-800 border-blue-200' },
      RESOLVED: { variant: 'outline', icon: CheckCircle, className: 'bg-green-100 text-green-800 border-green-200' }
    };

    const config = variants[status];
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className={`gap-1 ${config.className}`}>
        <Icon size={14} />
        {status.replace('_', ' ')}
      </Badge>
    );
  };

  const getPriorityBadge = (priority: TicketPriority) => {
    const variants: Record<TicketPriority, { className: string }> = {
      LOW: { className: 'bg-gray-100 text-gray-800 border-gray-200' },
      MEDIUM: { className: 'bg-amber-100 text-amber-800 border-amber-200' },
      HIGH: { className: 'bg-red-100 text-red-800 border-red-200' }
    };

    const config = variants[priority];

    return (
      <Badge variant="outline" className={config.className}>
        {priority}
      </Badge>
    );
  };

  const filteredTickets = tickets?.filter(ticket => {
    const matchesSearch = !searchQuery || 
      ticket.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.createdByName.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || ticket.status === filterStatus;
    const matchesPriority = filterPriority === 'all' || ticket.priority === filterPriority;

    return matchesSearch && matchesStatus && matchesPriority;
  }) || [];

  const openTickets = filteredTickets.filter(t => t.status === 'OPEN');
  const inProgressTickets = filteredTickets.filter(t => t.status === 'IN_PROGRESS');
  const resolvedTickets = filteredTickets.filter(t => t.status === 'RESOLVED');

  const handleCreateTicket = () => {
    if (!newTicket.title.trim() || !newTicket.description.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (!user) {
      toast.error('User not authenticated');
      return;
    }

    const ticket: SupportTicket = {
      id: generateId(),
      title: newTicket.title.trim(),
      description: newTicket.description.trim(),
      priority: newTicket.priority,
      status: 'OPEN',
      createdBy: user.id,
      createdByName: user.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    setTickets((current) => [...(current || []), ticket]);
    
    setNewTicket({ title: '', description: '', priority: 'MEDIUM' });
    setIsCreateOpen(false);
    toast.success('Support ticket created successfully');
  };

  const handleAssignTicket = (ticketId: string, userId: string) => {
    setTickets((current) =>
      (current || []).map(ticket =>
        ticket.id === ticketId
          ? { 
              ...ticket, 
              assignedTo: userId,
              status: 'IN_PROGRESS' as TicketStatus,
              updatedAt: new Date().toISOString()
            }
          : ticket
      )
    );
    toast.success('Ticket assigned successfully');
  };

  const handleUpdateStatus = (ticketId: string, status: TicketStatus) => {
    setTickets((current) =>
      (current || []).map(ticket =>
        ticket.id === ticketId
          ? { 
              ...ticket, 
              status,
              updatedAt: new Date().toISOString()
            }
          : ticket
      )
    );
    toast.success('Ticket status updated');
  };

  const handleResolveTicket = () => {
    if (!selectedTicket || !resolution.trim()) {
      toast.error('Please provide a resolution');
      return;
    }

    setTickets((current) =>
      (current || []).map(ticket =>
        ticket.id === selectedTicket.id
          ? { 
              ...ticket, 
              status: 'RESOLVED' as TicketStatus,
              resolution: resolution.trim(),
              resolvedAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            }
          : ticket
      )
    );
    
    setResolution('');
    setSelectedTicket(null);
    setIsDetailOpen(false);
    toast.success('Ticket resolved successfully');
  };

  const openTicketDetail = (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    setIsDetailOpen(true);
  };

  const TicketCard = ({ ticket }: { ticket: SupportTicket }) => {
    const assignedUser = users?.find(u => u.id === ticket.assignedTo);

    return (
      <Card 
        className="hover:shadow-md transition-shadow cursor-pointer"
        onClick={() => openTicketDetail(ticket)}
      >
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-base">{ticket.title}</CardTitle>
            <div className="flex gap-1">
              {getStatusBadge(ticket.status)}
              {getPriorityBadge(ticket.priority)}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground line-clamp-2">{ticket.description}</p>
          
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <User size={14} />
              <span>{ticket.createdByName}</span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar size={14} />
              <span>{formatDateTime(ticket.createdAt)}</span>
            </div>
          </div>

          {assignedUser && (
            <div className="pt-2 border-t">
              <p className="text-xs text-muted-foreground">
                Assigned to: <span className="font-medium text-foreground">{assignedUser.name}</span>
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  const renderTickets = (tickets: SupportTicket[], emptyMessage: string) => {
    if (tickets.length === 0) {
      return (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground">{emptyMessage}</p>
          </CardContent>
        </Card>
      );
    }

    if (viewMode === 'cards') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tickets.map(ticket => (
            <TicketCard key={ticket.id} ticket={ticket} />
          ))}
        </div>
      );
    }

    return (
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Created By</TableHead>
              <TableHead>Assigned To</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tickets.map(ticket => {
              const assignedUser = users?.find(u => u.id === ticket.assignedTo);
              return (
                <TableRow key={ticket.id} className="hover:bg-muted/50">
                  <TableCell className="font-medium max-w-xs">
                    <div>
                      <div className="line-clamp-1">{ticket.title}</div>
                      <div className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                        {ticket.description}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{getStatusBadge(ticket.status)}</TableCell>
                  <TableCell>{getPriorityBadge(ticket.priority)}</TableCell>
                  <TableCell>{ticket.createdByName}</TableCell>
                  <TableCell>
                    {assignedUser ? assignedUser.name : <span className="text-muted-foreground">Unassigned</span>}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDateTime(ticket.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openTicketDetail(ticket)}
                      className="hover:bg-primary/10"
                      title="View Ticket Details"
                    >
                      <Eye size={16} />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    );
  };

  return (
    <div className="p-6 lg:p-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-foreground tracking-tight">Support Tickets</h1>
          <p className="text-muted-foreground mt-1">Track and manage support requests</p>
        </div>
        
        <div className="flex gap-2">
          <div className="flex border rounded-md">
            <Button
              variant={viewMode === 'table' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('table')}
              className="rounded-r-none"
            >
              <Rows size={18} />
            </Button>
            <Button
              variant={viewMode === 'cards' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('cards')}
              className="rounded-l-none"
            >
              <SquaresFour size={18} />
            </Button>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button size="lg">
                <Plus className="mr-2" size={20} />
                New Ticket
              </Button>
            </DialogTrigger>
          <DialogContent className="sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>Create Support Ticket</DialogTitle>
              <DialogDescription>
                Submit a new support request for payroll or system issues
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="ticket-title">Title *</Label>
                <Input
                  id="ticket-title"
                  value={newTicket.title}
                  onChange={(e) => setNewTicket({ ...newTicket, title: e.target.value })}
                  placeholder="Brief description of the issue"
                />
              </div>

              <div>
                <Label htmlFor="ticket-description">Description *</Label>
                <Textarea
                  id="ticket-description"
                  value={newTicket.description}
                  onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                  placeholder="Detailed explanation of the issue, steps to reproduce, etc."
                  rows={5}
                />
              </div>

              <div>
                <Label htmlFor="ticket-priority">Priority</Label>
                <Select
                  value={newTicket.priority}
                  onValueChange={(value) => setNewTicket({ ...newTicket, priority: value as TicketPriority })}
                >
                  <SelectTrigger id="ticket-priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                <Button onClick={handleCreateTicket}>Create Ticket</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Open Tickets</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{openTickets.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>In Progress</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{inProgressTickets.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Resolved</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{resolvedTickets.length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1 min-w-64">
          <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tickets..."
            className="pl-10"
          />
        </div>

        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="OPEN">Open</SelectItem>
            <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
            <SelectItem value="RESOLVED">Resolved</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterPriority} onValueChange={setFilterPriority}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priority</SelectItem>
            <SelectItem value="LOW">Low</SelectItem>
            <SelectItem value="MEDIUM">Medium</SelectItem>
            <SelectItem value="HIGH">High</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Tabs defaultValue="all" className="space-y-6">
        <TabsList>
          <TabsTrigger value="all">All ({filteredTickets.length})</TabsTrigger>
          <TabsTrigger value="open">Open ({openTickets.length})</TabsTrigger>
          <TabsTrigger value="in-progress">In Progress ({inProgressTickets.length})</TabsTrigger>
          <TabsTrigger value="resolved">Resolved ({resolvedTickets.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          {renderTickets(filteredTickets, 'No tickets found')}
        </TabsContent>

        <TabsContent value="open">
          {renderTickets(openTickets, 'No open tickets')}
        </TabsContent>

        <TabsContent value="in-progress">
          {renderTickets(inProgressTickets, 'No tickets in progress')}
        </TabsContent>

        <TabsContent value="resolved">
          {renderTickets(resolvedTickets, 'No resolved tickets')}
        </TabsContent>
      </Tabs>

      {selectedTicket && (
        <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <DialogTitle>{selectedTicket.title}</DialogTitle>
                  <DialogDescription className="mt-2">
                    Created by {selectedTicket.createdByName} on {formatDateTime(selectedTicket.createdAt)}
                  </DialogDescription>
                </div>
                <div className="flex gap-2">
                  {getStatusBadge(selectedTicket.status)}
                  {getPriorityBadge(selectedTicket.priority)}
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label className="text-sm font-semibold">Description</Label>
                <p className="mt-1 text-sm text-muted-foreground whitespace-pre-wrap">{selectedTicket.description}</p>
              </div>

              {selectedTicket.assignedTo && (
                <div>
                  <Label className="text-sm font-semibold">Assigned To</Label>
                  <p className="mt-1 text-sm">{users?.find(u => u.id === selectedTicket.assignedTo)?.name || 'Unknown'}</p>
                </div>
              )}

              {selectedTicket.status !== 'OPEN' && !selectedTicket.assignedTo && (
                <div>
                  <Label htmlFor="assign-user">Assign Ticket</Label>
                  <Select onValueChange={(userId) => handleAssignTicket(selectedTicket.id, userId)}>
                    <SelectTrigger id="assign-user">
                      <SelectValue placeholder="Select user" />
                    </SelectTrigger>
                    <SelectContent>
                      {users?.filter(u => u.isActive && (u.role === 'ADMIN' || u.role === 'HR')).map(user => (
                        <SelectItem key={user.id} value={user.id}>{user.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {selectedTicket.status !== 'RESOLVED' && (
                <div>
                  <Label htmlFor="ticket-status">Update Status</Label>
                  <Select
                    value={selectedTicket.status}
                    onValueChange={(status) => handleUpdateStatus(selectedTicket.id, status as TicketStatus)}
                  >
                    <SelectTrigger id="ticket-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OPEN">Open</SelectItem>
                      <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                      <SelectItem value="RESOLVED">Resolved</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {selectedTicket.status !== 'RESOLVED' && (
                <div>
                  <Label htmlFor="resolution">Resolution</Label>
                  <Textarea
                    id="resolution"
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    placeholder="Describe how this issue was resolved"
                    rows={4}
                  />
                </div>
              )}

              {selectedTicket.resolution && (
                <div>
                  <Label className="text-sm font-semibold">Resolution</Label>
                  <p className="mt-1 text-sm text-muted-foreground whitespace-pre-wrap">{selectedTicket.resolution}</p>
                  {selectedTicket.resolvedAt && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Resolved on {formatDateTime(selectedTicket.resolvedAt)}
                    </p>
                  )}
                </div>
              )}

              {selectedTicket.status !== 'RESOLVED' && (
                <div className="flex gap-2 justify-end pt-4">
                  <Button variant="outline" onClick={() => setIsDetailOpen(false)}>Close</Button>
                  <Button onClick={handleResolveTicket} disabled={!resolution.trim()}>
                    <CheckCircle className="mr-2" size={16} />
                    Mark as Resolved
                  </Button>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
