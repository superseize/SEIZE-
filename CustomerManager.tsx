import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useBusinessData } from '@/hooks/useBusinessData';
import { Search, Plus, Edit, Trash2, BookOpen } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function CustomerManager() {
  const { customers, addCustomer, updateCustomer, deleteCustomer, invoices, payments } = useBusinessData();
  const { toast } = useToast();
  
  const [filter, setFilter] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showLedgerDialog, setShowLedgerDialog] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    phone: '',
    ntn: '',
  });

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(filter.toLowerCase()) ||
    c.phone.includes(filter) ||
    c.address.toLowerCase().includes(filter.toLowerCase())
  );

  const handleAdd = () => {
    if (!formData.name.trim() || !formData.phone.trim()) {
      toast({
        title: 'Error',
        description: 'Name and phone are required',
        variant: 'destructive',
      });
      return;
    }

    addCustomer({
      name: formData.name.trim().replace(/\b\w/g, l => l.toUpperCase()),
      address: formData.address.trim(),
      phone: formData.phone.trim(),
      ntn: formData.ntn.trim() || undefined,
    });

    toast({
      title: 'Success',
      description: 'Customer added successfully',
    });

    setFormData({ name: '', address: '', phone: '', ntn: '' });
    setShowAddDialog(false);
  };

  const handleEdit = () => {
    if (!selectedCustomer) return;
    
    if (!formData.name.trim() || !formData.phone.trim()) {
      toast({
        title: 'Error',
        description: 'Name and phone are required',
        variant: 'destructive',
      });
      return;
    }

    updateCustomer(selectedCustomer.id, {
      name: formData.name.trim().replace(/\b\w/g, l => l.toUpperCase()),
      address: formData.address.trim(),
      phone: formData.phone.trim(),
      ntn: formData.ntn.trim() || undefined,
    });

    toast({
      title: 'Success',
      description: 'Customer updated successfully',
    });

    setShowEditDialog(false);
    setSelectedCustomer(null);
  };

  const handleDelete = (id: string) => {
    deleteCustomer(id);
    setDeleteConfirm(null);
    toast({
      title: 'Success',
      description: 'Customer deleted successfully',
    });
  };

  const openEditDialog = (customer: any) => {
    setSelectedCustomer(customer);
    setFormData({
      name: customer.name,
      address: customer.address,
      phone: customer.phone,
      ntn: customer.ntn || '',
    });
    setShowEditDialog(true);
  };

  const openLedgerDialog = (customer: any) => {
    setSelectedCustomer(customer);
    setShowLedgerDialog(true);
  };

  const getCustomerLedger = (customerId: string) => {
    const customerInvoices = invoices.filter(inv => 
      inv.customerName === customers.find(c => c.id === customerId)?.name
    );
    const customerPayments = payments.filter(p => p.customerId === customerId);
    
    const transactions = [
      ...customerInvoices.map(inv => ({
        date: inv.date,
        type: 'invoice' as const,
        description: `Invoice ${inv.invoiceNo}`,
        debit: inv.total,
        credit: 0,
        balance: 0,
      })),
      ...customerPayments.map(pay => ({
        date: pay.date,
        type: 'payment' as const,
        description: `Payment - ${pay.paymentType}`,
        debit: 0,
        credit: pay.amount,
        balance: 0,
      })),
    ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    let runningBalance = 0;
    transactions.forEach(t => {
      runningBalance += t.debit - t.credit;
      t.balance = runningBalance;
    });

    return transactions;
  };

  const getCustomerStats = (customerId: string) => {
    const customer = customers.find(c => c.id === customerId);
    if (!customer) return { totalInvoices: 0, totalAmount: 0, totalPaid: 0, pending: 0 };

    const customerInvoices = invoices.filter(inv => inv.customerName === customer.name);
    const customerPayments = payments.filter(p => p.customerId === customerId);
    
    const totalAmount = customerInvoices.reduce((sum, inv) => sum + inv.total, 0);
    const totalPaid = customerPayments.reduce((sum, p) => sum + p.amount, 0);
    
    return {
      totalInvoices: customerInvoices.length,
      totalAmount,
      totalPaid,
      pending: totalAmount - totalPaid,
    };
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">Customer Management</h1>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="w-4 h-4 mr-2" /> Add Customer
        </Button>
      </div>

      <div className="relative">
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search customers by name, phone, or address..."
          className="pl-10"
        />
        <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Customers ({filteredCustomers.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left py-3 px-4">Sr.</th>
                  <th className="text-left py-3 px-4">Name</th>
                  <th className="text-left py-3 px-4">Address</th>
                  <th className="text-left py-3 px-4">Phone</th>
                  <th className="text-left py-3 px-4">NTN</th>
                  <th className="text-center py-3 px-4">Invoices</th>
                  <th className="text-right py-3 px-4">Total</th>
                  <th className="text-right py-3 px-4">Pending</th>
                  <th className="text-center py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-8 text-gray-500">
                      No customers found
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((customer, index) => {
                    const stats = getCustomerStats(customer.id);
                    return (
                      <tr key={customer.id} className="border-b hover:bg-gray-50">
                        <td className="py-3 px-4">{index + 1}</td>
                        <td className="py-3 px-4 font-medium">{customer.name}</td>
                        <td className="py-3 px-4 text-sm text-gray-600">{customer.address}</td>
                        <td className="py-3 px-4">{customer.phone}</td>
                        <td className="py-3 px-4 text-sm text-gray-500">{customer.ntn || '-'}</td>
                        <td className="py-3 px-4 text-center">{stats.totalInvoices}</td>
                        <td className="py-3 px-4 text-right">
                          Rs. {stats.totalAmount.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right text-red-600">
                          Rs. {stats.pending.toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openLedgerDialog(customer)}
                              title="View Ledger"
                            >
                              <BookOpen className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditDialog(customer)}
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteConfirm(customer.id)}
                              className="text-red-500 hover:text-red-700"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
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

      {/* Add Customer Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Customer</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Name *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Customer name"
              />
            </div>
            <div className="space-y-2">
              <Label>Address</Label>
              <Input
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Customer address"
              />
            </div>
            <div className="space-y-2">
              <Label>Phone *</Label>
              <Input
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="Phone number"
              />
            </div>
            <div className="space-y-2">
              <Label>NTN (Optional)</Label>
              <Input
                value={formData.ntn}
                onChange={(e) => setFormData({ ...formData, ntn: e.target.value })}
                placeholder="NTN number"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleAdd}>Add Customer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Customer Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Customer</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Name *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Customer name"
              />
            </div>
            <div className="space-y-2">
              <Label>Address</Label>
              <Input
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Customer address"
              />
            </div>
            <div className="space-y-2">
              <Label>Phone *</Label>
              <Input
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="Phone number"
              />
            </div>
            <div className="space-y-2">
              <Label>NTN (Optional)</Label>
              <Input
                value={formData.ntn}
                onChange={(e) => setFormData({ ...formData, ntn: e.target.value })}
                placeholder="NTN number"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleEdit}>Update Customer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ledger Dialog */}
      <Dialog open={showLedgerDialog} onOpenChange={setShowLedgerDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Customer Ledger - {selectedCustomer?.name}</DialogTitle>
          </DialogHeader>
          {selectedCustomer && (
            <div className="space-y-4">
              <div className="grid grid-cols-4 gap-4 bg-gray-50 p-4 rounded">
                <div>
                  <p className="text-sm text-gray-500">Total Invoices</p>
                  <p className="font-semibold">{getCustomerStats(selectedCustomer.id).totalInvoices}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Amount</p>
                  <p className="font-semibold">
                    Rs. {getCustomerStats(selectedCustomer.id).totalAmount.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Paid</p>
                  <p className="font-semibold text-green-600">
                    Rs. {getCustomerStats(selectedCustomer.id).totalPaid.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Pending</p>
                  <p className="font-semibold text-red-600">
                    Rs. {getCustomerStats(selectedCustomer.id).pending.toLocaleString()}
                  </p>
                </div>
              </div>

              <table className="w-full border">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="border px-3 py-2 text-left">Date</th>
                    <th className="border px-3 py-2 text-left">Description</th>
                    <th className="border px-3 py-2 text-right">Debit</th>
                    <th className="border px-3 py-2 text-right">Credit</th>
                    <th className="border px-3 py-2 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {getCustomerLedger(selectedCustomer.id).length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-4 text-gray-500">
                        No transactions found
                      </td>
                    </tr>
                  ) : (
                    getCustomerLedger(selectedCustomer.id).map((t, i) => (
                      <tr key={i} className={t.type === 'invoice' ? 'bg-red-50' : 'bg-green-50'}>
                        <td className="border px-3 py-2">{t.date}</td>
                        <td className="border px-3 py-2">{t.description}</td>
                        <td className="border px-3 py-2 text-right text-red-600">
                          {t.debit > 0 ? `Rs. ${t.debit.toLocaleString()}` : '-'}
                        </td>
                        <td className="border px-3 py-2 text-right text-green-600">
                          {t.credit > 0 ? `Rs. ${t.credit.toLocaleString()}` : '-'}
                        </td>
                        <td className="border px-3 py-2 text-right font-semibold">
                          Rs. {t.balance.toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Customer</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this customer? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteConfirm && handleDelete(deleteConfirm)}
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
