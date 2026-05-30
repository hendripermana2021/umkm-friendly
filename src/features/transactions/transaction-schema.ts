import { z } from "zod";

export const transactionSchema = z.object({
  title: z.string().min(1, "Nama transaksi wajib diisi"),
  amount: z.coerce.number().min(1000, "Minimal Rp1.000"),
  quantity: z.coerce.number().int().min(1, "Qty minimal 1"),
  productId: z.coerce.number().int().optional(),
  category: z.string().min(1, "Kategori wajib dipilih"),
  date: z.string().min(1, "Tanggal wajib diisi"),
  note: z.string().optional(),
  paymentMethod: z.enum(["cash", "qris", "transfer", "ewallet"]),
  type: z.enum(["income", "expense"]),
});

export type TransactionFormValue = z.input<typeof transactionSchema>;
