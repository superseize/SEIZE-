// Business Manager Pro - Type Definitions

export interface Customer {
  id: string;
  name: string;
  address: string;
  phone: string;
  ntn?: string;
  createdAt: string;
}

export interface Salesman {
  id: string;
  name: string;
  phone: string;
  region: string;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  size: string;
  rate: number;
  purchasePrice: number;
  salePrice: number;
  packing: string;
  minStock: number;
  stock: number;
  createdAt: string;
}

export interface InvoiceItem {
  srNo: number;
  productId: string;
  productName: string;
  size: string;
  rate: number;
  packing: string;
  cartoons: number;
  retailPrice: number;
  value: number;
}

export interface Invoice {
  id: string;
  invoiceNo: string;
  customerName: string;
  customerAddress: string;
  customerPhone: string;
  customerNTN?: string;
  salesmanId: string;
  salesmanName: string;
  salesmanPhone: string;
  region: string;
  date: string;
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  pending: number;
  status: 'paid' | 'partial' | 'pending';
  createdAt: string;
  month: string;
  year: string;
}

export interface Payment {
  id: string;
  invoiceId?: string;
  customerId: string;
  customerName: string;
  amount: number;
  paymentType: 'partial' | 'semi-partial' | 'full' | 'return';
  paymentMethod: 'cash' | 'bank' | 'cheque' | 'online';
  notes: string;
  date: string;
  month: string;
  year: string;
  createdAt: string;
}

export interface StockEntry {
  id: string;
  productId: string;
  productName: string;
  purchaseStock: number;
  saleStock: number;
  availableStock: number;
  date: string;
  month: string;
  year: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  category: string;
  description: string;
  amount: number;
  date: string;
  month: string;
  year: string;
  createdAt: string;
}

export interface Worker {
  id: string;
  name: string;
  type: 'worker' | 'salesman';
  phone: string;
  salary: number;
  createdAt: string;
}

export interface Attendance {
  id: string;
  workerId: string;
  workerName: string;
  date: string;
  status: 'present' | 'absent' | 'leave';
  month: string;
  year: string;
}

export interface Advance {
  id: string;
  workerId: string;
  workerName: string;
  amount: number;
  date: string;
  month: string;
  year: string;
}

export interface CompanySettings {
  name: string;
  address: string;
  phone: string;
  email: string;
  logo?: string;
  taxRate: number;
  invoicePrefix: string;
  lastInvoiceNumber: number;
}

export interface MonthlyData {
  month: string;
  year: string;
  totalSales: number;
  totalExpenses: number;
  totalProfit: number;
  invoiceCount: number;
}

export type ViewType = 
  | 'dashboard'
  | 'invoice'
  | 'invoices-list'
  | 'salesman'
  | 'customer'
  | 'product'
  | 'payment'
  | 'stock'
  | 'stock-summary'
  | 'expense'
  | 'profit-loss'
  | 'workers'
  | 'reports'
  | 'ledger'
  | 'settings';
