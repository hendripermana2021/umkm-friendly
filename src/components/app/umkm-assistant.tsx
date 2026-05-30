"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLiveQuery } from "dexie-react-hooks";
import { AnimatePresence, motion } from "framer-motion";
import {
  Download,
  Mic,
  MicOff,
  Moon,
  Pencil,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
  WifiOff,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { exportLocalBackup, importLocalBackup, uploadBackupToGoogleDrive, uploadBackupToSupabaseStorage } from "@/backup/jsonBackup";
import { db } from "@/database/db";
import { exportReportExcel, exportReportPdf } from "@/features/reports/exporters";
import { transactionSchema, type TransactionFormValue } from "@/features/transactions/transaction-schema";
import { useBusinessData } from "@/hooks/use-business-data";
import { useSeedData } from "@/hooks/use-seed-data";
import { cn } from "@/lib/utils";
import { businessRepository, debtRepository, productRepository, transactionRepository } from "@/repositories";
import { extractReceiptData } from "@/services/ocr/receiptScanner";
import { getSpeechRecognition, parseVoiceTransaction } from "@/services/voice/transactionParser";
import { useAppStore } from "@/stores/use-app-store";
import { type PaymentMethod } from "@/types/domain";
import { formatIDR } from "@/utils/currency";
import { BottomNav } from "./bottom-nav";
import { EmptyState } from "./empty-state";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card, CardTitle, CardValue } from "../ui/card";
import { Input } from "../ui/input";
import { Skeleton } from "../ui/skeleton";
import { Textarea } from "../ui/textarea";

const paymentMethods: PaymentMethod[] = ["cash", "qris", "transfer", "ewallet"];

