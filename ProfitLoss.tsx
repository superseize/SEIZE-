import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useBusinessData } from '@/hooks/useBusinessData';
import { format } from 'date-fns';
import { 
  TrendingUp, ChevronDown, 
  ChevronUp, FolderOpen, Download, Package 
} from 'lucide-react';

export function ProfitLoss() {
  const { invoices, expenses, products } = useBusinessData();
  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(new Set());

  // Group data by month/year
  const monthlyData = useMemo(() => {
    const data: Record<string, {
      sales: number;
      cost: number;
      expenses: number;
      profit: number;
      invoices: any[];
      productSales: Record<string, { name: string; qty: number; revenue: number; cost: number }>;
    }> = {};

    // Process invoices
    invoices.forEach(inv => {
      const key = `${inv.year}-${inv.month}`;
      if (!data[key]) {
        data[key] = { 
          sales: 0, cost: 0, expenses: 0, profit: 0, 
          invoices: [], 
          productSales: {} 
        };
      }
      
      data[key].sales += inv.total;
      data[key].invoices.push(inv);
      
      // Calculate cost and product-wise sales
      inv.items.forEach(item => {
        const product = products.find(p => p.id === item.productId);
        const itemCost = item.cartoons * (product?.purchasePrice || item.rate);
        data[key].cost += itemCost;
        
        if (!data[key].productSales[item.productId]) {
          data[key].productSales[item.productId] = {
            name: item.productName,
            qty: 0,
            revenue: 0,
            cost: 0,
          };
        }
        data[key].productSales[item.productId].qty += item.cartoons;
        data[key].productSales[item.productId].revenue += item.value;
        data[key].productSales[item.productId].cost += itemCost;
      });
    });

    // Process expenses
    expenses.forEach(exp => {
      const key = `${exp.year}-${exp.month}`;
      if (!data[key]) {
        data[key] = { 
          sales: 0, cost: 0, expenses: 0, profit: 0, 
          invoices: [], 
          productSales: {} 
        };
      }
      data[key].expenses += exp.amount;
    });

    // Calculate profit
    Object.keys(data).forEach(key => {
      data[key].profit = data[key].sales - data[key].cost - data[key].expenses;
    });

    return data;
  }, [invoices, expenses, products]);

  const monthKeys = useMemo(() => {
    return Object.keys(monthlyData).sort().reverse();
  }, [monthlyData]);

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
    const data = monthlyData[monthKey];
    if (!data) return;

    const csv = [
      ['Product', 'Quantity Sold', 'Revenue', 'Cost', 'Profit'].join(','),
      ...Object.values(data.productSales).map((p: any) => [
        `"${p.name}"`,
        p.qty,
        p.revenue,
        p.cost,
        p.revenue - p.cost,
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `profit_loss_${monthKey}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const formatMonthYear = (key: string) => {
    const [year, month] = key.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return format(date, 'MMMM yyyy');
  };

  const totalProfit = monthKeys.reduce((sum, key) => sum + monthlyData[key].profit, 0);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">Profit & Loss</h1>
        <Badge className={`text-lg py-1 px-3 ${totalProfit >= 0 ? 'bg-green-500' : 'bg-red-500'}`}>
          Total Profit: Rs. {totalProfit.toLocaleString()}
        </Badge>
      </div>

      {monthKeys.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-gray-500">
            <TrendingUp className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No data available yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {monthKeys.map((monthKey) => {
            const data = monthlyData[monthKey];
            const isExpanded = expandedMonths.has(monthKey);
            const isProfit = data.profit >= 0;
            
            return (
              <Card key={monthKey}>
                <CardHeader 
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => toggleMonth(monthKey)}
                >
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <FolderOpen className={`w-5 h-5 ${isProfit ? 'text-green-500' : 'text-red-500'}`} />
                      {formatMonthYear(monthKey)}
                    </CardTitle>
                    <div className="flex items-center gap-4">
                      <div className="flex gap-2">
                        <Badge className="bg-blue-500">
                          Sales: Rs. {data.sales.toLocaleString()}
                        </Badge>
                        <Badge className="bg-orange-500">
                          Cost: Rs. {data.cost.toLocaleString()}
                        </Badge>
                        <Badge className="bg-red-500">
                          Expenses: Rs. {data.expenses.toLocaleString()}
                        </Badge>
                        <Badge className={isProfit ? 'bg-green-500' : 'bg-red-500'}>
                          Profit: Rs. {data.profit.toLocaleString()}
                        </Badge>
                      </div>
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
                    <div className="space-y-6">
                      {/* Summary Cards */}
                      <div className="grid grid-cols-4 gap-4">
                        <Card className="bg-blue-50">
                          <CardContent className="p-4">
                            <p className="text-sm text-gray-600">Total Sales</p>
                            <p className="text-xl font-bold text-blue-600">
                              Rs. {data.sales.toLocaleString()}
                            </p>
                          </CardContent>
                        </Card>
                        <Card className="bg-orange-50">
                          <CardContent className="p-4">
                            <p className="text-sm text-gray-600">Cost of Goods</p>
                            <p className="text-xl font-bold text-orange-600">
                              Rs. {data.cost.toLocaleString()}
                            </p>
                          </CardContent>
                        </Card>
                        <Card className="bg-red-50">
                          <CardContent className="p-4">
                            <p className="text-sm text-gray-600">Expenses</p>
                            <p className="text-xl font-bold text-red-600">
                              Rs. {data.expenses.toLocaleString()}
                            </p>
                          </CardContent>
                        </Card>
                        <Card className={isProfit ? 'bg-green-50' : 'bg-red-50'}>
                          <CardContent className="p-4">
                            <p className="text-sm text-gray-600">Net Profit</p>
                            <p className={`text-xl font-bold ${isProfit ? 'text-green-600' : 'text-red-600'}`}>
                              Rs. {data.profit.toLocaleString()}
                            </p>
                          </CardContent>
                        </Card>
                      </div>

                      {/* Product-wise Profit */}
                      <div>
                        <h3 className="font-semibold mb-3 flex items-center gap-2">
                          <Package className="w-4 h-4" />
                          Product-wise Profit
                        </h3>
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="border-b bg-gray-50">
                                <th className="text-left py-2 px-3">Product</th>
                                <th className="text-center py-2 px-3">Qty Sold</th>
                                <th className="text-right py-2 px-3">Revenue</th>
                                <th className="text-right py-2 px-3">Cost</th>
                                <th className="text-right py-2 px-3">Profit</th>
                                <th className="text-right py-2 px-3">Margin</th>
                              </tr>
                            </thead>
                            <tbody>
                              {Object.values(data.productSales).length === 0 ? (
                                <tr>
                                  <td colSpan={6} className="text-center py-4 text-gray-500">
                                    No product sales data
                                  </td>
                                </tr>
                              ) : (
                                Object.values(data.productSales).map((product: any, index) => {
                                  const profit = product.revenue - product.cost;
                                  const margin = product.revenue > 0 ? (profit / product.revenue * 100).toFixed(1) : 0;
                                  return (
                                    <tr key={index} className="border-b hover:bg-gray-50">
                                      <td className="py-2 px-3">{product.name}</td>
                                      <td className="py-2 px-3 text-center">{product.qty}</td>
                                      <td className="py-2 px-3 text-right">
                                        Rs. {product.revenue.toLocaleString()}
                                      </td>
                                      <td className="py-2 px-3 text-right">
                                        Rs. {product.cost.toLocaleString()}
                                      </td>
                                      <td className={`py-2 px-3 text-right font-semibold ${
                                        profit >= 0 ? 'text-green-600' : 'text-red-600'
                                      }`}>
                                        Rs. {profit.toLocaleString()}
                                      </td>
                                      <td className={`py-2 px-3 text-right ${
                                        parseFloat(margin as string) >= 0 ? 'text-green-600' : 'text-red-600'
                                      }`}>
                                        {margin}%
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
