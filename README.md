# UMKM Assistant (Local-First, Anti Ribet)

Aplikasi web mobile-first untuk UMKM Indonesia.

Goals:
- super simple
- anti ribet
- local-first + offline-first
- one-click interaction
- no mandatory login
- deploy-ready di Vercel

Stack:
- Next.js 15 App Router + TypeScript
- Tailwind CSS + shadcn/ui style components
- Zustand
- Dexie.js (IndexedDB)
- Framer Motion
- React Hook Form + Zod
- Recharts
- next-pwa

## Fitur Utama

1. Transaksi cepat pemasukan/pengeluaran dengan preset dan voice input.
2. Dashboard harian: income, expense, profit, chart 7 hari.
3. Insight AI lokal berbasis rule engine (tanpa API mahal).
4. Manajemen stok sederhana + low stock warning.
5. Hutang/piutang customer & supplier + pembayaran cepat.
6. Receipt scanner dengan OCR lokal (Tesseract.js) + confidence kategori.
7. Laporan otomatis + export PDF/Excel.
8. PWA installable + service worker offline.
9. Backup/restore JSON lokal + optional sync Supabase Storage.
10. Multi-business profile switching.
11. Financial health score + tips perbaikan.

## Arsitektur

```text
src/
	app/
	components/
	features/
	database/
	repositories/
	services/
	stores/
	hooks/
	ai/
	analytics/
	backup/
	utils/
	lib/
	types/
```

Data model Dexie:
- transactions
- products
- stock_logs
- debts
- debt_payments
- reports
- settings
- business_profiles
- insights

## Jalankan Lokal

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Quality Check

```bash
npm run lint
npm run build
```

## Deploy ke Vercel

1. Push repository ke Git provider.
2. Import project ke Vercel.
3. Build command: `npm run build`.
4. Output: default Next.js output.

Karena local-first, aplikasi tetap berjalan tanpa backend.

## Catatan Implementasi

- OCR memakai Tesseract.js di sisi client. Jika OCR worker gagal, sistem fallback ke parser filename.
- Voice input memakai Web Speech API browser.
- Google Drive backup masih placeholder.
- Supabase backup aktif bila env berikut diisi:
	- NEXT_PUBLIC_SUPABASE_URL
	- NEXT_PUBLIC_SUPABASE_ANON_KEY
	- NEXT_PUBLIC_SUPABASE_BACKUP_BUCKET (optional, default: backups)
- Google Drive backup aktif bila env berikut diisi:
	- NEXT_PUBLIC_GOOGLE_CLIENT_ID
- Untuk Google OAuth, daftarkan Authorized JavaScript origins sesuai domain app (localhost dan domain produksi).
- Service worker di-generate otomatis oleh `next-pwa` saat build.
