import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useBusinessData } from '@/hooks/useBusinessData';
import { format } from 'date-fns';
import { 
  Plus, Users, DollarSign, Trash2, Edit, FolderOpen
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function WorkersManager() {
  const { workers, attendance, advances, addWorker, deleteWorker, addAttendance, addAdvance } = useBusinessData();
  const { toast } = useToast();
  
  const [activeTab, setActiveTab] = useState('workers');
  const [showAddWorker, setShowAddWorker] = useState(false);
  const [showAddAttendance, setShowAddAttendance] = useState(false);
  const [showAddAdvance, setShowAddAdvance] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  
  // Form states
  const [workerForm, setWorkerForm] = useState({
    name: '',
    type: 'worker' as 'worker' | 'salesman',
    phone: '',
    salary: 0,
  });

  const [attendanceForm, setAttendanceForm] = useState({
    workerId: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    status: 'present' as const,
  });

  const [advanceForm, setAdvanceForm] = useState({
    workerId: '',
    amount: 0,
    date: format(new Date(), 'yyyy-MM-dd'),
  });

  // Group advances by month
  const groupedAdvances = useMemo(() => {
    const groups: Record<string, any[]> = {};
    advances.forEach(adv => {
      const key = `${adv.year}-${adv.month}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(adv);
    });
    return groups;
  }, [advances]);

  const handleAddWorker = () => {
    if (!workerForm.name.trim() || !workerForm.phone.trim()) {
      toast({ title: 'Error', description: 'Name and phone are required', variant: 'destructive' });
      return;
    }

    addWorker({
      name: workerForm.name.trim(),
      type: workerForm.type,
      phone: workerForm.phone.trim(),
      salary: workerForm.salary,
    });

    toast({ title: 'Success', description: 'Worker added successfully' });
    setWorkerForm({ name: '', type: 'worker', phone: '', salary: 0 });
    setShowAddWorker(false);
  };

  const handleAddAttendance = () => {
    if (!attendanceForm.workerId) {
      toast({ title: 'Error', description: 'Please select worker', variant: 'destructive' });
      return;
    }

    const worker = workers.find(w => w.id === attendanceForm.workerId);
    if (!worker) return;

    addAttendance({
      workerId: attendanceForm.workerId,
      workerName: worker.name,
      date: attendanceForm.date,
      status: attendanceForm.status,
      month: format(new Date(attendanceForm.date), 'MM'),
      year: format(new Date(attendanceForm.date), 'yyyy'),
    });

    toast({ title: 'Success', description: 'Attendance recorded' });
    setAttendanceForm({ workerId: '', date: format(new Date(), 'yyyy-MM-dd'), status: 'present' });
    setShowAddAttendance(false);
  };

  const handleAddAdvance = () => {
    if (!advanceForm.workerId || advanceForm.amount <= 0) {
      toast({ title: 'Error', description: 'Please select worker and enter amount', variant: 'destructive' });
      return;
    }

    const worker = workers.find(w => w.id === advanceForm.workerId);
    if (!worker) return;

    addAdvance({
      workerId: advanceForm.workerId,
      workerName: worker.name,
      amount: advanceForm.amount,
      date: advanceForm.date,
      month: format(new Date(advanceForm.date), 'MM'),
      year: format(new Date(advanceForm.date), 'yyyy'),
    });

    toast({ title: 'Success', description: 'Advance recorded' });
    setAdvanceForm({ workerId: '', amount: 0, date: format(new Date(), 'yyyy-MM-dd') });
    setShowAddAdvance(false);
  };

  const getWorkerStats = (workerId: string, month: string, year: string) => {
    const workerAttendance = attendance.filter(a => 
      a.workerId === workerId && a.month === month && a.year === year
    );
    const workerAdvances = advances.filter(a => 
      a.workerId === workerId && a.month === month && a.year === year
    );
    
    const present = workerAttendance.filter(a => a.status === 'present').length;
    const absent = workerAttendance.filter(a => a.status === 'absent').length;
    const leave = workerAttendance.filter(a => a.status === 'leave').length;
    const totalAdvance = workerAdvances.reduce((sum, a) => sum + a.amount, 0);
    
    return { present, absent, leave, totalAdvance };
  };

  const formatMonthYear = (key: string) => {
    const [year, month] = key.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return format(date, 'MMMM yyyy');
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">Workers Management</h1>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="workers">Workers</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="advances">Advances</TabsTrigger>
        </TabsList>

        {/* Workers Tab */}
        <TabsContent value="workers" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setShowAddWorker(true)}>
              <Plus className="w-4 h-4 mr-2" /> Add Worker
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>All Workers ({workers.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="text-left py-3 px-4">Name</th>
                      <th className="text-left py-3 px-4">Type</th>
                      <th className="text-left py-3 px-4">Phone</th>
                      <th className="text-right py-3 px-4">Salary</th>
                      <th className="text-center py-3 px-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-8 text-gray-500">
                          <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                          <p>No workers added yet</p>
                        </td>
                      </tr>
                    ) : (
                      workers.map((worker) => (
                        <tr key={worker.id} className="border-b hover:bg-gray-50">
                          <td className="py-3 px-4 font-medium">{worker.name}</td>
                          <td className="py-3 px-4">
                            <Badge className={worker.type === 'salesman' ? 'bg-blue-500' : 'bg-green-500'}>
                              {worker.type}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">{worker.phone}</td>
                          <td className="py-3 px-4 text-right">
                            Rs. {worker.salary.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setWorkerForm({
                                  name: worker.name,
                                  type: worker.type,
                                  phone: worker.phone,
                                  salary: worker.salary,
                                });
                              }}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteConfirm(worker.id)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Attendance Tab */}
        <TabsContent value="attendance" className="space-y-4">
          <div className="flex justify-between items-center">
            <Input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-48"
            />
            <Button onClick={() => setShowAddAttendance(true)}>
              <Plus className="w-4 h-4 mr-2" /> Mark Attendance
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Attendance - {format(new Date(selectedMonth), 'MMMM yyyy')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="text-left py-3 px-4">Worker</th>
                      <th className="text-center py-3 px-4">Present</th>
                      <th className="text-center py-3 px-4">Absent</th>
                      <th className="text-center py-3 px-4">Leave</th>
                      <th className="text-right py-3 px-4">Advance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-8 text-gray-500">
                          No workers added yet
                        </td>
                      </tr>
                    ) : (
                      workers.map((worker) => {
                        const [year, month] = selectedMonth.split('-');
                        const stats = getWorkerStats(worker.id, month, year);
                        return (
                          <tr key={worker.id} className="border-b hover:bg-gray-50">
                            <td className="py-3 px-4 font-medium">{worker.name}</td>
                            <td className="py-3 px-4 text-center">
                              <Badge className="bg-green-500">{stats.present}</Badge>
                            </td>
                            <td className="py-3 px-4 text-center">
                              <Badge className="bg-red-500">{stats.absent}</Badge>
                            </td>
                            <td className="py-3 px-4 text-center">
                              <Badge className="bg-yellow-500">{stats.leave}</Badge>
                            </td>
                            <td className="py-3 px-4 text-right text-red-600">
                              Rs. {stats.totalAdvance.toLocaleString()}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Advances Tab */}
        <TabsContent value="advances" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setShowAddAdvance(true)}>
              <Plus className="w-4 h-4 mr-2" /> Give Advance
            </Button>
          </div>

          {Object.keys(groupedAdvances).length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-gray-500">
                <DollarSign className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>No advances recorded yet</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {Object.keys(groupedAdvances).sort().reverse().map((monthKey) => {
                const monthAdvances = groupedAdvances[monthKey];
                const total = monthAdvances.reduce((sum, a) => sum + a.amount, 0);
                
                return (
                  <Card key={monthKey}>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <FolderOpen className="w-5 h-5 text-orange-500" />
                        {formatMonthYear(monthKey)}
                        <Badge className="bg-orange-500">
                          Total: Rs. {total.toLocaleString()}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b bg-gray-50">
                              <th className="text-left py-2 px-3">Date</th>
                              <th className="text-left py-2 px-3">Worker</th>
                              <th className="text-right py-2 px-3">Amount</th>
                            </tr>
                          </thead>
                          <tbody>
                            {monthAdvances.map((advance) => (
                              <tr key={advance.id} className="border-b hover:bg-gray-50">
                                <td className="py-2 px-3">{advance.date}</td>
                                <td className="py-2 px-3">{advance.workerName}</td>
                                <td className="py-2 px-3 text-right font-semibold text-orange-600">
                                  Rs. {advance.amount.toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Add Worker Dialog */}
      <Dialog open={showAddWorker} onOpenChange={setShowAddWorker}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Worker</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Name *</Label>
              <Input
                value={workerForm.name}
                onChange={(e) => setWorkerForm({ ...workerForm, name: e.target.value })}
                placeholder="Worker name"
              />
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select 
                value={workerForm.type} 
                onValueChange={(v: any) => setWorkerForm({ ...workerForm, type: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="worker">Worker</SelectItem>
                  <SelectItem value="salesman">Salesman</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Phone *</Label>
              <Input
                value={workerForm.phone}
                onChange={(e) => setWorkerForm({ ...workerForm, phone: e.target.value })}
                placeholder="Phone number"
              />
            </div>
            <div className="space-y-2">
              <Label>Monthly Salary</Label>
              <Input
                type="number"
                value={workerForm.salary || ''}
                onChange={(e) => setWorkerForm({ ...workerForm, salary: parseFloat(e.target.value) || 0 })}
                placeholder="0"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddWorker(false)}>Cancel</Button>
            <Button onClick={handleAddWorker}>Add Worker</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Attendance Dialog */}
      <Dialog open={showAddAttendance} onOpenChange={setShowAddAttendance}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark Attendance</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Worker *</Label>
              <Select 
                value={attendanceForm.workerId} 
                onValueChange={(v) => setAttendanceForm({ ...attendanceForm, workerId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select worker" />
                </SelectTrigger>
                <SelectContent>
                  {workers.map((w) => (
                    <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={attendanceForm.date}
                onChange={(e) => setAttendanceForm({ ...attendanceForm, date: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select 
                value={attendanceForm.status} 
                onValueChange={(v: any) => setAttendanceForm({ ...attendanceForm, status: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="present">Present</SelectItem>
                  <SelectItem value="absent">Absent</SelectItem>
                  <SelectItem value="leave">Leave</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddAttendance(false)}>Cancel</Button>
            <Button onClick={handleAddAttendance}>Mark Attendance</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Advance Dialog */}
      <Dialog open={showAddAdvance} onOpenChange={setShowAddAdvance}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Give Advance</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Worker *</Label>
              <Select 
                value={advanceForm.workerId} 
                onValueChange={(v) => setAdvanceForm({ ...advanceForm, workerId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select worker" />
                </SelectTrigger>
                <SelectContent>
                  {workers.map((w) => (
                    <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Amount *</Label>
              <Input
                type="number"
                value={advanceForm.amount || ''}
                onChange={(e) => setAdvanceForm({ ...advanceForm, amount: parseFloat(e.target.value) || 0 })}
                placeholder="Enter amount"
              />
            </div>
            <div className="space-y-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={advanceForm.date}
                onChange={(e) => setAdvanceForm({ ...advanceForm, date: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddAdvance(false)}>Cancel</Button>
            <Button onClick={handleAddAdvance}>Give Advance</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Worker</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this worker? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteConfirm && deleteWorker(deleteConfirm)}
              className="bg-red-500 hover:bg-red-600"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
