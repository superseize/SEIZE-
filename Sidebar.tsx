import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { ViewType } from '@/types';
import {
  LayoutDashboard, FileText, Users, Package, 
  CreditCard, Warehouse, Receipt, TrendingUp,
  UserCheck, PieChart, BookOpen, Settings, ChevronLeft, ChevronRight,
  ShoppingCart, ClipboardList
} from 'lucide-react';

interface SidebarProps {
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

interface NavItem {
  id: ViewType;
  label: string;
  icon: React.ElementType;
  badge?: number;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'invoice', label: 'New Invoice', icon: FileText },
  { id: 'invoices-list', label: 'All Invoices', icon: ClipboardList },
  { id: 'salesman', label: 'Salesman Data', icon: Users },
  { id: 'customer', label: 'Customers', icon: ShoppingCart },
  { id: 'product', label: 'Products', icon: Package },
  { id: 'payment', label: 'Payments', icon: CreditCard },
  { id: 'stock', label: 'Stock Entry', icon: Warehouse },
  { id: 'stock-summary', label: 'Stock Summary', icon: Package },
  { id: 'expense', label: 'Expenses', icon: Receipt },
  { id: 'profit-loss', label: 'Profit & Loss', icon: TrendingUp },
  { id: 'workers', label: 'Workers', icon: UserCheck },
  { id: 'reports', label: 'Reports', icon: PieChart },
  { id: 'ledger', label: 'Customer Ledger', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ currentView, onViewChange, isCollapsed, onToggleCollapse }: SidebarProps) {
  return (
    <div className={`bg-slate-900 text-white transition-all duration-300 ${isCollapsed ? 'w-16' : 'w-64'} flex flex-col h-full`}>
      {/* Header */}
      <div className="p-4 flex items-center justify-between border-b border-slate-700">
        {!isCollapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
              <span className="font-bold text-sm">BM</span>
            </div>
            <span className="font-semibold text-sm">Business Pro</span>
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleCollapse}
          className="text-slate-400 hover:text-white hover:bg-slate-800"
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </Button>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 py-2">
        <nav className="space-y-1 px-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            
            return (
              <Button
                key={item.id}
                variant="ghost"
                onClick={() => onViewChange(item.id)}
                className={`w-full justify-start gap-3 ${
                  isActive 
                    ? 'bg-blue-600 text-white hover:bg-blue-700' 
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                } ${isCollapsed ? 'px-2' : 'px-3'}`}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {!isCollapsed && (
                  <>
                    <span className="flex-1 text-left text-sm">{item.label}</span>
                    {item.badge && (
                      <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </Button>
            );
          })}
        </nav>
      </ScrollArea>

      {/* Footer */}
      {!isCollapsed && (
        <div className="p-4 border-t border-slate-700">
          <p className="text-xs text-slate-400 text-center">
            Business Manager Pro v1.0
          </p>
        </div>
      )}
    </div>
  );
}
