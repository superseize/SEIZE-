import { useLocalStorage } from './useStorage';
import type { 
  Customer, Salesman, Product, Invoice, Payment, 
  StockEntry, Expense, Worker, Attendance, Advance, CompanySettings 
} from '@/types';

const defaultSettings: CompanySettings = {
  name: 'My Business',
  address: '',
  phone: '',
  email: '',
  taxRate: 0,
  invoicePrefix: 'INV',
  lastInvoiceNumber: 0,
};

export function useBusinessData() {
  const [customers, setCustomers] = useLocalStorage<Customer[]>('bm_customers', []);
  const [salesmen, setSalesmen] = useLocalStorage<Salesman[]>('bm_salesmen', []);
  const [products, setProducts] = useLocalStorage<Product[]>('bm_products', []);
  const [invoices, setInvoices] = useLocalStorage<Invoice[]>('bm_invoices', []);
  const [payments, setPayments] = useLocalStorage<Payment[]>('bm_payments', []);
  const [stockEntries, setStockEntries] = useLocalStorage<StockEntry[]>('bm_stock', []);
  const [expenses, setExpenses] = useLocalStorage<Expense[]>('bm_expenses', []);
  const [workers, setWorkers] = useLocalStorage<Worker[]>('bm_workers', []);
  const [attendance, setAttendance] = useLocalStorage<Attendance[]>('bm_attendance', []);
  const [advances, setAdvances] = useLocalStorage<Advance[]>('bm_advances', []);
  const [settings, setSettings] = useLocalStorage<CompanySettings>('bm_settings', defaultSettings);

  // Generate unique ID
  const generateId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  };

  // Generate invoice number
  const generateInvoiceNumber = () => {
    const nextNum = settings.lastInvoiceNumber + 1;
    setSettings(prev => ({ ...prev, lastInvoiceNumber: nextNum }));
    return `${settings.invoicePrefix}-${String(nextNum).padStart(4, '0')}`;
  };

  // Customer operations
  const addCustomer = (customer: Omit<Customer, 'id' | 'createdAt'>) => {
    const newCustomer: Customer = {
      ...customer,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    setCustomers(prev => [newCustomer, ...prev]);
    return newCustomer;
  };

  const updateCustomer = (id: string, updates: Partial<Customer>) => {
    setCustomers(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
  };

  const deleteCustomer = (id: string) => {
    setCustomers(prev => prev.filter(c => c.id !== id));
  };

  // Salesman operations
  const addSalesman = (salesman: Omit<Salesman, 'id' | 'createdAt'>) => {
    const newSalesman: Salesman = {
      ...salesman,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    setSalesmen(prev => [newSalesman, ...prev]);
    return newSalesman;
  };

  const updateSalesman = (id: string, updates: Partial<Salesman>) => {
    setSalesmen(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const deleteSalesman = (id: string) => {
    setSalesmen(prev => prev.filter(s => s.id !== id));
  };

  // Product operations
  const addProduct = (product: Omit<Product, 'id' | 'createdAt'>) => {
    const newProduct: Product = {
      ...product,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    setProducts(prev => [newProduct, ...prev]);
    return newProduct;
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    setProducts(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  const deleteProduct = (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
  };

  // Invoice operations
  const addInvoice = (invoice: Omit<Invoice, 'id' | 'createdAt' | 'invoiceNo'>) => {
    const newInvoice: Invoice = {
      ...invoice,
      id: generateId(),
      invoiceNo: generateInvoiceNumber(),
      createdAt: new Date().toISOString(),
    };
    setInvoices(prev => [newInvoice, ...prev]);
    
    // Update product stock
    invoice.items.forEach(item => {
      setProducts(prev => prev.map(p => {
        if (p.id === item.productId) {
          return { ...p, stock: Math.max(0, p.stock - item.cartoons) };
        }
        return p;
      }));
    });
    
    return newInvoice;
  };

  const updateInvoice = (id: string, updates: Partial<Invoice>) => {
    setInvoices(prev => prev.map(inv => inv.id === id ? { ...inv, ...updates } : inv));
  };

  const deleteInvoice = (id: string) => {
    const invoice = invoices.find(inv => inv.id === id);
    if (invoice) {
      // Restore stock
      invoice.items.forEach(item => {
        setProducts(prev => prev.map(p => {
          if (p.id === item.productId) {
            return { ...p, stock: p.stock + item.cartoons };
          }
          return p;
        }));
      });
    }
    setInvoices(prev => prev.filter(inv => inv.id !== id));
  };

  // Payment operations
  const addPayment = (payment: Omit<Payment, 'id' | 'createdAt'>) => {
    const newPayment: Payment = {
      ...payment,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    setPayments(prev => [newPayment, ...prev]);
    
    // Update invoice pending amount if linked
    if (payment.invoiceId) {
      setInvoices(prev => prev.map(inv => {
        if (inv.id === payment.invoiceId) {
          const newPending = Math.max(0, inv.pending - payment.amount);
          return { 
            ...inv, 
            pending: newPending,
            status: newPending === 0 ? 'paid' : newPending < inv.total ? 'partial' : 'pending'
          };
        }
        return inv;
      }));
    }
    
    return newPayment;
  };

  const deletePayment = (id: string) => {
    setPayments(prev => prev.filter(p => p.id !== id));
  };

  // Stock operations
  const addStockEntry = (entry: Omit<StockEntry, 'id' | 'createdAt'>) => {
    const newEntry: StockEntry = {
      ...entry,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    setStockEntries(prev => [newEntry, ...prev]);
    
    // Update product stock
    setProducts(prev => prev.map(p => {
      if (p.id === entry.productId) {
        return { ...p, stock: entry.availableStock };
      }
      return p;
    }));
    
    return newEntry;
  };

  const deleteStockEntry = (id: string) => {
    setStockEntries(prev => prev.filter(e => e.id !== id));
  };

  // Expense operations
  const addExpense = (expense: Omit<Expense, 'id' | 'createdAt'>) => {
    const newExpense: Expense = {
      ...expense,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    setExpenses(prev => [newExpense, ...prev]);
    return newExpense;
  };

  const deleteExpense = (id: string) => {
    setExpenses(prev => prev.filter(e => e.id !== id));
  };

  // Worker operations
  const addWorker = (worker: Omit<Worker, 'id' | 'createdAt'>) => {
    const newWorker: Worker = {
      ...worker,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    setWorkers(prev => [newWorker, ...prev]);
    return newWorker;
  };

  const updateWorker = (id: string, updates: Partial<Worker>) => {
    setWorkers(prev => prev.map(w => w.id === id ? { ...w, ...updates } : w));
  };

  const deleteWorker = (id: string) => {
    setWorkers(prev => prev.filter(w => w.id !== id));
  };

  // Attendance operations
  const addAttendance = (att: Omit<Attendance, 'id'>) => {
    const newAtt: Attendance = {
      ...att,
      id: generateId(),
    };
    setAttendance(prev => [...prev, newAtt]);
    return newAtt;
  };

  // Advance operations
  const addAdvance = (advance: Omit<Advance, 'id'>) => {
    const newAdvance: Advance = {
      ...advance,
      id: generateId(),
    };
    setAdvances(prev => [newAdvance, ...prev]);
    return newAdvance;
  };

  // Dashboard data
  const getDashboardData = () => {
    const now = new Date();
    const currentWeekStart = new Date(now.setDate(now.getDate() - now.getDay()));
    const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
    const currentYear = String(now.getFullYear());

    const weekInvoices = invoices.filter(inv => new Date(inv.createdAt) >= currentWeekStart);
    const monthInvoices = invoices.filter(inv => inv.month === currentMonth && inv.year === currentYear);
    
    const weekTotal = weekInvoices.reduce((sum, inv) => sum + inv.total, 0);
    const monthTotal = monthInvoices.reduce((sum, inv) => sum + inv.total, 0);
    const monthProfit = monthInvoices.reduce((sum, inv) => {
      const cost = inv.items.reduce((c, item) => c + (item.cartoons * item.rate), 0);
      return sum + (inv.total - cost);
    }, 0);
    
    const monthExpenses = expenses
      .filter(e => e.month === currentMonth && e.year === currentYear)
      .reduce((sum, e) => sum + e.amount, 0);

    const lowStockProducts = products.filter(p => p.stock <= p.minStock);

    const salesmanStats = salesmen.map(s => {
      const salesmanInvoices = monthInvoices.filter(inv => inv.salesmanId === s.id);
      return {
        ...s,
        invoiceCount: salesmanInvoices.length,
        totalSales: salesmanInvoices.reduce((sum, inv) => sum + inv.total, 0),
      };
    });

    return {
      weekInvoices: weekInvoices.length,
      weekTotal,
      monthTotal,
      monthProfit,
      monthExpenses,
      lowStockProducts,
      salesmanStats,
      pendingAmount: invoices.reduce((sum, inv) => sum + inv.pending, 0),
    };
  };

  // Export data
  const exportData = () => {
    return {
      customers,
      salesmen,
      products,
      invoices,
      payments,
      stockEntries,
      expenses,
      workers,
      attendance,
      advances,
      settings,
    };
  };

  // Import data
  const importData = (data: any) => {
    if (data.customers) setCustomers(data.customers);
    if (data.salesmen) setSalesmen(data.salesmen);
    if (data.products) setProducts(data.products);
    if (data.invoices) setInvoices(data.invoices);
    if (data.payments) setPayments(data.payments);
    if (data.stockEntries) setStockEntries(data.stockEntries);
    if (data.expenses) setExpenses(data.expenses);
    if (data.workers) setWorkers(data.workers);
    if (data.attendance) setAttendance(data.attendance);
    if (data.advances) setAdvances(data.advances);
    if (data.settings) setSettings(data.settings);
  };

  return {
    // Data
    customers, salesmen, products, invoices, payments,
    stockEntries, expenses, workers, attendance, advances, settings,
    
    // Operations
    addCustomer, updateCustomer, deleteCustomer,
    addSalesman, updateSalesman, deleteSalesman,
    addProduct, updateProduct, deleteProduct,
    addInvoice, updateInvoice, deleteInvoice,
    addPayment, deletePayment,
    addStockEntry, deleteStockEntry,
    addExpense, deleteExpense,
    addWorker, updateWorker, deleteWorker,
    addAttendance, addAdvance,
    
    // Settings
    updateSettings: setSettings,
    
    // Dashboard
    getDashboardData,
    
    // Backup/Restore
    exportData, importData,
  };
}
