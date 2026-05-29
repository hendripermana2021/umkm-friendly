export interface ReceiptExtraction {
  title: string;
  amount: number;
  category: string;
  categoryConfidence: number;
  note: string;
  rawText?: string;
}

const categoryRules: Array<{ category: string; keywords: string[] }> = [
  { category: "Bahan Baku", keywords: ["gula", "tepung", "minyak", "kopi", "susu", "beras"] },
  { category: "Operasional", keywords: ["listrik", "air", "gas", "sewa", "internet", "transport"] },
  { category: "Perlengkapan", keywords: ["gelas", "sedotan", "kemasan", "tissue", "plastik"] },
];

const extractAmountFromText = (text: string) => {
  const amountCandidates = [
    ...text.matchAll(/(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+)/gi),
    ...text.matchAll(/total\s*[:=]?\s*(\d{3,})/gi),
  ].map((match) => Number(match[1].replace(/[.,]/g, "")));

  if (!amountCandidates.length) {
    return 0;
  }

  return Math.max(...amountCandidates);
};

const detectCategory = (text: string) => {
  const normalized = text.toLowerCase();
  let best = { category: "Operasional", score: 0 };

  for (const rule of categoryRules) {
    const score = rule.keywords.reduce((acc, keyword) => (normalized.includes(keyword) ? acc + 1 : acc), 0);
    if (score > best.score) {
      best = { category: rule.category, score };
    }
  }

  const confidence = Math.min(0.98, best.score === 0 ? 0.45 : 0.55 + best.score * 0.15);
  return { category: best.category, confidence };
};

export const extractReceiptData = async (file: File): Promise<ReceiptExtraction> => {
  const fallbackRaw = file.name.toLowerCase();

  try {
    const { recognize } = await import("tesseract.js");
    const result = await recognize(file, "ind+eng", {
      logger: () => undefined,
    });

    const text = result.data.text.replace(/\s+/g, " ").trim();
    const amount = extractAmountFromText(text);
    const category = detectCategory(text);

    return {
      title: "Belanja dari struk",
      amount,
      category: category.category,
      categoryConfidence: category.confidence,
      note: `OCR selesai. Keyakinan kategori ${Math.round(category.confidence * 100)}%.`,
      rawText: text,
    };
  } catch {
    const amountMatch = fallbackRaw.match(/(\d{2,})/);
    const amount = amountMatch ? Number(amountMatch[1]) : 0;
    const category = detectCategory(fallbackRaw);

    return {
      title: "Belanja dari struk",
      amount,
      category: category.category,
      categoryConfidence: category.confidence,
      note: "OCR fallback aktif. Pastikan browser mengizinkan worker OCR.",
      rawText: fallbackRaw,
    };
  }
};
