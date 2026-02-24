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
  Receipt, Trash2, ArrowLeft, Download 
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const expenseCategories = [
  'Rent',
  'Utilities',
  'Salaries',
  'Transportation',
  'Office Supplies',
  'Marketing',
  'Maintenance',
  'Other',
];

export function ExpenseManager() {
  const { expenses, addExpense, deleteExpense } = useBusinessData();
  const { toast } = useToast();
  
  const [filter, setFilter] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(new Set());
  const [viewingMonth, setViewingMonth] = useState<string | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    category: '',
    description: '',
    amount: 0,
    date: format(new Date(), 'yyyy-MM-dd'),
  });

  // Group expenses by month/year
  const groupedExpenses = useMemo(() => {
    const groups: Record<string, any[]> = {};
    expenses.forEach(expense => {
      const key = `${expense.year}-${expense.month}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(expense);
    });
    return groups;
  }, [expenses]);

  const monthKeys = useMemo(() => {
    return Object.keys(groupedExpenses).sort().reverse();
  }, [groupedExpenses]);

  const handleSubmit = () => {
    if (!formData.category || formData.amount <= 0) {
      toast({
        title: 'Error',
        description: 'Please select category and enter valid amount',
        variant: 'destructive',
      });
      return;
    }

    addExpense({
      category: formData.category,
      description: formData.description,
      amount: formData.amount,
      date: formData.date,
      month: format(new Date(formData.date), 'MM'),
      year: format(new Date(formData.date), 'yyyy'),
    });

    toast({
      title: 'Success',
      description: 'Expense recorded successfully',
    });

    setFormData({
      category: '',
      description: '',
      amount: 0,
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

  const handleDelete = (id: string) => {
    deleteExpense(id);
    setDeleteConfirm(null);
    toast({
      title: 'Success',
      description: 'Expense deleted successfully',
    });
  };

  const handleExport = (monthKey: string) => {
    const monthExpenses = groupedExpenses[monthKey] || [];
    const csv = [
      ['Date', 'Category', 'Description', 'Amount'].join(','),
      ...monthExpenses.map(e => [
        e.date,
        e.category,
        `"${e.description}"`,
        e.amount,
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expenses_${monthKey}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const formatMonthYear = (key: string) => {
    const [year, month] = key.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return format(date, 'MMMM yyyy');
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'Rent': 'bg-blue-500',
      'Utilities': 'bg-yellow-500',
      'Salaries': 'bg-green-500',
      'Transportation': 'bg-purple-500',
      'Office Supplies': 'bg-pink-500',
      'Marketing': 'bg-orange-500',
      'Maintenance': 'bg-gray-500',
      'Other': 'bg-slate-500',
    };
    return colors[category] || 'bg-gray-500';
  };

  // Month detail view
  if (viewingMonth) {
    const monthExpenses = groupedExpenses[viewingMonth] || [];
    const filtered = filter 
      ? monthExpenses.filter(e => 
          e.category.toLowerCase().includes(filter.toLowerCase()) ||
          e.description.toLowerCase().includes(filter.toLowerCase())
        )
      : monthExpenses;
    const total = filtered.reduce((sum, e) => sum + e.amount, 0);

    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => setViewingMonth(null)}>
              <ArrowLeft className="w-4 h-4 mr-2" /> Back
            </Button>
            <h1 className="text-3xl font-bold text-gray-800">
              {formatMonthYear(viewingMonth)} Expenses
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <Badge className="bg-red-500 text-lg py-1 px-3">
              Total: Rs. {total.toLocaleString()}
            </Badge>
            <Button variant="outline" onClick={() => handleExport(viewingMonth)}>
              <Download className="w-4 h-4 mr-2" /> Export
            </Button>
          </div>
        </div>

        <div className="relative">
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search expenses..."
            className="pl-10"
          />
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
        </div>

        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="text-left py-3 px-4">Date</th>
                    <th className="text-left py-3 px-4">Category</th>
                    <th className="text-left py-3 px-4">Description</th>
                    <th className="text-right py-3 px-4">Amount</th>
                    <th className="text-center py-3 px-4">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-8 text-gray-500">
                        No expenses found
                      </td>
                    </tr>
                  ) : (
                    filtered.map((expense) => (
                      <tr key={expense.id} className="border-b hover:bg-gray-50">
                        <td className="py-3 px-4">{expense.date}</td>
                        <td className="py-3 px-4">
                          <Badge className={getCategoryColor(expense.category)}>
                            {expense.category}
                          </Badge>
                        </td>
                        <td className="py-3 px-4">{expense.description || '-'}</td>
                        <td className="py-3 px-4 text-right font-semibold text-red-600">
                          Rs. {expense.amount.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteConfirm(expense.id)}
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
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">Expense Management</h1>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="w-4 h-4 mr-2" /> Add Expense
        </Button>
      </div>

      {monthKeys.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-gray-500">
            <Receipt className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No expenses recorded yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {monthKeys.map((monthKey) => {
            const monthExpenses = groupedExpenses[monthKey];
            const isExpanded = expandedMonths.has(monthKey);
            const totalAmount = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
            
            return (
              <Card key={monthKey}>
                <CardHeader 
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => toggleMonth(monthKey)}
                >
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <FolderOpen className="w-5 h-5 text-red-500" />
                      {formatMonthYear(monthKey)}
                      <Badge variant="secondary">
                        {monthExpenses.length} entries
                      </Badge>
                      <Badge className="bg-red-500">
                        Rs. {totalAmount.toLocaleString()}
                      </Badge>
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setViewingMonth(monthKey);
                        }}
                      >
                        View Details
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
                            <th className="text-left py-2 px-3">Category</th>
                            <th className="text-left py-2 px-3">Description</th>
                            <th className="text-right py-2 px-3">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {monthExpenses.slice(0, 5).map((expense) => (
                            <tr key={expense.id} className="border-b hover:bg-gray-50">
                              <td className="py-2 px-3">{expense.date}</td>
                              <td className="py-2 px-3">
                                <Badge className={getCategoryColor(expense.category)}>
                                  {expense.category}
                                </Badge>
                              </td>
                              <td className="py-2 px-3">{expense.description || '-'}</td>
                              <td className="py-2 px-3 text-right font-semibold text-red-600">
                                Rs. {expense.amount.toLocaleString()}
                              </td>
                            </tr>
                          ))}
                          {monthExpenses.length > 5 && (
                            <tr>
                              <td colSpan={4} className="text-center py-2 text-gray-500">
                                +{monthExpenses.length - 5} more entries
                              </td>
                            </tr>
                          )}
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

      {/* Add Expense Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Expense</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Category *</Label>
              <Select 
                value={formData.category} 
                onValueChange={(value) => setFormData({ ...formData, category: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {expenseCategories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Optional description"
              />
            </div>

            <div className="space-y-2">
              <Label>Amount *</Label>
              <Input
                type="number"
                value={formData.amount || ''}
                onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                placeholder="Enter amount"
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
            <Button onClick={handleSubmit}>Add Expense</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Expense</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this expense? This action cannot be undone.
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
