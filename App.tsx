import { useState } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { Dashboard } from '@/components/dashboard/Dashboard';
import { InvoiceForm } from '@/components/invoice/InvoiceForm';
import { InvoicesList } from '@/components/invoice/InvoicesList';
import { SalesmanData } from '@/components/salesman/SalesmanData';
import { CustomerManager } from '@/components/customer/CustomerManager';
import { ProductManager } from '@/components/product/ProductManager';
import { PaymentManager } from '@/components/payment/PaymentManager';
import { StockManager } from '@/components/stock/StockManager';
import { ExpenseManager } from '@/components/expense/ExpenseManager';
import { ProfitLoss } from '@/components/reports/ProfitLoss';
import { WorkersManager } from '@/components/workers/WorkersManager';
import { Reports } from '@/components/reports/Reports';
import { CustomerLedger } from '@/components/ledger/CustomerLedger';
import { Settings } from '@/components/settings/Settings';
import { Toaster } from '@/components/ui/sonner';
import type { ViewType } from '@/types';

function App() {
  const [currentView, setCurrentView] = useState<ViewType>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard />;
      case 'invoice':
        return <InvoiceForm onInvoiceCreated={() => setCurrentView('invoices-list')} />;
      case 'invoices-list':
        return <InvoicesList />;
      case 'salesman':
        return <SalesmanData />;
      case 'customer':
        return <CustomerManager />;
      case 'product':
        return <ProductManager />;
      case 'payment':
        return <PaymentManager />;
      case 'stock':
        return <StockManager />;
      case 'stock-summary':
        return <StockManager />;
      case 'expense':
        return <ExpenseManager />;
      case 'profit-loss':
        return <ProfitLoss />;
      case 'workers':
        return <WorkersManager />;
      case 'reports':
        return <Reports />;
      case 'ledger':
        return <CustomerLedger />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar 
        currentView={currentView} 
        onViewChange={setCurrentView}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      <main className={`flex-1 overflow-auto transition-all duration-300`}>
        {renderView()}
      </main>
      <Toaster />
    </div>
  );
}

export default App;
