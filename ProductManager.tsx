import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useBusinessData } from '@/hooks/useBusinessData';
import { Search, Plus, Edit, Trash2, Package, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function ProductManager() {
  const { products, addProduct, updateProduct, deleteProduct } = useBusinessData();
  const { toast } = useToast();
  
  const [filter, setFilter] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    size: '',
    rate: 0,
    purchasePrice: 0,
    salePrice: 0,
    packing: '',
    minStock: 0,
    stock: 0,
  });

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(filter.toLowerCase()) ||
    p.size.toLowerCase().includes(filter.toLowerCase())
  );

  const getStockStatus = (product: any) => {
    if (product.stock <= 0) return { label: 'Out of Stock', color: 'bg-red-500' };
    if (product.stock <= product.minStock) return { label: 'Low Stock', color: 'bg-yellow-500' };
    return { label: 'In Stock', color: 'bg-green-500' };
  };

  const handleAdd = () => {
    if (!formData.name.trim() || !formData.size.trim()) {
      toast({
        title: 'Error',
        description: 'Product name and size are required',
        variant: 'destructive',
      });
      return;
    }

    addProduct({
      name: formData.name.trim(),
      size: formData.size.trim(),
      rate: formData.rate,
      purchasePrice: formData.purchasePrice,
      salePrice: formData.salePrice,
      packing: formData.packing.trim(),
      minStock: formData.minStock,
      stock: formData.stock,
    });

    toast({
      title: 'Success',
      description: 'Product added successfully',
    });

    setFormData({
      name: '', size: '', rate: 0, purchasePrice: 0, salePrice: 0,
      packing: '', minStock: 0, stock: 0,
    });
    setShowAddDialog(false);
  };

  const handleEdit = () => {
    if (!selectedProduct) return;
    
    if (!formData.name.trim() || !formData.size.trim()) {
      toast({
        title: 'Error',
        description: 'Product name and size are required',
        variant: 'destructive',
      });
      return;
    }

    updateProduct(selectedProduct.id, {
      name: formData.name.trim(),
      size: formData.size.trim(),
      rate: formData.rate,
      purchasePrice: formData.purchasePrice,
      salePrice: formData.salePrice,
      packing: formData.packing.trim(),
      minStock: formData.minStock,
      stock: formData.stock,
    });

    toast({
      title: 'Success',
      description: 'Product updated successfully',
    });

    setShowEditDialog(false);
    setSelectedProduct(null);
  };

  const handleDelete = (id: string) => {
    deleteProduct(id);
    setDeleteConfirm(null);
    toast({
      title: 'Success',
      description: 'Product deleted successfully',
    });
  };

  const openEditDialog = (product: any) => {
    setSelectedProduct(product);
    setFormData({
      name: product.name,
      size: product.size,
      rate: product.rate,
      purchasePrice: product.purchasePrice,
      salePrice: product.salePrice,
      packing: product.packing,
      minStock: product.minStock,
      stock: product.stock,
    });
    setShowEditDialog(true);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">Product Management</h1>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="w-4 h-4 mr-2" /> Add Product
        </Button>
      </div>

      <div className="relative">
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search products by name or size..."
          className="pl-10"
        />
        <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
      </div>

      {/* Low Stock Alert */}
      {products.some(p => p.stock <= p.minStock) && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="p-4 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-600" />
            <p className="text-yellow-800">
              <strong>Warning:</strong> {products.filter(p => p.stock <= p.minStock).length} products are low in stock or out of stock.
            </p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Products ({filteredProducts.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left py-3 px-4">Sr.</th>
                  <th className="text-left py-3 px-4">Product Name</th>
                  <th className="text-left py-3 px-4">Size</th>
                  <th className="text-left py-3 px-4">Packing</th>
                  <th className="text-right py-3 px-4">Purchase Price</th>
                  <th className="text-right py-3 px-4">Sale Price</th>
                  <th className="text-center py-3 px-4">Stock</th>
                  <th className="text-center py-3 px-4">Min Stock</th>
                  <th className="text-center py-3 px-4">Status</th>
                  <th className="text-center py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center py-8 text-gray-500">
                      <Package className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                      <p>No products found</p>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product, index) => {
                    const status = getStockStatus(product);
                    return (
                      <tr key={product.id} className="border-b hover:bg-gray-50">
                        <td className="py-3 px-4">{index + 1}</td>
                        <td className="py-3 px-4 font-medium">{product.name}</td>
                        <td className="py-3 px-4">{product.size}</td>
                        <td className="py-3 px-4">{product.packing}</td>
                        <td className="py-3 px-4 text-right">
                          Rs. {product.purchasePrice.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          Rs. {product.salePrice.toLocaleString()}
                        </td>
                        <td className={`py-3 px-4 text-center font-semibold ${
                          product.stock <= product.minStock ? 'text-red-600' : 'text-green-600'
                        }`}>
                          {product.stock}
                        </td>
                        <td className="py-3 px-4 text-center">{product.minStock}</td>
                        <td className="py-3 px-4 text-center">
                          <Badge className={status.color}>{status.label}</Badge>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditDialog(product)}
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteConfirm(product.id)}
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

      {/* Add Product Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add New Product</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2">
              <Label>Product Name *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Product name"
              />
            </div>
            <div className="space-y-2">
              <Label>Size *</Label>
              <Input
                value={formData.size}
                onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                placeholder="Size"
              />
            </div>
            <div className="space-y-2">
              <Label>Packing</Label>
              <Input
                value={formData.packing}
                onChange={(e) => setFormData({ ...formData, packing: e.target.value })}
                placeholder="Packing details"
              />
            </div>
            <div className="space-y-2">
              <Label>Purchase Price</Label>
              <Input
                type="number"
                value={formData.purchasePrice || ''}
                onChange={(e) => setFormData({ ...formData, purchasePrice: parseFloat(e.target.value) || 0 })}
                placeholder="0"
              />
            </div>
            <div className="space-y-2">
              <Label>Sale Price</Label>
              <Input
                type="number"
                value={formData.salePrice || ''}
                onChange={(e) => setFormData({ ...formData, salePrice: parseFloat(e.target.value) || 0 })}
                placeholder="0"
              />
            </div>
            <div className="space-y-2">
              <Label>Initial Stock</Label>
              <Input
                type="number"
                value={formData.stock || ''}
                onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })}
                placeholder="0"
              />
            </div>
            <div className="space-y-2">
              <Label>Minimum Stock</Label>
              <Input
                type="number"
                value={formData.minStock || ''}
                onChange={(e) => setFormData({ ...formData, minStock: parseInt(e.target.value) || 0 })}
                placeholder="0"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleAdd}>Add Product</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Product Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2">
              <Label>Product Name *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Product name"
              />
            </div>
            <div className="space-y-2">
              <Label>Size *</Label>
              <Input
                value={formData.size}
                onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                placeholder="Size"
              />
            </div>
            <div className="space-y-2">
              <Label>Packing</Label>
              <Input
                value={formData.packing}
                onChange={(e) => setFormData({ ...formData, packing: e.target.value })}
                placeholder="Packing details"
              />
            </div>
            <div className="space-y-2">
              <Label>Purchase Price</Label>
              <Input
                type="number"
                value={formData.purchasePrice || ''}
                onChange={(e) => setFormData({ ...formData, purchasePrice: parseFloat(e.target.value) || 0 })}
                placeholder="0"
              />
            </div>
            <div className="space-y-2">
              <Label>Sale Price</Label>
              <Input
                type="number"
                value={formData.salePrice || ''}
                onChange={(e) => setFormData({ ...formData, salePrice: parseFloat(e.target.value) || 0 })}
                placeholder="0"
              />
            </div>
            <div className="space-y-2">
              <Label>Current Stock</Label>
              <Input
                type="number"
                value={formData.stock || ''}
                onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })}
                placeholder="0"
              />
            </div>
            <div className="space-y-2">
              <Label>Minimum Stock</Label>
              <Input
                type="number"
                value={formData.minStock || ''}
                onChange={(e) => setFormData({ ...formData, minStock: parseInt(e.target.value) || 0 })}
                placeholder="0"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleEdit}>Update Product</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Product</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this product? This action cannot be undone.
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