export function UmkmAssistant() {
  useSeedData();
  const { activeTab, darkMode, setActiveTab, toggleDarkMode } = useAppStore();
  const businesses = useLiveQuery(() => db.business_profiles.toArray(), [], []);
  const activeBusiness = useMemo(() => businesses.find((item) => item.isActive) ?? businesses[0], [businesses]);
  const businessId = activeBusiness?.id;
  const { summary, chart, bestProducts, insights, transactions, products, debts, health } = useBusinessData(businessId);

  const form = useForm<TransactionFormValue>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      title: "",
      amount: 20000,
      quantity: 1,
      productId: undefined,
      category: "Penjualan",
      date: new Date().toISOString(),
      note: "",
      paymentMethod: "cash",
      type: "income",
    },
  });

  const [voiceListening, setVoiceListening] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [installPromptEvent, setInstallPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installMessage, setInstallMessage] = useState("");
  const [newProductName, setNewProductName] = useState("");
  const [newProductPrice, setNewProductPrice] = useState(12000);
  const [newDebtName, setNewDebtName] = useState("");
  const [newDebtAmount, setNewDebtAmount] = useState(50000);
  const [newBusinessName, setNewBusinessName] = useState("");
  const [backupMessage, setBackupMessage] = useState("");
  const [scannerMessage, setScannerMessage] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [ocrPreview, setOcrPreview] = useState("");
  const transactionInputRef = useRef<HTMLInputElement | null>(null);
  const titleRegister = form.register("title");
  const watchedProductId = form.watch("productId");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    const setOnline = () => setIsOnline(true);
    const setOffline = () => setIsOnline(false);
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallMessage("Aplikasi berhasil diinstall di perangkat.");
      setInstallPromptEvent(null);
    };

    setIsOnline(window.navigator.onLine);
    window.addEventListener("online", setOnline);
    window.addEventListener("offline", setOffline);
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("online", setOnline);
      window.removeEventListener("offline", setOffline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const onSubmit = async (values: TransactionFormValue) => {
    if (!businessId) return;

    const normalizedQuantity = Number(values.quantity);
    const normalizedProductId =
      values.productId === undefined || values.productId === null || values.productId === ""
        ? undefined
        : Number(values.productId);

    await transactionRepository.add({
      businessId,
      title: values.title,
      amount: Number(values.amount),
      quantity: normalizedQuantity,
      productId: normalizedProductId,
      category: values.category,
      date: values.date,
      note: values.note,
      paymentMethod: values.paymentMethod,
      type: values.type,
      createdAt: new Date().toISOString(),
    });

    if (values.type === "income" && normalizedProductId) {
      const product = products.find((item) => item.id === normalizedProductId);
      if (product?.id) {
        await productRepository.update(product.id, {
          soldCount: product.soldCount + normalizedQuantity,
          updatedAt: new Date().toISOString(),
        });
      }
    }

    form.reset({
      ...values,
      title: "",
      note: "",
      amount: 20000,
      quantity: 1,
      productId: undefined,
    });

    transactionInputRef.current?.focus();
  };

  const addQuickTransaction = async (type: "income" | "expense", amount: number, title: string) => {
    if (!businessId) return;
    await transactionRepository.add({
      businessId,
      title,
      amount,
      quantity: 1,
      type,
      category: type === "income" ? "Penjualan" : "Operasional",
      date: new Date().toISOString(),
      paymentMethod: "cash",
      createdAt: new Date().toISOString(),
    });
    setActiveTab("dashboard");
  };

  const addQuickProductSale = async (productId: number, quantity: number) => {
    if (!businessId) return;

    const product = products.find((item) => item.id === productId);
    if (!product?.id) return;

    await transactionRepository.add({
      businessId,
      title: `Jual ${product.name}`,
      amount: product.price * quantity,
      quantity,
      productId: product.id,
      type: "income",
      category: "Penjualan",
      date: new Date().toISOString(),
      paymentMethod: "cash",
      createdAt: new Date().toISOString(),
    });

    await productRepository.update(product.id, {
      soldCount: product.soldCount + quantity,
      updatedAt: new Date().toISOString(),
    });
  };

  const startVoiceInput = () => {
    const recognition = getSpeechRecognition();
    if (!recognition) {
      alert("Browser belum mendukung voice input.");
      return;
    }

    recognition.lang = "id-ID";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setVoiceListening(true);
    recognition.onend = () => setVoiceListening(false);
    recognition.onerror = () => setVoiceListening(false);
    recognition.onresult = (event) => {
      const text = event.results[0][0].transcript;
      const parsed = parseVoiceTransaction(text);
      form.setValue("type", parsed.type);
      form.setValue("title", parsed.title);
      form.setValue("amount", parsed.amount);
      form.setValue("category", parsed.category);
      setActiveTab("transactions");
      transactionInputRef.current?.focus();
    };

    recognition.start();
  };

  const addProduct = async () => {
    if (!businessId || !newProductName.trim()) return;
    await productRepository.add({
      businessId,
      name: newProductName,
      category: "Barang Dijual",
      price: newProductPrice,
      soldCount: 0,
      updatedAt: new Date().toISOString(),
    });
    setNewProductName("");
    setNewProductPrice(12000);
  };

  const addDebt = async (kind: "customer" | "supplier") => {
    if (!businessId || !newDebtName.trim()) return;
    await debtRepository.add({
      businessId,
      kind,
      name: newDebtName,
      amount: newDebtAmount,
      dueDate: new Date().toISOString(),
      paidAmount: 0,
      status: "open",
      createdAt: new Date().toISOString(),
    });
    setNewDebtName("");
    setNewDebtAmount(50000);
  };

  const addDebtPayment = async (debtId: number) => {
    await debtRepository.addPayment({
      debtId,
      amount: 5000,
      paidAt: new Date().toISOString(),
      note: "Pembayaran cepat",
    });
  };

  const addBusinessProfile = async () => {
    const name = newBusinessName.trim();
    if (!name) return;

    const id = `biz-${Date.now()}`;
    const now = new Date().toISOString();

    await businessRepository.create({
      id,
      name,
      type: "UMKM",
      createdAt: now,
      isActive: false,
    });
    await businessRepository.setActive(id);
    setNewBusinessName("");
  };

  const onScanReceipt = async (file: File) => {
    setIsScanning(true);
    setScannerMessage("Memproses OCR...");
    try {
      const extraction = await extractReceiptData(file);
      form.setValue("type", "expense");
      form.setValue("title", extraction.title);
      form.setValue("amount", extraction.amount);
      form.setValue("category", extraction.category);
      form.setValue("note", extraction.note);
      setOcrPreview(extraction.rawText?.slice(0, 180) ?? "");
      setScannerMessage(
        `Kategori ${extraction.category} (confidence ${Math.round(extraction.categoryConfidence * 100)}%).`,
      );
      setActiveTab("transactions");
    } finally {
      setIsScanning(false);
    }
  };

  const handleInstallApp = async () => {
    if (!installPromptEvent) {
      setInstallMessage("Install prompt belum tersedia. Coba buka lewat browser mobile dan refresh.");
      return;
    }

    await installPromptEvent.prompt();
    const result = await installPromptEvent.userChoice;
    setInstallMessage(
      result.outcome === "accepted"
        ? "Install disetujui. Aplikasi siap dipakai seperti app native."
        : "Install dibatalkan. Kamu masih bisa pakai versi web.",
    );
    setInstallPromptEvent(null);
  };

  const startEditTransaction = (id: number) => {
    const tx = transactions.find((item) => item.id === id);
    if (!tx) return;

    form.setValue("type", tx.type);
    form.setValue("title", tx.title);
    form.setValue("amount", tx.amount);
    form.setValue("category", tx.category);
    form.setValue("date", tx.date);
    form.setValue("paymentMethod", tx.paymentMethod);
    form.setValue("note", tx.note ?? "");
    setActiveTab("transactions");
    requestAnimationFrame(() => transactionInputRef.current?.focus());
  };

  const removeTransaction = async (id: number) => {
    await transactionRepository.remove(id);
  };

  const reportRows = transactions.slice(0, 50).map((item) => ({
    date: new Date(item.date).toLocaleDateString("id-ID"),
    title: item.title,
    type: item.type,
    amount: item.amount,
  }));

  return (
    <div className="relative mx-auto min-h-screen w-full max-w-3xl px-4 pb-28 pt-6">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-[radial-gradient(circle_at_top,rgba(14,165,233,0.23),transparent_65%)]" />

      <header className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">UMKM Assistant</p>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">{activeBusiness?.name ?? "Bisnis Saya"}</h1>
          <div className="mt-1 flex items-center gap-2 text-[11px]">
            {!isOnline ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-orange-700 dark:bg-orange-950 dark:text-orange-200">
                <WifiOff className="h-3 w-3" /> Offline mode
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200">
                Online
              </span>
            )}
            {installMessage ? <span className="text-slate-500 dark:text-slate-300">{installMessage}</span> : null}
          </div>
          <div className="mt-1 flex items-center gap-2">
            <select
              title="Pilih bisnis aktif"
              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              value={activeBusiness?.id ?? ""}
              onChange={(event) => {
                const id = event.target.value;
                if (id) {
                  void businessRepository.setActive(id);
                }
              }}
            >
              {businesses.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <Input
              className="h-8 rounded-lg px-2 text-xs"
              placeholder="Tambah bisnis"
              value={newBusinessName}
              onChange={(event) => setNewBusinessName(event.target.value)}
            />
            <Button type="button" className="h-8 rounded-lg px-2 text-xs" onClick={() => void addBusinessProfile()}>
              +
            </Button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="icon" onClick={() => void handleInstallApp()} className="h-11 w-11 rounded-2xl">
            <Download className="h-4 w-4" />
          </Button>
          <Button type="button" variant="outline" size="icon" onClick={startVoiceInput} className="h-11 w-11 rounded-2xl">
            {voiceListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </Button>
          <Button type="button" variant="outline" size="icon" onClick={toggleDarkMode} className="h-11 w-11 rounded-2xl">
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
      </header>

      <AnimatePresence mode="wait">
        <motion.section
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="space-y-4"
        >
          {!businessId ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-48 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : null}

          {activeTab === "dashboard" && businessId ? (
            <>
              <div className="grid grid-cols-3 gap-3">
                <Card>
                  <CardTitle>Pemasukan</CardTitle>
                  <CardValue>{formatIDR(summary.todayIncome)}</CardValue>
                </Card>
                <Card>
                  <CardTitle>Pengeluaran</CardTitle>
                  <CardValue>{formatIDR(summary.todayExpense)}</CardValue>
                </Card>
                <Card>
                  <CardTitle>Profit</CardTitle>
                  <CardValue>{formatIDR(summary.todayProfit)}</CardValue>
                </Card>
              </div>

              <Card className="h-56">
                <div className="mb-3 flex items-center justify-between">
                  <CardTitle>Tren 7 Hari</CardTitle>
                  <Badge variant="info">Realtime</Badge>
                </div>
                <ResponsiveContainer width="100%" height="85%">
                  <LineChart data={chart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
                    <XAxis dataKey="date" fontSize={11} />
                    <YAxis hide />
                    <Tooltip />
                    <Line type="monotone" dataKey="income" stroke="#0ea5e9" strokeWidth={2.5} dot={false} />
                    <Line type="monotone" dataKey="expense" stroke="#f97316" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </Card>

              <Card>
                <div className="mb-2 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-sky-600" />
                  <CardTitle>Insight AI Lokal</CardTitle>
                </div>
                <div className="space-y-2">
                  {insights.slice(0, 3).map((insight, idx) => (
                    <div key={`${insight.title}-${idx}`} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{insight.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{insight.description}</p>
                    </div>
                  ))}
                </div>
              </Card>

              <Card>
                <CardTitle>Skor Kesehatan Bisnis</CardTitle>
                <div className="mt-3 flex items-center justify-between">
                  <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">{health.score}</p>
                  <Badge variant={health.grade === "A" ? "success" : health.grade === "D" ? "warning" : "info"}>Grade {health.grade}</Badge>
                </div>
                <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {health.tips.map((tip, idx) => (
                    <li key={idx}>• {tip}</li>
                  ))}
                </ul>
              </Card>

              <div className="grid grid-cols-2 gap-3">
                <Card>
                  <CardTitle>Produk Terlaris</CardTitle>
                  <div className="mt-2 space-y-2 text-xs">
                    {bestProducts.length ? (
                      bestProducts.slice(0, 3).map((item) => (
                        <div key={item.id} className="flex justify-between text-slate-600 dark:text-slate-300">
                          <span>{item.name}</span>
                          <span>{item.soldCount}x</span>
                        </div>
                      ))
                    ) : (
                      <EmptyState title="Belum ada data" description="Tambahkan transaksi penjualan" />
                    )}
                  </div>
                </Card>
                <Card>
                  <CardTitle>Rekap Barang Terjual</CardTitle>
                  <div className="mt-2 space-y-2 text-xs">
                    <p className="text-slate-500">Total item terjual</p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                      {products.reduce((acc, item) => acc + item.soldCount, 0)}
                    </p>
                    <p className="text-slate-500">Dari {products.length} barang dijual</p>
                  </div>
                </Card>
              </div>
            </>
          ) : null}

          {activeTab === "transactions" && businessId ? (
            <Card>
              <div className="mb-3 flex items-center justify-between">
                <CardTitle>Catat Transaksi Cepat</CardTitle>
                <Badge variant="success">Auto-save</Badge>
              </div>

              <div className="mb-3 grid grid-cols-2 gap-2">
                <Button type="button" className="h-11 rounded-xl" onClick={() => void addQuickTransaction("income", 20000, "Jual cepat")}>+ Jual 20rb</Button>
                <Button type="button" variant="secondary" className="h-11 rounded-xl" onClick={() => void addQuickTransaction("expense", 50000, "Beli bahan baku")}>- Beli bahan 50rb</Button>
              </div>

              <div className="mb-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
                <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">Barang Dijual (tap untuk catat penjualan)</p>
                <div className="grid grid-cols-2 gap-2">
                  {products.slice(0, 6).map((product) => (
                    <Button
                      key={product.id}
                      type="button"
                      variant="outline"
                      className="h-10 justify-between rounded-xl text-xs"
                      onClick={() => product.id && void addQuickProductSale(product.id, 1)}
                    >
                      <span className="truncate">{product.name}</span>
                      <span>{formatIDR(product.price)}</span>
                    </Button>
                  ))}
                </div>
                {!products.length ? <p className="mt-2 text-xs text-slate-500">Belum ada barang dijual. Tambah di tab Barang.</p> : null}
              </div>

              <form className="space-y-2" onSubmit={form.handleSubmit(onSubmit)}>
                <Input placeholder="Contoh: jual kopi" {...titleRegister} ref={(el) => {
                  titleRegister.ref(el);
                  transactionInputRef.current = el;
                }} />
                <div className="grid grid-cols-2 gap-2">
                  <Input type="number" placeholder="Jumlah uang" {...form.register("amount")} />
                  <Input type="number" placeholder="Qty" {...form.register("quantity")} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    title="Pilih barang dijual"
                    className="h-12 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                    value={watchedProductId === undefined || watchedProductId === null || watchedProductId === "" ? "" : String(watchedProductId)}
                    onChange={(event) => {
                      const val = event.target.value;
                      if (!val) {
                        form.setValue("productId", undefined);
                        return;
                      }
                      const selectedId = Number(val);
                      const selected = products.find((item) => item.id === selectedId);
                      form.setValue("productId", selectedId);
                      if (selected) {
                        const qty = Number(form.getValues("quantity") || 1);
                        form.setValue("title", `Jual ${selected.name}`);
                        form.setValue("type", "income");
                        form.setValue("category", "Penjualan");
                        form.setValue("amount", selected.price * qty);
                      }
                    }}
                  >
                    <option value="">Pilih barang dijual</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>{product.name}</option>
                    ))}
                  </select>
                  <Input placeholder="Kategori" {...form.register("category")} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    title="Tipe transaksi"
                    className="h-12 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                    {...form.register("type")}
                  >
                    <option value="income">Pemasukan</option>
                    <option value="expense">Pengeluaran</option>
                  </select>
                  <Input type="datetime-local" {...form.register("date")} />
                </div>
                <div className="grid grid-cols-1 gap-2">
                  <select title="Metode pembayaran" className="h-12 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900" {...form.register("paymentMethod")}>
                    {paymentMethods.map((method) => (
                      <option key={method} value={method}>{method.toUpperCase()}</option>
                    ))}
                  </select>
                </div>
                <Textarea placeholder="Catatan (opsional)" {...form.register("note")} />
                <Button className="h-12 w-full rounded-xl">Simpan Sekarang</Button>
              </form>

              <div className="mt-4 space-y-2">
                {transactions.slice(0, 6).map((tx) => (
                  <div key={tx.id} className="relative overflow-hidden rounded-xl bg-slate-100/80 dark:bg-slate-900">
                    <div className="absolute inset-y-0 left-0 flex items-center gap-2 px-3">
                      <button
                        type="button"
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-sky-600 px-2 text-xs font-semibold text-white"
                        onClick={() => tx.id && startEditTransaction(tx.id)}
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                    </div>
                    <div className="absolute inset-y-0 right-0 flex items-center gap-2 px-3">
                      <button
                        type="button"
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-rose-600 px-2 text-xs font-semibold text-white"
                        onClick={() => tx.id && void removeTransaction(tx.id)}
                      >
                        <Trash2 className="h-3 w-3" /> Hapus
                      </button>
                    </div>
                    <motion.div
                      drag="x"
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.25}
                      onDragEnd={(_, info) => {
                        if (!tx.id) return;
                        if (info.offset.x > 90) {
                          startEditTransaction(tx.id);
                        }
                        if (info.offset.x < -90) {
                          void removeTransaction(tx.id);
                        }
                      }}
                      className="relative z-10 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm dark:bg-slate-900"
                    >
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-100">{tx.title}</p>
                        <p className="text-xs text-slate-500">{new Date(tx.date).toLocaleString("id-ID")} • Qty {tx.quantity ?? 1}</p>
                      </div>
                      <p className={cn("font-semibold", tx.type === "income" ? "text-emerald-600" : "text-orange-500")}>
                        {tx.type === "income" ? "+" : "-"} {formatIDR(tx.amount)}
                      </p>
                    </motion.div>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}

          {activeTab === "products" && businessId ? (
            <Card>
              <CardTitle>Barang Dijual</CardTitle>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Input placeholder="Nama barang/menu" value={newProductName} onChange={(e) => setNewProductName(e.target.value)} />
                <Input type="number" placeholder="Harga jual" value={newProductPrice} onChange={(e) => setNewProductPrice(Number(e.target.value))} />
              </div>
              <Button className="mt-2 h-11 w-full rounded-xl" onClick={() => void addProduct()}>Tambah Barang</Button>

              <div className="mt-4 space-y-2">
                {products.length ? (
                  products.map((item) => (
                    <div key={item.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-3 dark:bg-slate-900">
                      <div>
                        <p className="text-sm font-semibold">{item.name}</p>
                        <p className="text-xs text-slate-500">{formatIDR(item.price)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="success">Terjual {item.soldCount}</Badge>
                      </div>
                    </div>
                  ))
                ) : (
                  <EmptyState title="Belum ada barang" description="Tambah barang/menu yang dijual agar penjualan bisa direkap otomatis" />
                )}
              </div>
            </Card>
          ) : null}

          {activeTab === "debts" && businessId ? (
            <Card>
              <CardTitle>Hutang & Piutang</CardTitle>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Input placeholder="Nama customer/supplier" value={newDebtName} onChange={(e) => setNewDebtName(e.target.value)} />
                <Input type="number" value={newDebtAmount} onChange={(e) => setNewDebtAmount(Number(e.target.value))} />
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Button className="h-11 rounded-xl" onClick={() => void addDebt("customer")}>+ Piutang</Button>
                <Button variant="secondary" className="h-11 rounded-xl" onClick={() => void addDebt("supplier")}>+ Hutang</Button>
              </div>

              <div className="mt-4 space-y-2">
                {debts.length ? (
                  debts.map((item) => (
                    <div key={item.id} className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-900">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold">{item.name}</p>
                        <Badge variant={item.status === "paid" ? "success" : "warning"}>{item.kind === "customer" ? "Piutang" : "Hutang"}</Badge>
                      </div>
                      <p className="text-xs text-slate-500">Sisa: {formatIDR(item.amount - item.paidAmount)}</p>
                      {item.id ? (
                        <Button
                          type="button"
                          variant="outline"
                          className="mt-2 h-8 rounded-lg text-xs"
                          onClick={() => void addDebtPayment(item.id!)}
                        >
                          Bayar Cepat 5rb
                        </Button>
                      ) : null}
                    </div>
                  ))
                ) : (
                  <EmptyState title="Belum ada catatan hutang" description="Catat hutang supplier atau piutang pelanggan" />
                )}
              </div>
            </Card>
          ) : null}

          {activeTab === "scanner" && businessId ? (
            <Card>
              <CardTitle>Receipt Scanner (OCR)</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Upload foto struk, sistem bantu isi transaksi otomatis.</p>
              <label className="mt-3 flex h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 text-slate-500 dark:border-slate-700">
                <Upload className="mb-2 h-5 w-5" />
                <span className="text-sm">{isScanning ? "Memproses..." : "Pilih Foto Struk"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) {
                      void onScanReceipt(file);
                    }
                  }}
                />
              </label>
              {scannerMessage ? <p className="mt-2 text-xs text-slate-500">{scannerMessage}</p> : null}
              {ocrPreview ? (
                <div className="mt-2 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                  <p className="mb-1 font-semibold">Preview OCR</p>
                  <p>{ocrPreview}</p>
                </div>
              ) : null}
            </Card>
          ) : null}

          {activeTab === "reports" && businessId ? (
            <Card>
              <CardTitle>Laporan Pintar</CardTitle>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button className="h-11 rounded-xl" onClick={() => exportReportPdf(reportRows)}>Export PDF</Button>
                <Button variant="secondary" className="h-11 rounded-xl" onClick={() => exportReportExcel(reportRows)}>Export Excel</Button>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
                  <p className="text-slate-500">Mingguan</p>
                  <p className="text-base font-semibold">{formatIDR(summary.weeklyIncome - summary.weeklyExpense)}</p>
                  <p className="text-[11px] text-emerald-600"><TrendingUp className="mr-1 inline h-3 w-3" />Profit bersih</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
                  <p className="text-slate-500">Bulanan</p>
                  <p className="text-base font-semibold">{formatIDR(summary.monthlyIncome - summary.monthlyExpense)}</p>
                  <p className="text-[11px] text-orange-500"><TrendingDown className="mr-1 inline h-3 w-3" />Pantau biaya</p>
                </div>
              </div>
            </Card>
          ) : null}

          {activeTab === "backup" && businessId ? (
            <Card>
              <CardTitle>Backup & Restore</CardTitle>
              <div className="mt-3 space-y-2">
                <Button className="h-11 w-full rounded-xl" onClick={() => void exportLocalBackup()}>Export JSON Backup</Button>
                <label className="flex h-11 cursor-pointer items-center justify-center rounded-xl border border-slate-300 text-sm font-medium dark:border-slate-700">
                  Import JSON Backup
                  <input
                    className="hidden"
                    type="file"
                    accept="application/json"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      void importLocalBackup(file).then(() => setBackupMessage("Backup berhasil dipulihkan."));
                    }}
                  />
                </label>
                <Button
                  variant="secondary"
                  className="h-11 w-full rounded-xl"
                  onClick={() =>
                    void uploadBackupToSupabaseStorage().then((res) => setBackupMessage(res.message))
                  }
                >
                  Sync ke Supabase Storage
                </Button>
                <Button
                  variant="secondary"
                  className="h-11 w-full rounded-xl"
                  onClick={() =>
                    void uploadBackupToGoogleDrive().then((res) => setBackupMessage(res.message))
                  }
                >
                  Sync ke Google Drive (Opsional)
                </Button>
                {backupMessage ? <p className="text-xs text-slate-500">{backupMessage}</p> : null}
              </div>
            </Card>
          ) : null}
        </motion.section>
      </AnimatePresence>

      <button
        type="button"
        title="Catat transaksi"
        aria-label="Catat transaksi"
        className="fixed bottom-24 right-4 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full bg-sky-600 text-white shadow-lg shadow-sky-600/40"
        onClick={() => {
          setActiveTab("transactions");
          requestAnimationFrame(() => transactionInputRef.current?.focus());
        }}
      >
        <Plus className="h-5 w-5" />
      </button>

      <BottomNav activeTab={activeTab} onChange={setActiveTab} />
    </div>
  );
}
