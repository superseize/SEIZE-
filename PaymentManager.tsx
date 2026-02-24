import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useBusinessData } from '@/hooks/useBusinessData';
import { format } from 'date-fns';
import { Search, Plus, Receipt, ChevronDown, ChevronUp, FolderOpen, Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

export function PaymentManager() {
  const { customers, invoices, payments, addPayment } = useBusinessData();
  const { toast } = useToast();
  
  const [filter, setFilter] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(new Set());
  const [showReceipt, setShowReceipt] = useState<any>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    customerId: '',
    invoiceId: '',
    amount: 0,
    paymentType: 'partial' as const,
    paymentMethod: 'cash' as const,
    notes: '',
    date: format(new Date(), 'yyyy-MM-dd'),
  });

  // Group payments by month/year
  const groupedPayments = useMemo(() => {
    const groups: Record<string, any[]> = {};
    payments.forEach(payment => {
      const key = `${payment.year}-${payment.month}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(payment);
    });
    return groups;
  }, [payments]);

  const monthKeys = useMemo(() => {
    return Object.keys(groupedPayments).sort().reverse();
  }, [groupedPayments]);

  const getFilteredPayments = (payments: any[]) => {
    if (!filter) return payments;
    const lowerFilter = filter.toLowerCase();
    return payments.filter(p =>
      p.customerName.toLowerCase().includes(lowerFilter) ||
      p.paymentType.toLowerCase().includes(lowerFilter) ||
      p.paymentMethod.toLowerCase().includes(lowerFilter)
    );
  };

  const toggleMonth = (monthKey: string) => {
    const newExpanded = new Set(expandedMonths);
    if (newExpanded.has(monthKey)) {
      newExpanded.delete(monthKey);
    } else {
      newExpanded.add(monthKey);
    }
    setExpandedMonths(newExpanded);
  };

  const selectedCustomer = customers.find(c => c.id === formData.customerId);
  const customerInvoices = invoices.filter(inv => 
    inv.customerName === selectedCustomer?.name && inv.pending > 0
  );

  const handleSubmit = () => {
    if (!formData.customerId || formData.amount <= 0) {
      toast({
        title: 'Error',
        description: 'Please select customer and enter valid amount',
        variant: 'destructive',
      });
      return;
    }

    const customer = customers.find(c => c.id === formData.customerId);
    if (!customer) return;

    addPayment({
      customerId: formData.customerId,
      customerName: customer.name,
      invoiceId: formData.invoiceId || undefined,
      amount: formData.amount,
      paymentType: formData.paymentType,
      paymentMethod: formData.paymentMethod,
      notes: formData.notes,
      date: formData.date,
      month: format(new Date(formData.date), 'MM'),
      year: format(new Date(formData.date), 'yyyy'),
    });

    toast({
      title: 'Success',
      description: 'Payment recorded successfully',
    });

    setFormData({
      customerId: '',
      invoiceId: '',
      amount: 0,
      paymentType: 'partial',
      paymentMethod: 'cash',
      notes: '',
      date: format(new Date(), 'yyyy-MM-dd'),
    });
    setShowAddDialog(false);
  };

  const generateReceipt = (payment: any) => {
    const doc = new jsPDF();
    
    doc.setFontSize(20);
    doc.text('PAYMENT RECEIPT', 105, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.text(`Receipt No: ${payment.id.slice(-8).toUpperCase()}`, 20, 40);
    doc.text(`Date: ${payment.date}`, 20, 50);
    
    doc.text('Received From:', 20, 70);
    doc.text(payment.customerName, 20, 80);
    
    doc.text('Payment Details:', 20, 100);
    doc.text(`Amount: Rs. ${payment.amount.toLocaleString()}`, 20, 110);
    doc.text(`Type: ${payment.paymentType}`, 20, 120);
    doc.text(`Method: ${payment.paymentMethod}`, 20, 130);
    if (payment.notes) {
      doc.text(`Notes: ${payment.notes}`, 20, 140);
    }
    
    doc.text('Authorized Signature:', 20, 170);
    doc.line(20, 175, 80, 175);
    
    return doc;
  };

  const handleExport = (monthKey: string) => {
    const monthPayments = groupedPayments[monthKey] || [];
    const csv = [
      ['Date', 'Customer', 'Amount', 'Type', 'Method', 'Notes'].join(','),
      ...monthPayments.map(p => [
        p.date,
        `"${p.customerName}"`,
        p.amount,
        p.paymentType,
        p.paymentMethod,
        `"${p.notes || ''}"`,
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payments_${monthKey}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const getPaymentTypeBadge = (type: string) => {
    switch (type) {
      case 'full':
        return <Badge className="bg-green-500">Full</Badge>;
      case 'partial':
        return <Badge className="bg-blue-500">Partial</Badge>;
      case 'semi-partial':
        return <Badge className="bg-yellow-500">Semi-Partial</Badge>;
      case 'return':
        return <Badge className="bg-red-500">Return</Badge>;
      default:
        return <Badge>{type}</Badge>;
    }
  };

  const formatMonthYear = (key: string) => {
    const [year, month] = key.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return format(date, 'MMMM yyyy');
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">Payment Management</h1>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="w-4 h-4 mr-2" /> Record Payment
        </Button>
      </div>

      <div className="relative">
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search payments..."
          className="pl-10"
        />
        <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
      </div>

      {monthKeys.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-gray-500">
            <Receipt className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No payments recorded yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {monthKeys.map((monthKey) => {
            const monthPayments = groupedPayments[monthKey];
            const filtered = getFilteredPayments(monthPayments);
            const isExpanded = expandedMonths.has(monthKey);
            const totalAmount = filtered.reduce((sum, p) => sum + p.amount, 0);
            
            if (filter && filtered.length === 0) return null;
            
            return (
              <Card key={monthKey}>
                <CardHeader 
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => toggleMonth(monthKey)}
                >
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <FolderOpen className="w-5 h-5 text-green-500" />
                      {formatMonthYear(monthKey)}
                      <Badge variant="secondary">
                        {filtered.length} payments
                      </Badge>
                      <Badge className="bg-green-500">
                        Rs. {totalAmount.toLocaleString()}
                      </Badge>
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleExport(monthKey);
                        }}
                      >
                        <Download className="w-4 h-4 mr-1" /> Export
                      </Button>
                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5 text-gray-400" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-gray-400" />
                      )}
                    </div>
                  </div>
                </CardHeader>
                
                {isExpanded && (
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b bg-gray-50">
                            <th className="text-left py-2 px-3">Date</th>
                            <th className="text-left py-2 px-3">Customer</th>
                            <th className="text-right py-2 px-3">Amount</th>
                            <th className="text-center py-2 px-3">Type</th>
                            <th className="text-center py-2 px-3">Method</th>
                            <th className="text-left py-2 px-3">Notes</th>
                            <th className="text-center py-2 px-3">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filtered.map((payment) => (
                            <tr key={payment.id} className="border-b hover:bg-gray-50">
                              <td className="py-2 px-3">{payment.date}</td>
                              <td className="py-2 px-3">{payment.customerName}</td>
                              <td className="py-2 px-3 text-right font-semibold text-green-600">
                                Rs. {payment.amount.toLocaleString()}
                              </td>
                              <td className="py-2 px-3 text-center">
                                {getPaymentTypeBadge(payment.paymentType)}
                              </td>
                              <td className="py-2 px-3 text-center capitalize">
                                {payment.paymentMethod}
                              </td>
                              <td className="py-2 px-3 text-sm text-gray-600">
                                {payment.notes || '-'}
                              </td>
                              <td className="py-2 px-3 text-center">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setShowReceipt(payment)}
                                >
                                  <Receipt className="w-4 h-4 mr-1" /> Receipt
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Payment Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Customer *</Label>
              <Select 
                value={formData.customerId} 
                onValueChange={(value) => setFormData({ ...formData, customerId: value, invoiceId: '' })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select customer" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} - {c.phone}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedCustomer && customerInvoices.length > 0 && (
              <div className="space-y-2">
                <Label>Link to Invoice (Optional)</Label>
                <Select 
                  value={formData.invoiceId} 
                  onValueChange={(value) => setFormData({ ...formData, invoiceId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select invoice" />
                  </SelectTrigger>
                  <SelectContent>
                    {customerInvoices.map((inv) => (
                      <SelectItem key={inv.id} value={inv.id}>
                        {inv.invoiceNo} - Pending: Rs. {inv.pending.toLocaleString()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label>Amount *</Label>
              <Input
                type="number"
                value={formData.amount || ''}
                onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                placeholder="Enter amount"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Payment Type</Label>
                <Select 
                  value={formData.paymentType} 
                  onValueChange={(value: any) => setFormData({ ...formData, paymentType: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="partial">Partial</SelectItem>
                    <SelectItem value="semi-partial">Semi-Partial</SelectItem>
                    <SelectItem value="full">Full</SelectItem>
                    <SelectItem value="return">Return</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Payment Method</Label>
                <Select 
                  value={formData.paymentMethod} 
                  onValueChange={(value: any) => setFormData({ ...formData, paymentMethod: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="bank">Bank Transfer</SelectItem>
                    <SelectItem value="cheque">Cheque</SelectItem>
                    <SelectItem value="online">Online</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Notes</Label>
              <Input
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Optional notes"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>Record Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Receipt Dialog */}
      <Dialog open={!!showReceipt} onOpenChange={() => setShowReceipt(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Payment Receipt</DialogTitle>
          </DialogHeader>
          {showReceipt && (
            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Receipt No:</span>
                  <span className="font-mono">{showReceipt.id.slice(-8).toUpperCase()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Date:</span>
                  <span>{showReceipt.date}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Customer:</span>
                  <span className="font-semibold">{showReceipt.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Amount:</span>
                  <span className="font-bold text-green-600 text-lg">
                    Rs. {showReceipt.amount.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Type:</span>
                  <span className="capitalize">{showReceipt.paymentType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Method:</span>
                  <span className="capitalize">{showReceipt.paymentMethod}</span>
                </div>
                {showReceipt.notes && (
                  <div className="pt-2 border-t">
                    <span className="text-gray-600">Notes:</span>
                    <p className="mt-1">{showReceipt.notes}</p>
                  </div>
                )}
              </div>
              <Button 
                className="w-full" 
                onClick={() => {
                  const doc = generateReceipt(showReceipt);
                  doc.save(`Receipt_${showReceipt.id.slice(-8).toUpperCase()}.pdf`);
                }}
              >
                <Download className="w-4 h-4 mr-2" /> Download Receipt
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
