import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useBusinessData } from '@/hooks/useBusinessData';
import { format } from 'date-fns';
import { 
  Plus, Search, ChevronDown, ChevronUp, FolderOpen, 
  Package, Download, Trash2, TrendingUp 
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function StockManager() {
  const { products, stockEntries, addStockEntry, deleteStockEntry } = useBusinessData();
  const { toast } = useToast();
  
  const [filter, setFilter] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(new Set());
  
  // Form state
  const [formData, setFormData] = useState({
    productId: '',
    purchaseStock: 0,
    date: format(new Date(), 'yyyy-MM-dd'),
  });

  // Group entries by month/year
  const groupedEntries = useMemo(() => {
    const groups: Record<string, any[]> = {};
    stockEntries.forEach(entry => {
      const key = `${entry.year}-${entry.month}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(entry);
    });
    return groups;
  }, [stockEntries]);

  const monthKeys = useMemo(() => {
    return Object.keys(groupedEntries).sort().reverse();
  }, [groupedEntries]);

  const selectedProduct = products.find(p => p.id === formData.productId);

  const handleSubmit = () => {
    if (!formData.productId || formData.purchaseStock <= 0) {
      toast({
        title: 'Error',
        description: 'Please select product and enter valid quantity',
        variant: 'destructive',
      });
      return;
    }

    const product = products.find(p => p.id === formData.productId);
    if (!product) return;

    const newStock = product.stock + formData.purchaseStock;

    addStockEntry({
      productId: formData.productId,
      productName: product.name,
      purchaseStock: formData.purchaseStock,
      saleStock: 0,
      availableStock: newStock,
      date: formData.date,
      month: format(new Date(formData.date), 'MM'),
      year: format(new Date(formData.date), 'yyyy'),
    });

    toast({
      title: 'Success',
      description: `Stock updated for ${product.name}`,
    });

    setFormData({
      productId: '',
      purchaseStock: 0,
      date: format(new Date(), 'yyyy-MM-dd'),
    });
    setShowAddDialog(false);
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

  const handleExport = (monthKey: string) => {
    const entries = groupedEntries[monthKey] || [];
    const csv = [
      ['Date', 'Product', 'Purchase', 'Sale', 'Available'].join(','),
      ...entries.map(e => [
        e.date,
        `"${e.productName}"`,
        e.purchaseStock,
        e.saleStock,
        e.availableStock,
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stock_${monthKey}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const formatMonthYear = (key: string) => {
    const [year, month] = key.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return format(date, 'MMMM yyyy');
  };

  const getStockStatus = (product: any) => {
    if (product.stock <= 0) return { label: 'Out of Stock', color: 'bg-red-500' };
    if (product.stock <= product.minStock) return { label: 'Low Stock', color: 'bg-yellow-500' };
    return { label: 'In Stock', color: 'bg-green-500' };
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">Stock Management</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowSummary(true)}>
            <TrendingUp className="w-4 h-4 mr-2" /> Stock Summary
          </Button>
          <Button onClick={() => setShowAddDialog(true)}>
            <Plus className="w-4 h-4 mr-2" /> Add Stock
          </Button>
        </div>
      </div>

      {monthKeys.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-gray-500">
            <Package className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No stock entries yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {monthKeys.map((monthKey) => {
            const entries = groupedEntries[monthKey];
            const isExpanded = expandedMonths.has(monthKey);
            const totalPurchase = entries.reduce((sum, e) => sum + e.purchaseStock, 0);
            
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
                        {entries.length} entries
                      </Badge>
                      <Badge className="bg-green-500">
                        +{totalPurchase} units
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
                            <th className="text-left py-2 px-3">Product</th>
                            <th className="text-center py-2 px-3">Purchase Stock</th>
                            <th className="text-center py-2 px-3">Available Stock</th>
                            <th className="text-center py-2 px-3">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {entries.map((entry) => (
                            <tr key={entry.id} className="border-b hover:bg-gray-50">
                              <td className="py-2 px-3">{entry.date}</td>
                              <td className="py-2 px-3 font-medium">{entry.productName}</td>
                              <td className="py-2 px-3 text-center text-green-600 font-semibold">
                                +{entry.purchaseStock}
                              </td>
                              <td className="py-2 px-3 text-center font-semibold">
                                {entry.availableStock}
                              </td>
                              <td className="py-2 px-3 text-center">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setDeleteConfirm(entry.id)}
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
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Stock Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Stock</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Product *</Label>
              <Select 
                value={formData.productId} 
                onValueChange={(value) => setFormData({ ...formData, productId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select product" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} - {p.size} (Current: {p.stock})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedProduct && (
              <div className="bg-gray-50 p-3 rounded">
                <p className="text-sm text-gray-600">
                  Current Stock: <strong>{selectedProduct.stock}</strong>
                </p>
                <p className="text-sm text-gray-600">
                  Min Stock: <strong>{selectedProduct.minStock}</strong>
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label>Purchase Quantity *</Label>
              <Input
                type="number"
                min="1"
                value={formData.purchaseStock || ''}
                onChange={(e) => setFormData({ ...formData, purchaseStock: parseInt(e.target.value) || 0 })}
                placeholder="Enter quantity"
              />
            </div>

            <div className="space-y-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>Add Stock</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Stock Summary Dialog */}
      <Dialog open={showSummary} onOpenChange={setShowSummary}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Stock Summary</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="relative">
              <Input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Search products..."
                className="pl-10"
              />
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="text-left py-2 px-3">Product</th>
                    <th className="text-left py-2 px-3">Size</th>
                    <th className="text-center py-2 px-3">Current Stock</th>
                    <th className="text-center py-2 px-3">Min Stock</th>
                    <th className="text-center py-2 px-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {products
                    .filter(p => 
                      p.name.toLowerCase().includes(filter.toLowerCase()) ||
                      p.size.toLowerCase().includes(filter.toLowerCase())
                    )
                    .map((product) => {
                      const status = getStockStatus(product);
                      return (
                        <tr key={product.id} className="border-b hover:bg-gray-50">
                          <td className="py-2 px-3 font-medium">{product.name}</td>
                          <td className="py-2 px-3">{product.size}</td>
                          <td className={`py-2 px-3 text-center font-semibold ${
                            product.stock <= product.minStock ? 'text-red-600' : 'text-green-600'
                          }`}>
                            {product.stock}
                          </td>
                          <td className="py-2 px-3 text-center">{product.minStock}</td>
                          <td className="py-2 px-3 text-center">
                            <Badge className={status.color}>{status.label}</Badge>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Stock Entry</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this stock entry? This will not revert the stock quantity.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteConfirm && deleteStockEntry(deleteConfirm)}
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
