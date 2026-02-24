import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useBusinessData } from '@/hooks/useBusinessData';
import { format } from 'date-fns';
import { 
  Users, Search, Eye, ChevronDown, ChevronUp, 
  FolderOpen, TrendingUp 
} from 'lucide-react';

export function SalesmanData() {
  const { salesmen, invoices } = useBusinessData();
  const [selectedSalesman, setSelectedSalesman] = useState<string>('');
  const [searchFilter, setSearchFilter] = useState('');
  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(new Set());
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [detailSalesman, setDetailSalesman] = useState<any>(null);

  const filteredSalesmen = salesmen.filter(s =>
    s.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
    s.phone.includes(searchFilter) ||
    s.region.toLowerCase().includes(searchFilter.toLowerCase())
  );

  // Get salesman stats
  const getSalesmanStats = (salesmanId: string) => {
    const salesman = salesmen.find(s => s.id === salesmanId);
    if (!salesman) return { totalInvoices: 0, totalSales: 0, totalCommission: 0, monthlyData: {} };

    const salesmanInvoices = invoices.filter(inv => inv.salesmanId === salesmanId);
    
    // Group by month
    const monthlyData: Record<string, { invoices: number; sales: number; items: any[] }> = {};
    salesmanInvoices.forEach(inv => {
      const key = `${inv.year}-${inv.month}`;
      if (!monthlyData[key]) {
        monthlyData[key] = { invoices: 0, sales: 0, items: [] };
      }
      monthlyData[key].invoices++;
      monthlyData[key].sales += inv.total;
      monthlyData[key].items.push(inv);
    });

    return {
      totalInvoices: salesmanInvoices.length,
      totalSales: salesmanInvoices.reduce((sum, inv) => sum + inv.total, 0),
      monthlyData,
    };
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

  const formatMonthYear = (key: string) => {
    const [year, month] = key.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return format(date, 'MMMM yyyy');
  };

  const openDetailDialog = (salesman: any) => {
    setDetailSalesman(salesman);
    setShowDetailDialog(true);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">Salesman Data</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="relative">
          <Input
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search salesmen..."
            className="pl-10"
          />
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
        </div>
        
        <Select value={selectedSalesman} onValueChange={setSelectedSalesman}>
          <SelectTrigger>
            <SelectValue placeholder="Select salesman to view details" />
          </SelectTrigger>
          <SelectContent>
            {filteredSalesmen.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name} - {s.region}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Selected Salesman Summary */}
      {selectedSalesman && (
        <Card>
          <CardHeader>
            <CardTitle>Salesman Performance Summary</CardTitle>
          </CardHeader>
          <CardContent>
            {(() => {
              const salesman = salesmen.find(s => s.id === selectedSalesman);
              if (!salesman) return null;
              const stats = getSalesmanStats(selectedSalesman);
              
              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <Card className="bg-blue-50">
                      <CardContent className="p-4">
                        <p className="text-sm text-gray-600">Total Invoices</p>
                        <p className="text-2xl font-bold text-blue-600">
                          {stats.totalInvoices}
                        </p>
                      </CardContent>
                    </Card>
                    <Card className="bg-green-50">
                      <CardContent className="p-4">
                        <p className="text-sm text-gray-600">Total Sales</p>
                        <p className="text-2xl font-bold text-green-600">
                          Rs. {stats.totalSales.toLocaleString()}
                        </p>
                      </CardContent>
                    </Card>
                    <Card className="bg-purple-50">
                      <CardContent className="p-4">
                        <p className="text-sm text-gray-600">Region</p>
                        <p className="text-xl font-bold text-purple-600">
                          {salesman.region}
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Monthly Breakdown */}
                  <div className="space-y-2">
                    <h3 className="font-semibold">Monthly Breakdown</h3>
                    {Object.keys(stats.monthlyData).length === 0 ? (
                      <p className="text-gray-500">No sales data available</p>
                    ) : (
                      Object.keys(stats.monthlyData).sort().reverse().map((monthKey) => {
                        const data = (stats.monthlyData as Record<string, any>)[monthKey];
                        const isExpanded = expandedMonths.has(monthKey);
                        
                        return (
                          <Card key={monthKey} className="overflow-hidden">
                            <div 
                              className="p-3 bg-gray-50 flex items-center justify-between cursor-pointer hover:bg-gray-100"
                              onClick={() => toggleMonth(monthKey)}
                            >
                              <div className="flex items-center gap-2">
                                <FolderOpen className="w-4 h-4 text-blue-500" />
                                <span className="font-medium">{formatMonthYear(monthKey)}</span>
                                <Badge variant="secondary">{data.invoices} invoices</Badge>
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="font-semibold text-green-600">
                                  Rs. {data.sales.toLocaleString()}
                                </span>
                                {isExpanded ? (
                                  <ChevronUp className="w-4 h-4" />
                                ) : (
                                  <ChevronDown className="w-4 h-4" />
                                )}
                              </div>
                            </div>
                            
                            {isExpanded && (
                              <div className="p-3">
                                <table className="w-full">
                                  <thead>
                                    <tr className="border-b">
                                      <th className="text-left py-2 px-2">Invoice #</th>
                                      <th className="text-left py-2 px-2">Date</th>
                                      <th className="text-left py-2 px-2">Customer</th>
                                      <th className="text-right py-2 px-2">Amount</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {data.items.map((inv: any) => (
                                      <tr key={inv.id} className="border-b hover:bg-gray-50">
                                        <td className="py-2 px-2">{inv.invoiceNo}</td>
                                        <td className="py-2 px-2">{inv.date}</td>
                                        <td className="py-2 px-2">{inv.customerName}</td>
                                        <td className="py-2 px-2 text-right">
                                          Rs. {inv.total.toLocaleString()}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </Card>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })()}
          </CardContent>
        </Card>
      )}

      {/* All Salesmen Summary */}
      <Card>
        <CardHeader>
          <CardTitle>All Salesmen Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left py-3 px-4">Name</th>
                  <th className="text-left py-3 px-4">Phone</th>
                  <th className="text-left py-3 px-4">Region</th>
                  <th className="text-center py-3 px-4">Invoices</th>
                  <th className="text-right py-3 px-4">Total Sales</th>
                  <th className="text-center py-3 px-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredSalesmen.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-gray-500">
                      <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                      <p>No salesmen found</p>
                    </td>
                  </tr>
                ) : (
                  filteredSalesmen.map((salesman) => {
                    const stats = getSalesmanStats(salesman.id);
                    return (
                      <tr key={salesman.id} className="border-b hover:bg-gray-50">
                        <td className="py-3 px-4 font-medium">{salesman.name}</td>
                        <td className="py-3 px-4">{salesman.phone}</td>
                        <td className="py-3 px-4">{salesman.region}</td>
                        <td className="py-3 px-4 text-center">
                          <Badge>{stats.totalInvoices}</Badge>
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-green-600">
                          Rs. {stats.totalSales.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openDetailDialog(salesman)}
                          >
                            <Eye className="w-4 h-4 mr-1" /> View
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

      {/* Detail Dialog */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Salesman Details - {detailSalesman?.name}</DialogTitle>
          </DialogHeader>
          {detailSalesman && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <Card className="bg-blue-50">
                  <CardContent className="p-4">
                    <p className="text-sm text-gray-600">Phone</p>
                    <p className="font-semibold">{detailSalesman.phone}</p>
                  </CardContent>
                </Card>
                <Card className="bg-green-50">
                  <CardContent className="p-4">
                    <p className="text-sm text-gray-600">Region</p>
                    <p className="font-semibold">{detailSalesman.region}</p>
                  </CardContent>
                </Card>
                <Card className="bg-purple-50">
                  <CardContent className="p-4">
                    <p className="text-sm text-gray-600">Total Invoices</p>
                    <p className="font-semibold">
                      {getSalesmanStats(detailSalesman.id).totalInvoices}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" />
                    Monthly Performance
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {Object.keys(getSalesmanStats(detailSalesman.id).monthlyData).length === 0 ? (
                    <p className="text-gray-500 text-center py-4">No data available</p>
                  ) : (
                    <div className="space-y-2">
                      {Object.entries(getSalesmanStats(detailSalesman.id).monthlyData)
                        .sort(([a], [b]) => b.localeCompare(a))
                        .map(([monthKey, data]: [string, any]) => (
                          <div key={monthKey} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                            <span className="font-medium">{formatMonthYear(monthKey)}</span>
                            <div className="flex gap-4">
                              <Badge variant="secondary">{data.invoices} invoices</Badge>
                              <span className="font-semibold text-green-600">
                                Rs. {data.sales.toLocaleString()}
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
