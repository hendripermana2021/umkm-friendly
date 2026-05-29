"use client";

import { useEffect } from "react";
import { db } from "@/database/db";

const businessId = "warung-demo";

export const useSeedData = () => {
  useEffect(() => {
    const run = async () => {
      const existing = await db.business_profiles.count();
      if (existing > 0) {
        return;
      }

      const now = new Date().toISOString();
      await db.business_profiles.add({
        id: businessId,
        name: "Warung Maju Jaya",
        type: "Warung",
        ownerName: "Ibu Sari",
        createdAt: now,
        isActive: true,
      });

      await db.products.bulkAdd([
        {
          businessId,
          name: "Kopi Susu",
          category: "Minuman",
          stock: 12,
          minStock: 10,
          price: 18000,
          soldCount: 82,
          updatedAt: now,
        },
        {
          businessId,
          name: "Mie Instan",
          category: "Makanan",
          stock: 40,
          minStock: 15,
          price: 5000,
          soldCount: 40,
          updatedAt: now,
        },
      ]);

      await db.transactions.bulkAdd([
        {
          businessId,
          title: "Jual kopi susu",
          amount: 20000,
          type: "income",
          category: "Penjualan",
          date: now,
          paymentMethod: "qris",
          note: "Pesanan grabfood",
          createdAt: now,
        },
        {
          businessId,
          title: "Beli gula",
          amount: 15000,
          type: "expense",
          category: "Bahan Baku",
          date: now,
          paymentMethod: "cash",
          note: "Stok harian",
          createdAt: now,
        },
      ]);

      await db.debts.add({
        businessId,
        kind: "customer",
        name: "Pak Tono",
        amount: 50000,
        dueDate: now,
        note: "Utang sembako",
        paidAmount: 10000,
        status: "partial",
        createdAt: now,
      });
    };

    void run();
  }, []);
};
