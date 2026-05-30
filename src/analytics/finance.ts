import { format, isSameDay, isSameMonth, isSameWeek, parseISO } from "date-fns";
import { id } from "date-fns/locale";
import { type Product, type Transaction } from "@/types/domain";

export interface Summary {
  todayIncome: number;
  todayExpense: number;
  todayProfit: number;
  weeklyIncome: number;
  weeklyExpense: number;
  monthlyIncome: number;
  monthlyExpense: number;
}

export interface DailyChartPoint {
  date: string;
  income: number;
  expense: number;
  profit: number;
}

export const calculateSummary = (transactions: Transaction[]): Summary => {
  const now = new Date();
  const empty: Summary = {
    todayIncome: 0,
    todayExpense: 0,
    todayProfit: 0,
    weeklyIncome: 0,
    weeklyExpense: 0,
    monthlyIncome: 0,
    monthlyExpense: 0,
  };

  for (const tx of transactions) {
    const txDate = parseISO(tx.date);
    const amount = tx.amount;

    if (isSameDay(txDate, now)) {
      if (tx.type === "income") {
        empty.todayIncome += amount;
      } else {
        empty.todayExpense += amount;
      }
    }

    if (isSameWeek(txDate, now, { weekStartsOn: 1 })) {
      if (tx.type === "income") {
        empty.weeklyIncome += amount;
      } else {
        empty.weeklyExpense += amount;
      }
    }

    if (isSameMonth(txDate, now)) {
      if (tx.type === "income") {
        empty.monthlyIncome += amount;
      } else {
        empty.monthlyExpense += amount;
      }
    }
  }

  empty.todayProfit = empty.todayIncome - empty.todayExpense;
  return empty;
};

export const buildDailyChart = (transactions: Transaction[], days = 7): DailyChartPoint[] => {
  const today = new Date();
  const points: DailyChartPoint[] = [];

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = format(d, "dd MMM", { locale: id });
    const item: DailyChartPoint = { date: key, income: 0, expense: 0, profit: 0 };

    for (const tx of transactions) {
      const txDate = parseISO(tx.date);
      if (!isSameDay(txDate, d)) {
        continue;
      }
      if (tx.type === "income") {
        item.income += tx.amount;
      } else {
        item.expense += tx.amount;
      }
    }

    item.profit = item.income - item.expense;
    points.push(item);
  }

  return points;
};

export const bestSellingProducts = (products: Product[]) =>
  [...products].sort((a, b) => b.soldCount - a.soldCount).slice(0, 5);

export const lowStockProducts = (products: Product[]) =>
  products.filter((item) => (item.stock ?? Number.POSITIVE_INFINITY) <= (item.minStock ?? 0));
