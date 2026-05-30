export type PaymentMethod = "cash" | "qris" | "transfer" | "ewallet";
export type TransactionType = "income" | "expense";

export interface Transaction {
  id?: number;
  businessId: string;
  title: string;
  amount: number;
  quantity?: number;
  productId?: number;
  type: TransactionType;
  category: string;
  date: string;
  note?: string;
  paymentMethod: PaymentMethod;
  createdAt: string;
}

export interface Product {
  id?: number;
  businessId: string;
  name: string;
  category: string;
  stock?: number;
  minStock?: number;
  price: number;
  soldCount: number;
  updatedAt: string;
}

export interface StockLog {
  id?: number;
  businessId: string;
  productId: number;
  change: number;
  reason: string;
  createdAt: string;
}

export interface Debt {
  id?: number;
  businessId: string;
  kind: "customer" | "supplier";
  name: string;
  amount: number;
  dueDate: string;
  note?: string;
  paidAmount: number;
  status: "open" | "partial" | "paid";
  createdAt: string;
}

export interface DebtPayment {
  id?: number;
  debtId: number;
  amount: number;
  paidAt: string;
  note?: string;
}

export interface ReportSnapshot {
  id?: number;
  businessId: string;
  period: "daily" | "weekly" | "monthly";
  date: string;
  income: number;
  expense: number;
  profit: number;
  data: string;
  createdAt: string;
}

export interface AppSettings {
  id?: number;
  key: string;
  value: string;
}

export interface BusinessProfile {
  id?: string;
  name: string;
  type: string;
  ownerName?: string;
  createdAt: string;
  isActive: boolean;
}

export interface Insight {
  id?: number;
  businessId: string;
  title: string;
  description: string;
  level: "info" | "warning" | "success";
  createdAt: string;
}

export interface FinancialHealth {
  score: number;
  grade: "A" | "B" | "C" | "D";
  tips: string[];
}
