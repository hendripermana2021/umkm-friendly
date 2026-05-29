export const debtRemaining = (amount: number, paidAmount: number) => Math.max(amount - paidAmount, 0);
