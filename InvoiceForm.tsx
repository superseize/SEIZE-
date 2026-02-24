import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useBusinessData } from '@/hooks/useBusinessData';
import { format } from 'date-fns';
import { Plus, Trash2, Printer, FileText, AlertCircle, Search } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { InvoiceItem } from '@/types';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

interface InvoiceFormProps {
  onInvoiceCreated?: () => void;
}

export function InvoiceForm({ onInvoiceCreated }: InvoiceFormProps) {
  const { 
    customers, salesmen, products, addInvoice, updateProduct 
  } = useBusinessData();
  const { toast } = useToast();
  
  // Form state
  const [customerName, setCustomerName] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerNTN, setCustomerNTN] = useState('');
  const [selectedSalesman, setSelectedSalesman] = useState('');
  const [region, setRegion] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [tax, setTax] = useState(0);
  const [discount, setDiscount] = useState(0);
  
  // UI state
  const [showStockDialog, setShowStockDialog] = useState(false);
  const [stockProduct, setStockProduct] = useState<any>(null);
  const [stockQuantity, setStockQuantity] = useState(0);
  const [customerFilter, setCustomerFilter] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [showProductDropdown, setShowProductDropdown] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const customerInputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Auto-save draft
  useEffect(() => {
    const draft = {
      customerName, customerAddress, customerPhone, customerNTN,
      selectedSalesman, region, date, items, tax, discount
    };
    localStorage.setItem('invoice_draft', JSON.stringify(draft));
  }, [customerName, customerAddress, customerPhone, customerNTN, selectedSalesman, region, date, items, tax, discount]);

  // Load draft on mount
  useEffect(() => {
    const saved = localStorage.getItem('invoice_draft');
    if (saved) {
      try {
        const draft = JSON.parse(saved);
        setCustomerName(draft.customerName || '');
        setCustomerAddress(draft.customerAddress || '');
        setCustomerPhone(draft.customerPhone || '');
        setCustomerNTN(draft.customerNTN || '');
        setSelectedSalesman(draft.selectedSalesman || '');
        setRegion(draft.region || '');
        setDate(draft.date || format(new Date(), 'yyyy-MM-dd'));
        setItems(draft.items || []);
        setTax(draft.tax || 0);
        setDiscount(draft.discount || 0);
      } catch (e) {
        console.error('Error loading draft:', e);
      }
    }
  }, []);

  const selectedSalesmanData = salesmen.find(s => s.id === selectedSalesman);

  // Filter customers
  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(customerFilter.toLowerCase()) ||
    c.phone.includes(customerFilter)
  );

  // Filter products
  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(productFilter.toLowerCase())
  );

  // Handle customer selection
  const handleCustomerSelect = (customer: any) => {
    setCustomerName(customer.name);
    setCustomerAddress(customer.address);
    setCustomerPhone(customer.phone);
    setCustomerNTN(customer.ntn || '');
    setShowCustomerDropdown(false);
    setCustomerFilter('');
  };

  // Add new item row
  const addItem = () => {
    const newItem: InvoiceItem = {
      srNo: items.length + 1,
      productId: '',
      productName: '',
      size: '',
      rate: 0,
      packing: '',
      cartoons: 0,
      retailPrice: 0,
      value: 0,
    };
    setItems([...items, newItem]);
  };

  // Handle product selection
  const handleProductSelect = (index: number, product: any) => {
    const newItems = [...items];
    newItems[index] = {
      ...newItems[index],
      productId: product.id,
      productName: product.name,
      size: product.size,
      rate: product.purchasePrice,
      packing: product.packing,
      retailPrice: product.salePrice,
      value: product.salePrice * newItems[index].cartoons,
    };
    setItems(newItems);
    setShowProductDropdown(null);
    setProductFilter('');
  };

  // Handle quantity change with stock check
  const handleQuantityChange = (index: number, qty: number) => {
    const product = products.find(p => p.id === items[index].productId);
    if (!product) return;

    if (qty > product.stock) {
      setStockProduct(product);
      setStockQuantity(qty);
      setShowStockDialog(true);
      return;
    }

    const newItems = [...items];
    newItems[index] = {
      ...newItems[index],
      cartoons: qty,
      value: qty * items[index].retailPrice,
    };
    setItems(newItems);
  };

  // Add stock and continue
  const handleAddStock = () => {
    if (stockProduct && stockQuantity > 0) {
      updateProduct(stockProduct.id, { 
        stock: stockProduct.stock + stockQuantity 
      });
      toast({
        title: 'Stock Updated',
        description: `${stockProduct.name} stock increased by ${stockQuantity}`,
      });
      
      // Update the item quantity
      const index = items.findIndex(i => i.productId === stockProduct.id);
      if (index >= 0) {
        const newItems = [...items];
        newItems[index] = {
          ...newItems[index],
          cartoons: stockQuantity,
          value: stockQuantity * items[index].retailPrice,
        };
        setItems(newItems);
      }
    }
    setShowStockDialog(false);
    setStockProduct(null);
    setStockQuantity(0);
  };

  // Remove item
  const removeItem = (index: number) => {
    const newItems = items.filter((_, i) => i !== index);
    // Re-number items
    newItems.forEach((item, i) => item.srNo = i + 1);
    setItems(newItems);
  };

  // Check for duplicate products
  const hasDuplicateProducts = () => {
    const productIds = items.map(i => i.productId).filter(id => id);
    return new Set(productIds).size !== productIds.length;
  };

  // Calculate totals
  const subtotal = items.reduce((sum, item) => sum + item.value, 0);
  const total = subtotal + tax - discount;
  const pending = total;

  // Validate form
  const validate = () => {
    const newErrors: Record<string, string> = {};
    
    if (!customerName.trim()) newErrors.customerName = 'Customer name is required';
    if (!selectedSalesman) newErrors.salesman = 'Salesman is required';
    if (!region.trim()) newErrors.region = 'Region is required';
    if (items.length === 0) newErrors.items = 'At least one item is required';
    if (hasDuplicateProducts()) newErrors.duplicate = 'Duplicate products are not allowed';
    
    items.forEach((item, index) => {
      if (!item.productId) newErrors[`item_${index}_product`] = 'Product is required';
      if (item.cartoons <= 0) newErrors[`item_${index}_qty`] = 'Quantity must be greater than 0';
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Focus first error
  const focusFirstError = () => {
    const firstErrorKey = Object.keys(errors)[0];
    if (firstErrorKey === 'customerName' && customerInputRef.current) {
      customerInputRef.current.focus();
    } else if (firstErrorKey?.startsWith('item_')) {
      const match = firstErrorKey.match(/item_(\d+)/);
      if (match) {
        const index = parseInt(match[1]);
        itemRefs.current[index]?.focus();
      }
    }
  };

  // Generate PDF
  const generatePDF = (invoiceData: any) => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text('INVOICE', 105, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.text(`Invoice No: ${invoiceData.invoiceNo}`, 20, 40);
    doc.text(`Date: ${invoiceData.date}`, 20, 50);
    
    // Customer info
    doc.text('Bill To:', 20, 70);
    doc.text(invoiceData.customerName, 20, 80);
    doc.text(invoiceData.customerAddress, 20, 90);
    doc.text(`Phone: ${invoiceData.customerPhone}`, 20, 100);
    if (invoiceData.customerNTN) {
      doc.text(`NTN: ${invoiceData.customerNTN}`, 20, 110);
    }
    
    // Salesman info
    doc.text('Salesman:', 120, 70);
    doc.text(invoiceData.salesmanName, 120, 80);
    doc.text(`Region: ${invoiceData.region}`, 120, 90);
    
    // Items table
    const tableData = invoiceData.items.map((item: any) => [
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
    
    // Totals
    doc.text(`Subtotal: Rs. ${invoiceData.subtotal.toLocaleString()}`, 140, finalY);
    if (invoiceData.tax > 0) {
      doc.text(`Tax: Rs. ${invoiceData.tax.toLocaleString()}`, 140, finalY + 10);
    }
    if (invoiceData.discount > 0) {
      doc.text(`Discount: Rs. ${invoiceData.discount.toLocaleString()}`, 140, finalY + 20);
    }
    doc.setFontSize(14);
    doc.text(`Total: Rs. ${invoiceData.total.toLocaleString()}`, 140, finalY + 35);
    
    return doc;
  };

  // Handle submit
  const handleSubmit = async (action: 'save' | 'print' | 'pdf') => {
    if (!validate()) {
      focusFirstError();
      toast({
        title: 'Validation Error',
        description: 'Please fix the errors before proceeding',
        variant: 'destructive',
      });
      return;
    }

    const invoiceData = {
      customerName,
      customerAddress,
      customerPhone,
      customerNTN: customerNTN || undefined,
      salesmanId: selectedSalesman,
      salesmanName: selectedSalesmanData?.name || '',
      salesmanPhone: selectedSalesmanData?.phone || '',
      region,
      date,
      items,
      subtotal,
      tax: tax > 0 ? tax : 0,
      discount: discount > 0 ? discount : 0,
      total,
      pending,
      status: 'pending' as const,
      month: format(new Date(date), 'MM'),
      year: format(new Date(date), 'yyyy'),
    };

    const newInvoice = addInvoice(invoiceData);

    // Clear draft
    localStorage.removeItem('invoice_draft');

    if (action === 'print') {
      const doc = generatePDF({ ...invoiceData, invoiceNo: newInvoice.invoiceNo });
      doc.autoPrint();
      window.open(doc.output('bloburl'), '_blank');
    } else if (action === 'pdf') {
      const doc = generatePDF({ ...invoiceData, invoiceNo: newInvoice.invoiceNo });
      doc.save(`Invoice_${newInvoice.invoiceNo}.pdf`);
    }

    toast({
      title: 'Success',
      description: `Invoice ${newInvoice.invoiceNo} created successfully`,
    });

    // Reset form
    setCustomerName('');
    setCustomerAddress('');
    setCustomerPhone('');
    setCustomerNTN('');
    setSelectedSalesman('');
    setRegion('');
    setDate(format(new Date(), 'yyyy-MM-dd'));
    setItems([]);
    setTax(0);
    setDiscount(0);
    setErrors({});

    onInvoiceCreated?.();
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">New Invoice</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Invoice Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Customer Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2 relative">
              <Label htmlFor="customerName">Customer Name *</Label>
              <div className="relative">
                <Input
                  ref={customerInputRef}
                  id="customerName"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setCustomerFilter(e.target.value);
                    setShowCustomerDropdown(true);
                  }}
                  onFocus={() => setShowCustomerDropdown(true)}
                  placeholder="Search or enter customer name"
                  className={errors.customerName ? 'border-red-500' : ''}
                />
                <Search className="absolute right-3 top-2.5 w-4 h-4 text-gray-400" />
              </div>
              {showCustomerDropdown && filteredCustomers.length > 0 && (
                <div className="absolute z-10 w-full bg-white border rounded-md shadow-lg max-h-48 overflow-auto">
                  {filteredCustomers.map((customer) => (
                    <div
                      key={customer.id}
                      className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                      onClick={() => handleCustomerSelect(customer)}
                    >
                      <div className="font-medium">{customer.name}</div>
                      <div className="text-sm text-gray-500">{customer.phone}</div>
                    </div>
                  ))}
                </div>
              )}
              {errors.customerName && (
                <p className="text-red-500 text-sm flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" /> {errors.customerName}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="customerAddress">Address</Label>
              <Input
                id="customerAddress"
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                placeholder="Customer address"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="customerPhone">Phone Number</Label>
              <Input
                id="customerPhone"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone number"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="customerNTN">NTN Number</Label>
              <Input
                id="customerNTN"
                value={customerNTN}
                onChange={(e) => setCustomerNTN(e.target.value)}
                placeholder="NTN (optional)"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="salesman">Salesman *</Label>
              <Select value={selectedSalesman} onValueChange={setSelectedSalesman}>
                <SelectTrigger className={errors.salesman ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select salesman" />
                </SelectTrigger>
                <SelectContent>
                  {salesmen.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} - {s.region}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedSalesmanData && (
                <p className="text-sm text-gray-500">
                  Phone: {selectedSalesmanData.phone}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="region">Region *</Label>
              <Input
                id="region"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="Enter region"
                className={errors.region ? 'border-red-500' : ''}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          {/* Items Table */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Invoice Items</h3>
              <Button type="button" onClick={addItem} size="sm">
                <Plus className="w-4 h-4 mr-1" /> Add Item
              </Button>
            </div>

            {errors.items && (
              <p className="text-red-500 text-sm flex items-center gap-1">
                <AlertCircle className="w-4 h-4" /> {errors.items}
              </p>
            )}
            {errors.duplicate && (
              <p className="text-red-500 text-sm flex items-center gap-1">
                <AlertCircle className="w-4 h-4" /> {errors.duplicate}
              </p>
            )}

            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border px-3 py-2 text-left">Sr.</th>
                    <th className="border px-3 py-2 text-left">Product</th>
                    <th className="border px-3 py-2 text-left">Size</th>
                    <th className="border px-3 py-2 text-left">Packing</th>
                    <th className="border px-3 py-2 text-center">Cartoons</th>
                    <th className="border px-3 py-2 text-right">Rate</th>
                    <th className="border px-3 py-2 text-right">Value</th>
                    <th className="border px-3 py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => (
                    <tr key={index}>
                      <td className="border px-3 py-2">{item.srNo}</td>
                      <td className="border px-3 py-2 relative">
                        <Input
                          ref={(el) => { itemRefs.current[index] = el; }}
                          value={item.productName}
                          onChange={(e) => {
                            const newItems = [...items];
                            newItems[index].productName = e.target.value;
                            setItems(newItems);
                            setProductFilter(e.target.value);
                            setShowProductDropdown(index);
                          }}
                          onFocus={() => setShowProductDropdown(index)}
                          placeholder="Search product"
                          className={errors[`item_${index}_product`] ? 'border-red-500' : ''}
                        />
                        {showProductDropdown === index && filteredProducts.length > 0 && (
                          <div className="absolute z-10 w-64 bg-white border rounded-md shadow-lg max-h-48 overflow-auto mt-1">
                            {filteredProducts.map((product) => (
                              <div
                                key={product.id}
                                className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                                onClick={() => handleProductSelect(index, product)}
                              >
                                <div className="font-medium">{product.name}</div>
                                <div className="text-sm text-gray-500">
                                  Stock: {product.stock} | Price: Rs. {product.salePrice}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="border px-3 py-2">{item.size}</td>
                      <td className="border px-3 py-2">{item.packing}</td>
                      <td className="border px-3 py-2">
                        <Input
                          type="number"
                          min="0"
                          value={item.cartoons || ''}
                          onChange={(e) => handleQuantityChange(index, parseInt(e.target.value) || 0)}
                          className={`w-20 text-center ${errors[`item_${index}_qty`] ? 'border-red-500' : ''}`}
                        />
                      </td>
                      <td className="border px-3 py-2 text-right">
                        Rs. {item.retailPrice.toLocaleString()}
                      </td>
                      <td className="border px-3 py-2 text-right font-semibold">
                        Rs. {item.value.toLocaleString()}
                      </td>
                      <td className="border px-3 py-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeItem(index)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-full max-w-md space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Subtotal:</span>
                <span className="font-medium">Rs. {subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Tax:</span>
                <Input
                  type="number"
                  value={tax || ''}
                  onChange={(e) => setTax(parseFloat(e.target.value) || 0)}
                  className="w-32 text-right"
                  placeholder="0"
                />
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Discount:</span>
                <Input
                  type="number"
                  value={discount || ''}
                  onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                  className="w-32 text-right"
                  placeholder="0"
                />
              </div>
              <div className="flex justify-between text-xl font-bold border-t pt-3">
                <span>Total:</span>
                <span>Rs. {total.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleSubmit('save')}
            >
              <FileText className="w-4 h-4 mr-2" />
              Save Invoice
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleSubmit('pdf')}
            >
              <FileText className="w-4 h-4 mr-2" />
              Save as PDF
            </Button>
            <Button
              type="button"
              onClick={() => handleSubmit('print')}
            >
              <Printer className="w-4 h-4 mr-2" />
              Print Invoice
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Stock Dialog */}
      <Dialog open={showStockDialog} onOpenChange={setShowStockDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Insufficient Stock</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p>
              Product <strong>{stockProduct?.name}</strong> has only{' '}
              <strong>{stockProduct?.stock}</strong> units in stock.
            </p>
            <div className="space-y-2">
              <Label>Add Stock Quantity</Label>
              <Input
                type="number"
                value={stockQuantity}
                onChange={(e) => setStockQuantity(parseInt(e.target.value) || 0)}
                placeholder="Enter quantity to add"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowStockDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddStock}>
              Add Stock & Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
