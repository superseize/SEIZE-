import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useBusinessData } from '@/hooks/useBusinessData';
import { Search, BookOpen, Download, Printer, FileText } from 'lucide-react';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

export function CustomerLedger() {
  const { customers, invoices, payments } = useBusinessData();
  const [selectedCustomer, setSelectedCustomer] = useState<string>('');
  const [searchFilter, setSearchFilter] = useState('');
  const [showLedgerDialog, setShowLedgerDialog] = useState(false);
  const [selectedLedgerCustomer, setSelectedLedgerCustomer] = useState<any>(null);

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
    c.phone.includes(searchFilter)
  );

  const getCustomerLedger = (customerId: string) => {
    const customer = customers.find(c => c.id === customerId);
    if (!customer) return [];

    const customerInvoices = invoices.filter(inv => inv.customerName === customer.name);
    const customerPayments = payments.filter(p => p.customerId === customerId);
    
    const transactions = [
      ...customerInvoices.map(inv => ({
        date: inv.date,
        type: 'invoice' as const,
        description: `Invoice ${inv.invoiceNo}`,
        reference: inv.invoiceNo,
        debit: inv.total,
        credit: 0,
        balance: 0,
      })),
      ...customerPayments.map(pay => ({
        date: pay.date,
        type: 'payment' as const,
        description: `Payment - ${pay.paymentType}`,
        reference: pay.paymentMethod,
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

  const generateLedgerPDF = (customer: any, transactions: any[]) => {
    const doc = new jsPDF();
    const stats = getCustomerStats(customer.id);
    
    doc.setFontSize(18);
    doc.text('CUSTOMER LEDGER', 105, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.text(`Customer: ${customer.name}`, 20, 40);
    doc.text(`Address: ${customer.address}`, 20, 50);
    doc.text(`Phone: ${customer.phone}`, 20, 60);
    
    doc.text('Summary:', 20, 80);
    doc.text(`Total Invoices: ${stats.totalInvoices}`, 20, 90);
    doc.text(`Total Amount: Rs. ${stats.totalAmount.toLocaleString()}`, 20, 100);
    doc.text(`Total Paid: Rs. ${stats.totalPaid.toLocaleString()}`, 20, 110);
    doc.text(`Pending: Rs. ${stats.pending.toLocaleString()}`, 20, 120);
    
    const tableData = transactions.map(t => [
      t.date,
      t.description,
      t.debit > 0 ? t.debit.toLocaleString() : '-',
      t.credit > 0 ? t.credit.toLocaleString() : '-',
      t.balance.toLocaleString(),
    ]);
    
    (doc as any).autoTable({
      startY: 140,
      head: [['Date', 'Description', 'Debit', 'Credit', 'Balance']],
      body: tableData,
      theme: 'striped',
    });
    
    return doc;
  };

  const handleExportCSV = (customer: any) => {
    const transactions = getCustomerLedger(customer.id);
    const csv = [
      ['Date', 'Description', 'Debit', 'Credit', 'Balance'].join(','),
      ...transactions.map(t => [
        t.date,
        `"${t.description}"`,
        t.debit || '',
        t.credit || '',
        t.balance,
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledger_${customer.name.replace(/\s+/g, '_')}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const openLedger = (customer: any) => {
    setSelectedLedgerCustomer(customer);
    setShowLedgerDialog(true);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">Customer Ledger</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="relative">
          <Input
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search customers..."
            className="pl-10"
          />
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
        </div>
        
        <Select value={selectedCustomer} onValueChange={setSelectedCustomer}>
          <SelectTrigger>
            <SelectValue placeholder="Select customer to view ledger" />
          </SelectTrigger>
          <SelectContent>
            {filteredCustomers.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name} - {c.phone}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedCustomer && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Quick Ledger View</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => {
                  const customer = customers.find(c => c.id === selectedCustomer);
                  if (customer) handleExportCSV(customer);
                }}>
                  <Download className="w-4 h-4 mr-1" /> Export
                </Button>
                <Button size="sm" onClick={() => {
                  const customer = customers.find(c => c.id === selectedCustomer);
                  const transactions = getCustomerLedger(selectedCustomer);
                  if (customer) {
                    const doc = generateLedgerPDF(customer, transactions);
                    doc.save(`Ledger_${customer.name.replace(/\s+/g, '_')}.pdf`);
                  }
                }}>
                  <Printer className="w-4 h-4 mr-1" /> Print
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(() => {
              const customer = customers.find(c => c.id === selectedCustomer);
              if (!customer) return null;
              const stats = getCustomerStats(selectedCustomer);
              const transactions = getCustomerLedger(selectedCustomer);
              
              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-4 gap-4 bg-gray-50 p-4 rounded">
                    <div>
                      <p className="text-sm text-gray-500">Total Invoices</p>
                      <p className="font-semibold">{stats.totalInvoices}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Total Amount</p>
                      <p className="font-semibold">Rs. {stats.totalAmount.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Total Paid</p>
                      <p className="font-semibold text-green-600">Rs. {stats.totalPaid.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Pending</p>
                      <p className="font-semibold text-red-600">Rs. {stats.pending.toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b bg-gray-100">
                          <th className="text-left py-2 px-3">Date</th>
                          <th className="text-left py-2 px-3">Description</th>
                          <th className="text-right py-2 px-3">Debit</th>
                          <th className="text-right py-2 px-3">Credit</th>
                          <th className="text-right py-2 px-3">Balance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {transactions.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="text-center py-4 text-gray-500">
                              No transactions found
                            </td>
                          </tr>
                        ) : (
                          transactions.map((t, i) => (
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
                </div>
              );
            })()}
          </CardContent>
        </Card>
      )}

      {/* All Customers Ledger Summary */}
      <Card>
        <CardHeader>
          <CardTitle>All Customers Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left py-3 px-4">Customer</th>
                  <th className="text-left py-3 px-4">Phone</th>
                  <th className="text-center py-3 px-4">Invoices</th>
                  <th className="text-right py-3 px-4">Total</th>
                  <th className="text-right py-3 px-4">Paid</th>
                  <th className="text-right py-3 px-4">Pending</th>
                  <th className="text-center py-3 px-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-8 text-gray-500">
                      <BookOpen className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                      <p>No customers found</p>
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((customer) => {
                    const stats = getCustomerStats(customer.id);
                    return (
                      <tr key={customer.id} className="border-b hover:bg-gray-50">
                        <td className="py-3 px-4 font-medium">{customer.name}</td>
                        <td className="py-3 px-4">{customer.phone}</td>
                        <td className="py-3 px-4 text-center">{stats.totalInvoices}</td>
                        <td className="py-3 px-4 text-right">
                          Rs. {stats.totalAmount.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right text-green-600">
                          Rs. {stats.totalPaid.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right text-red-600">
                          Rs. {stats.pending.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openLedger(customer)}
                          >
                            <FileText className="w-4 h-4 mr-1" /> View
                          </Button>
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

      {/* Full Ledger Dialog */}
      <Dialog open={showLedgerDialog} onOpenChange={setShowLedgerDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Customer Ledger - {selectedLedgerCustomer?.name}</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => {
                  if (selectedLedgerCustomer) handleExportCSV(selectedLedgerCustomer);
                }}>
                  <Download className="w-4 h-4 mr-1" /> Export
                </Button>
                <Button size="sm" onClick={() => {
                  if (selectedLedgerCustomer) {
                    const transactions = getCustomerLedger(selectedLedgerCustomer.id);
                    const doc = generateLedgerPDF(selectedLedgerCustomer, transactions);
                    doc.save(`Ledger_${selectedLedgerCustomer.name.replace(/\s+/g, '_')}.pdf`);
                  }
                }}>
                  <Printer className="w-4 h-4 mr-1" /> Print
                </Button>
              </div>
            </DialogTitle>
          </DialogHeader>
          {selectedLedgerCustomer && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded">
                <div>
                  <p className="text-sm text-gray-500">Name</p>
                  <p className="font-semibold">{selectedLedgerCustomer.name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Phone</p>
                  <p className="font-semibold">{selectedLedgerCustomer.phone}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-sm text-gray-500">Address</p>
                  <p className="font-semibold">{selectedLedgerCustomer.address}</p>
                </div>
              </div>

              {(() => {
                const stats = getCustomerStats(selectedLedgerCustomer.id);
                return (
                  <div className="grid grid-cols-4 gap-4 bg-blue-50 p-4 rounded">
                    <div>
                      <p className="text-sm text-gray-500">Total Invoices</p>
                      <p className="font-semibold">{stats.totalInvoices}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Total Amount</p>
                      <p className="font-semibold">Rs. {stats.totalAmount.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Total Paid</p>
                      <p className="font-semibold text-green-600">Rs. {stats.totalPaid.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Pending</p>
                      <p className="font-semibold text-red-600">Rs. {stats.pending.toLocaleString()}</p>
                    </div>
                  </div>
                );
              })()}

              <div className="overflow-x-auto">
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
                    {getCustomerLedger(selectedLedgerCustomer.id).length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-4 text-gray-500">
                          No transactions found
                        </td>
                      </tr>
                    ) : (
                      getCustomerLedger(selectedLedgerCustomer.id).map((t, i) => (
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
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
