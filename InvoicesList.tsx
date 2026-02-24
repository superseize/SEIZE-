import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useBusinessData } from '@/hooks/useBusinessData';
import { format } from 'date-fns';
import { 
  Search, Eye, Edit, Printer, Trash2, MessageCircle, 
  ChevronDown, ChevronUp, FolderOpen 
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

interface InvoicesListProps {
  onEditInvoice?: (invoice: any) => void;
}

export function InvoicesList({ onEditInvoice }: InvoicesListProps) {
  const { invoices, deleteInvoice } = useBusinessData();
  const { toast } = useToast();
  
  const [filter, setFilter] = useState('');
  const [viewInvoice, setViewInvoice] = useState<any>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(new Set());

  // Group invoices by month/year
  const groupedInvoices = useMemo(() => {
    const groups: Record<string, any[]> = {};
    invoices.forEach(invoice => {
      const key = `${invoice.year}-${invoice.month}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(invoice);
    });
    return groups;
  }, [invoices]);

  // Get sorted month keys
  const monthKeys = useMemo(() => {
    return Object.keys(groupedInvoices).sort().reverse();
  }, [groupedInvoices]);

  // Filter invoices within groups
  const getFilteredInvoices = (invoices: any[]) => {
    if (!filter) return invoices;
    const lowerFilter = filter.toLowerCase();
    return invoices.filter(inv =>
      inv.invoiceNo.toLowerCase().includes(lowerFilter) ||
      inv.customerName.toLowerCase().includes(lowerFilter) ||
      inv.customerAddress.toLowerCase().includes(lowerFilter) ||
      inv.salesmanName.toLowerCase().includes(lowerFilter) ||
      inv.region.toLowerCase().includes(lowerFilter)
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <Badge className="bg-green-500">Paid</Badge>;
      case 'partial':
        return <Badge className="bg-yellow-500">Partial</Badge>;
      default:
        return <Badge className="bg-red-500">Pending</Badge>;
    }
  };

  const generatePDF = (invoice: any) => {
    const doc = new jsPDF();
    
    doc.setFontSize(20);
    doc.text('INVOICE', 105, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.text(`Invoice No: ${invoice.invoiceNo}`, 20, 40);
    doc.text(`Date: ${invoice.date}`, 20, 50);
    
    doc.text('Bill To:', 20, 70);
    doc.text(invoice.customerName, 20, 80);
    doc.text(invoice.customerAddress, 20, 90);
    doc.text(`Phone: ${invoice.customerPhone}`, 20, 100);
    if (invoice.customerNTN) {
      doc.text(`NTN: ${invoice.customerNTN}`, 20, 110);
    }
    
    doc.text('Salesman:', 120, 70);
    doc.text(invoice.salesmanName, 120, 80);
    doc.text(`Region: ${invoice.region}`, 120, 90);
    
    const tableData = invoice.items.map((item: any) => [
      item.srNo,
      item.productName,
      item.size,
      item.packing,
      item.cartoons,
      item.retailPrice.toLocaleString(),
      item.value.toLocaleString(),
    ]);
    
    (doc as any).autoTable({
      startY: 130,
      head: [['Sr.', 'Product', 'Size', 'Packing', 'Qty', 'Price', 'Value']],
      body: tableData,
      theme: 'striped',
    });
    
    const finalY = (doc as any).lastAutoTable.finalY + 10;
    
    doc.text(`Subtotal: Rs. ${invoice.subtotal.toLocaleString()}`, 140, finalY);
    if (invoice.tax > 0) {
      doc.text(`Tax: Rs. ${invoice.tax.toLocaleString()}`, 140, finalY + 10);
    }
    if (invoice.discount > 0) {
      doc.text(`Discount: Rs. ${invoice.discount.toLocaleString()}`, 140, finalY + 20);
    }
    doc.setFontSize(14);
    doc.text(`Total: Rs. ${invoice.total.toLocaleString()}`, 140, finalY + 35);
    doc.text(`Pending: Rs. ${invoice.pending.toLocaleString()}`, 140, finalY + 45);
    
    return doc;
  };

  const handlePrint = (invoice: any) => {
    const doc = generatePDF(invoice);
    doc.autoPrint();
    window.open(doc.output('bloburl'), '_blank');
  };

  const handleDownloadPDF = (invoice: any) => {
    const doc = generatePDF(invoice);
    doc.save(`Invoice_${invoice.invoiceNo}.pdf`);
  };

  const handleWhatsAppShare = (invoice: any) => {
    const message = `Invoice ${invoice.invoiceNo}\n` +
      `Customer: ${invoice.customerName}\n` +
      `Amount: Rs. ${invoice.total.toLocaleString()}\n` +
      `Pending: Rs. ${invoice.pending.toLocaleString()}\n` +
      `Date: ${invoice.date}`;
    
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleDelete = (id: string) => {
    deleteInvoice(id);
    setDeleteConfirm(null);
    toast({
      title: 'Deleted',
      description: 'Invoice deleted successfully',
    });
  };

  const formatMonthYear = (key: string) => {
    const [year, month] = key.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return format(date, 'MMMM yyyy');
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">All Invoices</h1>
        <div className="relative w-72">
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search invoices..."
            className="pl-10"
          />
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
        </div>
      </div>

      {monthKeys.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-gray-500">
            <FolderOpen className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No invoices found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {monthKeys.map((monthKey) => {
            const monthInvoices = groupedInvoices[monthKey];
            const filtered = getFilteredInvoices(monthInvoices);
            const isExpanded = expandedMonths.has(monthKey);
            
            if (filter && filtered.length === 0) return null;
            
            return (
              <Card key={monthKey}>
                <CardHeader 
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => toggleMonth(monthKey)}
                >
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <FolderOpen className="w-5 h-5 text-blue-500" />
                      {formatMonthYear(monthKey)}
                      <Badge variant="secondary">
                        {filtered.length} invoices
                      </Badge>
                    </CardTitle>
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                </CardHeader>
                
                {isExpanded && (
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b bg-gray-50">
                            <th className="text-left py-2 px-3">Invoice #</th>
                            <th className="text-left py-2 px-3">Date</th>
                            <th className="text-left py-2 px-3">Customer</th>
                            <th className="text-left py-2 px-3">Address</th>
                            <th className="text-right py-2 px-3">Amount</th>
                            <th className="text-left py-2 px-3">Salesman</th>
                            <th className="text-left py-2 px-3">Region</th>
                            <th className="text-center py-2 px-3">Status</th>
                            <th className="text-center py-2 px-3">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filtered.map((invoice) => (
                            <tr key={invoice.id} className="border-b hover:bg-gray-50">
                              <td className="py-2 px-3 font-medium">{invoice.invoiceNo}</td>
                              <td className="py-2 px-3">{invoice.date}</td>
                              <td className="py-2 px-3">{invoice.customerName}</td>
                              <td className="py-2 px-3 text-sm text-gray-600">{invoice.customerAddress}</td>
                              <td className="py-2 px-3 text-right font-semibold">
                                Rs. {invoice.total.toLocaleString()}
                              </td>
                              <td className="py-2 px-3">{invoice.salesmanName}</td>
                              <td className="py-2 px-3">{invoice.region}</td>
                              <td className="py-2 px-3 text-center">
                                {getStatusBadge(invoice.status)}
                              </td>
                              <td className="py-2 px-3">
                                <div className="flex justify-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setViewInvoice(invoice)}
                                    title="View"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => onEditInvoice?.(invoice)}
                                    title="Edit"
                                  >
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handlePrint(invoice)}
                                    title="Print"
                                  >
                                    <Printer className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleWhatsAppShare(invoice)}
                                    title="Share on WhatsApp"
                                  >
                                    <MessageCircle className="w-4 h-4 text-green-500" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setDeleteConfirm(invoice.id)}
                                    className="text-red-500 hover:text-red-700"
                                    title="Delete"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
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

      {/* View Invoice Dialog */}
      <Dialog open={!!viewInvoice} onOpenChange={() => setViewInvoice(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Invoice Details</DialogTitle>
          </DialogHeader>
          {viewInvoice && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Invoice Number</p>
                  <p className="font-semibold">{viewInvoice.invoiceNo}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Date</p>
                  <p className="font-semibold">{viewInvoice.date}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Customer</p>
                  <p className="font-semibold">{viewInvoice.customerName}</p>
                  <p className="text-sm text-gray-600">{viewInvoice.customerAddress}</p>
                  <p className="text-sm text-gray-600">{viewInvoice.customerPhone}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Salesman</p>
                  <p className="font-semibold">{viewInvoice.salesmanName}</p>
                  <p className="text-sm text-gray-600">{viewInvoice.salesmanPhone}</p>
                  <p className="text-sm text-gray-600">Region: {viewInvoice.region}</p>
                </div>
              </div>

              <table className="w-full border">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="border px-3 py-2 text-left">Sr.</th>
                    <th className="border px-3 py-2 text-left">Product</th>
                    <th className="border px-3 py-2 text-left">Size</th>
                    <th className="border px-3 py-2 text-center">Qty</th>
                    <th className="border px-3 py-2 text-right">Price</th>
                    <th className="border px-3 py-2 text-right">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {viewInvoice.items.map((item: any) => (
                    <tr key={item.srNo}>
                      <td className="border px-3 py-2">{item.srNo}</td>
                      <td className="border px-3 py-2">{item.productName}</td>
                      <td className="border px-3 py-2">{item.size}</td>
                      <td className="border px-3 py-2 text-center">{item.cartoons}</td>
                      <td className="border px-3 py-2 text-right">
                        Rs. {item.retailPrice.toLocaleString()}
                      </td>
                      <td className="border px-3 py-2 text-right">
                        Rs. {item.value.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-end">
                <div className="w-64 space-y-2">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>Rs. {viewInvoice.subtotal.toLocaleString()}</span>
                  </div>
                  {viewInvoice.tax > 0 && (
                    <div className="flex justify-between">
                      <span>Tax:</span>
                      <span>Rs. {viewInvoice.tax.toLocaleString()}</span>
                    </div>
                  )}
                  {viewInvoice.discount > 0 && (
                    <div className="flex justify-between">
                      <span>Discount:</span>
                      <span>Rs. {viewInvoice.discount.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-lg border-t pt-2">
                    <span>Total:</span>
                    <span>Rs. {viewInvoice.total.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-red-600">
                    <span>Pending:</span>
                    <span>Rs. {viewInvoice.pending.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => handleDownloadPDF(viewInvoice)}>
                  Download PDF
                </Button>
                <Button onClick={() => handlePrint(viewInvoice)}>
                  Print
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Invoice</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this invoice? This action cannot be undone.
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
