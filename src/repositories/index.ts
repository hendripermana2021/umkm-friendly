import { db } from "@/database/db";
import { type BusinessProfile, type Debt, type DebtPayment, type Product, type StockLog, type Transaction } from "@/types/domain";

export const transactionRepository = {
  add: (payload: Transaction) => db.transactions.add(payload),
  listByBusiness: (businessId: string) =>
    db.transactions.where("businessId").equals(businessId).reverse().sortBy("createdAt"),
  remove: (id: number) => db.transactions.delete(id),
};

export const productRepository = {
  add: (payload: Product) => db.products.add(payload),
  update: (id: number, changes: Partial<Product>) => db.products.update(id, changes),
  listByBusiness: (businessId: string) => db.products.where("businessId").equals(businessId).sortBy("name"),
  addStockLog: (payload: StockLog) => db.stock_logs.add(payload),
};

export const debtRepository = {
  add: (payload: Debt) => db.debts.add(payload),
  listByBusiness: (businessId: string) =>
    db.debts.where("businessId").equals(businessId).reverse().sortBy("createdAt"),
  addPayment: async (payload: DebtPayment) => {
    const paymentId = await db.debt_payments.add(payload);
    const debt = await db.debts.get(payload.debtId);

    if (!debt) {
      return paymentId;
    }

    const paidAmount = debt.paidAmount + payload.amount;
    const status = paidAmount >= debt.amount ? "paid" : paidAmount > 0 ? "partial" : "open";
    await db.debts.update(payload.debtId, { paidAmount, status });

    return paymentId;
  },
};

export const businessRepository = {
  async create(payload: BusinessProfile) {
    await db.business_profiles.put(payload);
  },
  async setActive(id: string) {
    const all = await db.business_profiles.toArray();
    await Promise.all(all.map((item) => db.business_profiles.update(item.id ?? "", { isActive: item.id === id })));
  },
  list: () => db.business_profiles.toArray(),
  getActive: async () => {
    const all = await db.business_profiles.toArray();
    return all.find((item) => item.isActive);
  },
};
