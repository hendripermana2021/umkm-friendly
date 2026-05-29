import { db } from "@/database/db";

const fileName = (prefix: string) => `${prefix}-${new Date().toISOString().slice(0, 10)}.json`;
const GOOGLE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const GOOGLE_GSI_SCRIPT_ID = "google-gsi-script";

const buildPayload = async () => ({
  transactions: await db.transactions.toArray(),
  products: await db.products.toArray(),
  stock_logs: await db.stock_logs.toArray(),
  debts: await db.debts.toArray(),
  debt_payments: await db.debt_payments.toArray(),
  reports: await db.reports.toArray(),
  settings: await db.settings.toArray(),
  business_profiles: await db.business_profiles.toArray(),
  insights: await db.insights.toArray(),
  exportedAt: new Date().toISOString(),
  version: 1,
});

const ensureGoogleScript = async () => {
  if (typeof window === "undefined") {
    throw new Error("Google Drive backup hanya tersedia di browser.");
  }

  if (window.google?.accounts?.oauth2?.initTokenClient) {
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(GOOGLE_GSI_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Gagal memuat Google Identity script.")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.id = GOOGLE_GSI_SCRIPT_ID;
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Gagal memuat Google Identity script."));
    document.head.appendChild(script);
  });
};

const requestGoogleAccessToken = async (clientId: string) => {
  await ensureGoogleScript();

  return new Promise<string>((resolve, reject) => {
    const tokenClient = window.google?.accounts?.oauth2?.initTokenClient({
      client_id: clientId,
      scope: GOOGLE_SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(new Error(response.error_description ?? response.error ?? "Gagal mengambil token Google."));
          return;
        }
        resolve(response.access_token);
      },
      error_callback: () => reject(new Error("Autentikasi Google dibatalkan atau gagal.")),
    });

    if (!tokenClient) {
      reject(new Error("Google token client tidak tersedia."));
      return;
    }

    tokenClient.requestAccessToken({ prompt: "consent" });
  });
};

export const exportLocalBackup = async () => {
  const payload = await buildPayload();

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName("umkm-backup");
  link.click();
  URL.revokeObjectURL(url);
};

export const importLocalBackup = async (file: File) => {
  const content = await file.text();
  const data = JSON.parse(content);

  await db.transaction("rw", db.tables, async () => {
    await Promise.all(db.tables.map((table) => table.clear()));

    if (Array.isArray(data.transactions)) await db.transactions.bulkAdd(data.transactions);
    if (Array.isArray(data.products)) await db.products.bulkAdd(data.products);
    if (Array.isArray(data.stock_logs)) await db.stock_logs.bulkAdd(data.stock_logs);
    if (Array.isArray(data.debts)) await db.debts.bulkAdd(data.debts);
    if (Array.isArray(data.debt_payments)) await db.debt_payments.bulkAdd(data.debt_payments);
    if (Array.isArray(data.reports)) await db.reports.bulkAdd(data.reports);
    if (Array.isArray(data.settings)) await db.settings.bulkAdd(data.settings);
    if (Array.isArray(data.business_profiles)) await db.business_profiles.bulkPut(data.business_profiles);
    if (Array.isArray(data.insights)) await db.insights.bulkAdd(data.insights);
  });
};

export const uploadBackupToSupabaseStorage = async () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const bucket = process.env.NEXT_PUBLIC_SUPABASE_BACKUP_BUCKET ?? "backups";

  if (!supabaseUrl || !supabaseAnonKey) {
    return {
      ok: false,
      message: "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    };
  }

  const [{ createClient }, payload] = await Promise.all([
    import("@supabase/supabase-js"),
    buildPayload(),
  ]);
  const supabase = createClient(supabaseUrl, supabaseAnonKey);
  const path = `umkm/${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  const content = JSON.stringify(payload, null, 2);

  const { error } = await supabase.storage.from(bucket).upload(path, content, {
    upsert: true,
    contentType: "application/json",
  });

  if (error) {
    return {
      ok: false,
      message: `Gagal upload Supabase: ${error.message}`,
    };
  }

  return {
    ok: true,
    message: `Backup tersimpan ke Supabase bucket ${bucket} (${path}).`,
  };
};

export const uploadBackupToGoogleDrive = async () => {
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  if (!googleClientId) {
    return {
      ok: false,
      message: "Google Drive belum dikonfigurasi. Isi NEXT_PUBLIC_GOOGLE_CLIENT_ID.",
    };
  }

  try {
    const [accessToken, payload] = await Promise.all([
      requestGoogleAccessToken(googleClientId),
      buildPayload(),
    ]);

    const filename = fileName("umkm-backup");
    const metadata = {
      name: filename,
      mimeType: "application/json",
      description: "UMKM Assistant local backup",
    };

    const formData = new FormData();
    formData.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
    formData.append("file", new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));

    const response = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      return {
        ok: false,
        message: `Gagal upload Google Drive: ${errorText || response.statusText}`,
      };
    }

    const data = (await response.json()) as { id?: string; name?: string };
    return {
      ok: true,
      message: `Backup tersimpan ke Google Drive sebagai ${data.name ?? filename} (id: ${data.id ?? "n/a"}).`,
    };
  } catch (error) {
    return {
      ok: false,
      message: `Gagal upload Google Drive: ${error instanceof Error ? error.message : "unknown error"}`,
    };
  }

};
