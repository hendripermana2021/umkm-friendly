"use client";

import { useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { calculateSummary, buildDailyChart, bestSellingProducts, lowStockProducts } from "@/analytics/finance";
import { generateInsights, calculateFinancialHealth } from "@/ai/insight-engine";
import { db } from "@/database/db";

export const useBusinessData = (businessId?: string) => {
  const transactions = useLiveQuery(
    () => (businessId ? db.transactions.where("businessId").equals(businessId).reverse().sortBy("createdAt") : []),
    [businessId],
    [],
  );

  const products = useLiveQuery(
    () => (businessId ? db.products.where("businessId").equals(businessId).sortBy("name") : []),
    [businessId],
    [],
  );

  const debts = useLiveQuery(
    () => (businessId ? db.debts.where("businessId").equals(businessId).reverse().sortBy("createdAt") : []),
    [businessId],
    [],
  );

  const computed = useMemo(() => {
    const summary = calculateSummary(transactions);
    const chart = buildDailyChart(transactions, 7);
    const bestProducts = bestSellingProducts(products);
    const lowStock = lowStockProducts(products);
    const insights = generateInsights(businessId ?? "default", transactions, products);
    const health = calculateFinancialHealth(transactions, products);

    return {
      summary,
      chart,
      bestProducts,
      lowStock,
      insights,
      health,
    };
  }, [businessId, products, transactions]);

  return {
    transactions,
    products,
    debts,
    ...computed,
  };
};
