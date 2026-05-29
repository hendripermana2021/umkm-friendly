export const stockStatusLabel = (stock: number, minStock: number) => {
  if (stock <= minStock) return "Stok menipis";
  if (stock <= minStock * 2) return "Stok aman tipis";
  return "Stok aman";
};
