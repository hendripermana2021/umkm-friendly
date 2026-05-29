import Dexie, { type Table } from "dexie";
import {
  type AppSettings,
  type BusinessProfile,
  type Debt,
  type DebtPayment,
  type Insight,
  type Product,
  type ReportSnapshot,
  type StockLog,
  type Transaction,
} from "@/types/domain";

export class UmkmDB extends Dexie {
  transactions!: Table<Transaction, number>;
  products!: Table<Product, number>;
  stock_logs!: Table<StockLog, number>;
  debts!: Table<Debt, number>;
  debt_payments!: Table<DebtPayment, number>;
  reports!: Table<ReportSnapshot, number>;
  settings!: Table<AppSettings, number>;
  business_profiles!: Table<BusinessProfile, string>;
  insights!: Table<Insight, number>;

  constructor() {
    super("umkm-assistant-db");

    this.version(1).stores({
      transactions: "++id,businessId,type,date,category,paymentMethod,createdAt",
      products: "++id,businessId,category,stock,minStock,updatedAt",
      stock_logs: "++id,businessId,productId,createdAt",
      debts: "++id,businessId,kind,status,dueDate,createdAt",
      debt_payments: "++id,debtId,paidAt",
      reports: "++id,businessId,period,date,createdAt",
      settings: "++id,key",
      business_profiles: "id,isActive,createdAt",
      insights: "++id,businessId,level,createdAt",
    });
  }
}

export const db = new UmkmDB();
