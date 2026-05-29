import { type TransactionType } from "@/types/domain";

const WORD_NUMBERS: Record<string, number> = {
  nol: 0,
  satu: 1,
  dua: 2,
  tiga: 3,
  empat: 4,
  lima: 5,
  enam: 6,
  tujuh: 7,
  delapan: 8,
  sembilan: 9,
  sepuluh: 10,
};

const amountFromText = (input: string): number => {
  const normalized = input.toLowerCase();
  const direct = normalized.match(/(\d+[\d.]*)/);
  if (direct) {
    const base = Number(direct[1].replaceAll(".", ""));
    if (normalized.includes("juta")) return base * 1_000_000;
    if (normalized.includes("ribu")) return base * 1_000;
    return base;
  }

  let total = 0;
  for (const [word, num] of Object.entries(WORD_NUMBERS)) {
    if (normalized.includes(word)) {
      total = num;
      break;
    }
  }

  if (normalized.includes("juta")) return total * 1_000_000;
  if (normalized.includes("ribu")) return total * 1_000;
  return total;
};

export const parseVoiceTransaction = (text: string) => {
  const normalized = text.toLowerCase().trim();
  const type: TransactionType = normalized.startsWith("jual") ? "income" : "expense";
  const amount = amountFromText(normalized);

  const title = normalized
    .replace(/jual|beli/, "")
    .replace(/\d+[\d.]*/g, "")
    .replace(/ribu|juta|rupiah/g, "")
    .trim();

  return {
    type,
    amount,
    title: title || (type === "income" ? "Penjualan" : "Pembelian"),
    category: type === "income" ? "Penjualan" : "Operasional",
  };
};

export const getSpeechRecognition = () => {
  if (typeof window === "undefined") return null;
  const SpeechRecognitionApi = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognitionApi) return null;

  return new SpeechRecognitionApi();
};
