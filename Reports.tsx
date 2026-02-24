import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useBusinessData } from '@/hooks/useBusinessData';
import { format } from 'date-fns';
import { 
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, 
  CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line 
} from 'recharts';
import { PieChart as PieChartIcon, BarChart3, Calendar } from 'lucide-react';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658'];

export function Reports() {
  const { invoices, expenses } = useBusinessData();
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [chartType, setChartType] = useState('sales');

  // Get available months
  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    invoices.forEach(inv => months.add(`${inv.year}-${inv.month}`));
    expenses.forEach(exp => months.add(`${exp.year}-${exp.month}`));
    return Array.from(months).sort().reverse();
  }, [invoices, expenses]);

  // Filter data by selected month
  const monthData = useMemo(() => {
    const [year, month] = selectedMonth.split('-');
    
    const monthInvoices = invoices.filter(inv => inv.year === year && inv.month === month);
    const monthExpenses = expenses.filter(exp => exp.year === year && exp.month === month);
    
    return { monthInvoices, monthExpenses };
  }, [invoices, expenses, selectedMonth]);

  // Sales by salesman data
  const salesmanData = useMemo(() => {
    const data: Record<string, number> = {};
    monthData.monthInvoices.forEach(inv => {
      if (!data[inv.salesmanName]) data[inv.salesmanName] = 0;
      data[inv.salesmanName] += inv.total;
    });
    return Object.entries(data).map(([name, value]) => ({ name, value }));
  }, [monthData]);

  // Sales by product data
  const productData = useMemo(() => {
    const data: Record<string, number> = {};
    monthData.monthInvoices.forEach(inv => {
      inv.items.forEach(item => {
        if (!data[item.productName]) data[item.productName] = 0;
        data[item.productName] += item.value;
      });
    });
    return Object.entries(data)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [monthData]);

  // Expenses by category
  const expenseData = useMemo(() => {
    const data: Record<string, number> = {};
    monthData.monthExpenses.forEach(exp => {
      if (!data[exp.category]) data[exp.category] = 0;
      data[exp.category] += exp.amount;
    });
    return Object.entries(data).map(([name, value]) => ({ name, value }));
  }, [monthData]);

  // Daily sales trend
  const dailySalesData = useMemo(() => {
    const data: Record<string, number> = {};
    monthData.monthInvoices.forEach(inv => {
      if (!data[inv.date]) data[inv.date] = 0;
      data[inv.date] += inv.total;
    });
    return Object.entries(data)
      .map(([date, value]) => ({ date, value }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [monthData]);

  // Summary stats
  const stats = useMemo(() => {
    const totalSales = monthData.monthInvoices.reduce((sum, inv) => sum + inv.total, 0);
    const totalExpenses = monthData.monthExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const invoiceCount = monthData.monthInvoices.length;
    const profit = totalSales - totalExpenses;
    
    return { totalSales, totalExpenses, invoiceCount, profit };
  }, [monthData]);

  const renderChart = () => {
    switch (chartType) {
      case 'sales':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={salesmanData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {salesmanData.map((_entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => `Rs. ${value.toLocaleString()}`} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        );
      
      case 'products':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={productData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" tickFormatter={(v) => `Rs.${v/1000}k`} />
              <YAxis dataKey="name" type="category" width={100} />
              <Tooltip formatter={(value: number) => `Rs. ${value.toLocaleString()}`} />
              <Bar dataKey="value" fill="#8884d8" />
            </BarChart>
          </ResponsiveContainer>
        );
      
      case 'expenses':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={expenseData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {expenseData.map((_entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => `Rs. ${value.toLocaleString()}`} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        );
      
      case 'trend':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={dailySalesData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tickFormatter={(d) => d.slice(8)} />
              <YAxis tickFormatter={(v) => `Rs.${v/1000}k`} />
              <Tooltip formatter={(value: number) => `Rs. ${value.toLocaleString()}`} />
              <Legend />
              <Line type="monotone" dataKey="value" stroke="#8884d8" name="Daily Sales" />
            </LineChart>
          </ResponsiveContainer>
        );
      
      default:
        return null;
    }
  };

  const getChartTitle = () => {
    switch (chartType) {
      case 'sales': return 'Sales by Salesman';
      case 'products': return 'Top Products by Sales';
      case 'expenses': return 'Expenses by Category';
      case 'trend': return 'Daily Sales Trend';
      default: return '';
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">Reports & Analytics</h1>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-500" />
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableMonths.length === 0 ? (
                <SelectItem value={format(new Date(), 'yyyy-MM')}>
                  {format(new Date(), 'MMMM yyyy')}
                </SelectItem>
              ) : (
                availableMonths.map(m => (
                  <SelectItem key={m} value={m}>
                    {format(new Date(parseInt(m.split('-')[0]), parseInt(m.split('-')[1]) - 1), 'MMMM yyyy')}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <PieChartIcon className="w-4 h-4 text-gray-500" />
          <Select value={chartType} onValueChange={setChartType}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="sales">Sales by Salesman</SelectItem>
              <SelectItem value="products">Top Products</SelectItem>
              <SelectItem value="expenses">Expenses</SelectItem>
              <SelectItem value="trend">Daily Trend</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-blue-50">
          <CardContent className="p-4">
            <p className="text-sm text-gray-600">Total Sales</p>
            <p className="text-2xl font-bold text-blue-600">
              Rs. {stats.totalSales.toLocaleString()}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-red-50">
          <CardContent className="p-4">
            <p className="text-sm text-gray-600">Total Expenses</p>
            <p className="text-2xl font-bold text-red-600">
              Rs. {stats.totalExpenses.toLocaleString()}
            </p>
          </CardContent>
        </Card>
        <Card className={`${stats.profit >= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
          <CardContent className="p-4">
            <p className="text-sm text-gray-600">Net Profit</p>
            <p className={`text-2xl font-bold ${stats.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              Rs. {stats.profit.toLocaleString()}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-purple-50">
          <CardContent className="p-4">
            <p className="text-sm text-gray-600">Invoices</p>
            <p className="text-2xl font-bold text-purple-600">
              {stats.invoiceCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            {getChartTitle()} - {format(new Date(parseInt(selectedMonth.split('-')[0]), parseInt(selectedMonth.split('-')[1]) - 1), 'MMMM yyyy')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {renderChart()}
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card>
        <CardHeader>
          <CardTitle>Detailed Data</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left py-2 px-3">Item</th>
                  <th className="text-right py-2 px-3">Value</th>
                  <th className="text-right py-2 px-3">Percentage</th>
                </tr>
              </thead>
              <tbody>
                {chartType === 'sales' && salesmanData.map((item, index) => {
                  const total = salesmanData.reduce((sum, i) => sum + i.value, 0);
                  const percent = total > 0 ? ((item.value / total) * 100).toFixed(1) : 0;
                  return (
                    <tr key={index} className="border-b hover:bg-gray-50">
                      <td className="py-2 px-3">{item.name}</td>
                      <td className="py-2 px-3 text-right">
                        Rs. {item.value.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right">{percent}%</td>
                    </tr>
                  );
                })}
                {chartType === 'products' && productData.map((item, index) => {
                  const total = productData.reduce((sum, i) => sum + i.value, 0);
                  const percent = total > 0 ? ((item.value / total) * 100).toFixed(1) : 0;
                  return (
                    <tr key={index} className="border-b hover:bg-gray-50">
                      <td className="py-2 px-3">{item.name}</td>
                      <td className="py-2 px-3 text-right">
                        Rs. {item.value.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right">{percent}%</td>
                    </tr>
                  );
                })}
                {chartType === 'expenses' && expenseData.map((item, index) => {
                  const total = expenseData.reduce((sum, i) => sum + i.value, 0);
                  const percent = total > 0 ? ((item.value / total) * 100).toFixed(1) : 0;
                  return (
                    <tr key={index} className="border-b hover:bg-gray-50">
                      <td className="py-2 px-3">{item.name}</td>
                      <td className="py-2 px-3 text-right">
                        Rs. {item.value.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right">{percent}%</td>
                    </tr>
                  );
                })}
                {chartType === 'trend' && dailySalesData.map((item, index) => {
                  return (
                    <tr key={index} className="border-b hover:bg-gray-50">
                      <td className="py-2 px-3">{item.date}</td>
                      <td className="py-2 px-3 text-right">
                        Rs. {item.value.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right">-</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
