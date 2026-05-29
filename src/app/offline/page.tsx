export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
      <h1 className="text-2xl font-bold">Kamu sedang offline</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        Tenang, aplikasi tetap bisa dipakai. Data akan tetap tersimpan lokal di perangkat.
      </p>
    </main>
  );
}
