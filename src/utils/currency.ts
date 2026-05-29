export const formatIDR = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

export const startOfDateKey = (date = new Date()) =>
  date.toISOString().slice(0, 10);
