import { calculateSummary, lowStockProducts } from "@/analytics/finance";
import { type FinancialHealth, type Insight, type Product, type Transaction } from "@/types/domain";

export const generateInsights = (
  businessId: string,
  transactions: Transaction[],
  products: Product[],
): Insight[] => {
  const summary = calculateSummary(transactions);
  const insights: Insight[] = [];
  const now = new Date().toISOString();

  if (summary.todayIncome > summary.todayExpense) {
    insights.push({
      businessId,
      title: "Profit hari ini bagus",
      description: "Pendapatan hari ini lebih besar dari pengeluaran. Pertahankan ritme penjualan.",
      level: "success",
      createdAt: now,
    });
  }

  if (summary.weeklyExpense > summary.weeklyIncome * 0.7) {
    insights.push({
      businessId,
      title: "Pengeluaran mingguan meningkat",
      description: "Pengeluaran sudah lewat 70% dari pemasukan mingguan. Cek biaya operasional.",
      level: "warning",
      createdAt: now,
    });
  }

  const lowStock = lowStockProducts(products);
  if (lowStock.length) {
    insights.push({
      businessId,
      title: "Stok menipis",
      description: `${lowStock[0].name} dan ${lowStock.length - 1} produk lain perlu restok segera.`,
      level: "warning",
      createdAt: now,
    });
  }

  const nightSales = transactions.filter((tx) => tx.type === "income" && Number(tx.createdAt.slice(11, 13)) >= 18).length;
  if (nightSales > 3) {
    insights.push({
      businessId,
      title: "Penjualan ramai malam",
      description: "Banyak transaksi masuk setelah jam 18:00. Pertimbangkan promo malam.",
      level: "info",
      createdAt: now,
    });
  }

  if (!insights.length) {
    insights.push({
      businessId,
      title: "Data belum cukup",
      description: "Tambahkan transaksi harian agar rekomendasi makin akurat.",
      level: "info",
      createdAt: now,
    });
  }

  return insights;
};

export const calculateFinancialHealth = (transactions: Transaction[], products: Product[]): FinancialHealth => {
  const summary = calculateSummary(transactions);
  const profitScore = summary.monthlyIncome > 0 ? Math.min(40, Math.round(((summary.monthlyIncome - summary.monthlyExpense) / summary.monthlyIncome) * 40)) : 10;
  const spendingScore = summary.monthlyExpense > 0 ? Math.max(0, 30 - Math.round((summary.monthlyExpense / Math.max(summary.monthlyIncome, 1)) * 20)) : 20;
  const stockScore = Math.max(0, 30 - lowStockProducts(products).length * 5);

  const score = Math.max(0, Math.min(100, profitScore + spendingScore + stockScore));
  const grade = score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : "D";

  const tips = [
    score < 70 ? "Kurangi biaya operasional harian 5-10%." : "Kondisi keuangan stabil, lanjutkan pola sekarang.",
    lowStockProducts(products).length ? "Aktifkan pengingat restok untuk produk terlaris." : "Stok aman, pantau penjualan mingguan.",
    "Catat transaksi langsung setelah terjadi agar laporan makin akurat.",
  ];

  return { score, grade, tips };
};
