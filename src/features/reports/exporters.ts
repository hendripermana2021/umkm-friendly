import { formatIDR } from "@/utils/currency";

interface ReportRow {
  date: string;
  title: string;
  type: string;
  amount: number;
}

export const exportReportPdf = async (rows: ReportRow[]) => {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF();
  doc.setFontSize(14);
  doc.text("Laporan UMKM", 14, 18);

  autoTable(doc, {
    startY: 24,
    head: [["Tanggal", "Transaksi", "Tipe", "Jumlah"]],
    body: rows.map((item) => [item.date, item.title, item.type, formatIDR(item.amount)]),
  });

  doc.save(`laporan-umkm-${new Date().toISOString().slice(0, 10)}.pdf`);
};

export const exportReportExcel = async (rows: ReportRow[]) => {
  const XLSX = await import("xlsx");

  const ws = XLSX.utils.json_to_sheet(
    rows.map((row) => ({
      Tanggal: row.date,
      Transaksi: row.title,
      Tipe: row.type,
      Jumlah: row.amount,
    })),
  );
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Laporan");
  XLSX.writeFile(wb, `laporan-umkm-${new Date().toISOString().slice(0, 10)}.xlsx`);
};
