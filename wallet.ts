import type { Row } from "./model.ts";

export const denominations = [
  { id: "pp", name: "Платиновые", rate: 1000, unit: "пм" },
  { id: "gp", name: "Золотые", rate: 100, unit: "зм" },
  { id: "ep", name: "Электрум", rate: 50, unit: "эм" },
  { id: "sp", name: "Серебряные", rate: 10, unit: "см" },
  { id: "cp", name: "Медные", rate: 1, unit: "мм" },
] as const;

export function walletRows(coins: Row[]) {
  const rows = denominations.map(({ id, name }) => {
    const existing = coins.find((c) => c.id === id);
    return {
      ...existing,
      id,
      name: existing?.name || name,
      quantity: existing?.quantity ?? 0,
    };
  });
  return [
    ...rows,
    ...coins.filter((c) => !denominations.some((d) => d.id === c.id)),
  ];
}

export function balanceInCopper(coins: Row[]) {
  let total = 0;
  for (const c of coins) {
    const rate = denominations.find((d) => d.id === c.id)?.rate;
    if (!rate) continue;
    const n = Number(c.quantity ?? 0);
    if (!Number.isSafeInteger(n) || n < 0) return null;
    total += n * rate;
    if (!Number.isSafeInteger(total)) return null;
  }
  return total;
}

export function formatGold(total: number | null) {
  if (total == null) return "—";
  const whole = Math.floor(total / 100).toLocaleString("ru-RU");
  const fraction = total % 100;
  return fraction ? whole + "," + String(fraction).padStart(2, "0") : whole;
}
