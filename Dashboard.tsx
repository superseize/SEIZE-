import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  TrendingUp, TrendingDown, DollarSign, Users, 
  Package, AlertTriangle, Receipt, Calendar 
} from 'lucide-react';
import { useBusinessData } from '@/hooks/useBusinessData';
import { format } from 'date-fns';

export function Dashboard() {
  const { getDashboardData, products, invoices, expenses } = useBusinessData();
  const data = getDashboardData();

  const currentMonth = format(new Date(), 'MMMM yyyy');
  const currentWeek = `Week of ${format(new Date(), 'MMM dd')}`;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-gray-500">{currentMonth}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Current Week Invoices */}
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-blue-100 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Current Week Invoices
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.weekInvoices}</div>
            <p className="text-xs text-blue-100">{currentWeek}</p>
            <div className="mt-2 text-lg font-semibold">
              Rs. {data.weekTotal.toLocaleString()}
            </div>
          </CardContent>
        </Card>

        {/* Monthly Sales */}
        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-green-100 flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Monthly Sales
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              Rs. {data.monthTotal.toLocaleString()}
            </div>
            <p className="text-xs text-green-100">{currentMonth}</p>
            <div className="mt-2 text-sm">
              {invoices.filter(i => i.month === format(new Date(), 'MM')).length} invoices
            </div>
          </CardContent>
        </Card>

        {/* Monthly Profit */}
        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-purple-100 flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              Monthly Profit
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              Rs. {data.monthProfit.toLocaleString()}
            </div>
            <p className="text-xs text-purple-100">{currentMonth}</p>
            <div className="mt-2 text-sm">
              Margin: {data.monthTotal > 0 ? ((data.monthProfit / data.monthTotal) * 100).toFixed(1) : 0}%
            </div>
          </CardContent>
        </Card>

        {/* Monthly Expenses */}
        <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-orange-100 flex items-center gap-2">
              <TrendingDown className="w-4 h-4" />
              Monthly Expenses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              Rs. {data.monthExpenses.toLocaleString()}
            </div>
            <p className="text-xs text-orange-100">{currentMonth}</p>
            <div className="mt-2 text-sm">
              {expenses.filter(e => e.month === format(new Date(), 'MM')).length} entries
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Second Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Pending Amount */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <Receipt className="w-4 h-4" />
              Total Pending
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              Rs. {data.pendingAmount.toLocaleString()}
            </div>
            <p className="text-xs text-gray-500">
              From {invoices.filter(i => i.pending > 0).length} invoices
            </p>
          </CardContent>
        </Card>

        {/* Low Stock Alert */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Low Stock Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">
              {data.lowStockProducts.length}
            </div>
            <p className="text-xs text-gray-500">
              Products below minimum stock
            </p>
          </CardContent>
        </Card>

        {/* Total Products */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <Package className="w-4 h-4" />
              Total Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {products.length}
            </div>
            <p className="text-xs text-gray-500">
              Active products in inventory
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Salesman Performance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Salesman Performance - {currentMonth}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-4">Salesman</th>
                  <th className="text-left py-2 px-4">Region</th>
                  <th className="text-center py-2 px-4">Invoices</th>
                  <th className="text-right py-2 px-4">Total Sales</th>
                </tr>
              </thead>
              <tbody>
                {data.salesmanStats.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-4 text-gray-500">
                      No salesman data available
                    </td>
                  </tr>
                ) : (
                  data.salesmanStats.map((stat) => (
                    <tr key={stat.id} className="border-b hover:bg-gray-50">
                      <td className="py-2 px-4">{stat.name}</td>
                      <td className="py-2 px-4">{stat.region}</td>
                      <td className="text-center py-2 px-4">{stat.invoiceCount}</td>
                      <td className="text-right py-2 px-4 font-semibold">
                        Rs. {stat.totalSales.toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Low Stock Products Detail */}
      {data.lowStockProducts.length > 0 && (
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              Low Stock Alert
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-4">Product</th>
                    <th className="text-left py-2 px-4">Size</th>
                    <th className="text-center py-2 px-4">Current Stock</th>
                    <th className="text-center py-2 px-4">Min Stock</th>
                    <th className="text-right py-2 px-4">Sale Price</th>
                  </tr>
                </thead>
                <tbody>
                  {data.lowStockProducts.map((product) => (
                    <tr key={product.id} className="border-b hover:bg-red-50">
                      <td className="py-2 px-4">{product.name}</td>
                      <td className="py-2 px-4">{product.size}</td>
                      <td className="text-center py-2 px-4 text-red-600 font-semibold">
                        {product.stock}
                      </td>
                      <td className="text-center py-2 px-4">{product.minStock}</td>
                      <td className="text-right py-2 px-4">
                        Rs. {product.salePrice.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
