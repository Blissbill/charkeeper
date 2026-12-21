import type { Sheet, Row } from "./model.ts";

export const denominations = [
  { id: "pp", name: "Платиновые", rate: 1000, unit: "пм" },
  { id: "gp", name: "Золотые", rate: 100, unit: "зм" },
  { id: "ep", name: "Электрум", rate: 50, unit: "эм" },
  { id: "sp", name: "Серебряные", rate: 10, unit: "см" },
  { id: "cp", name: "Медные", rate: 1, unit: "мм" },
] as const;

export type CurrencyMode = NonNullable<Sheet["currencyMode"]>;
export const defaultMode: CurrencyMode = "silver1000";
export function coinRate(id: string, mode: CurrencyMode) {
  if (mode === "standard") return denominations.find((d) => d.id === id)?.rate;
  return id === "gp" ? 1000 : id === "sp" ? 1 : undefined;
}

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

export function balanceInUnits(coins: Row[], mode: CurrencyMode) {
  let total = 0;
  for (const c of coins) {
    const rate = coinRate(c.id, mode);
    if (!rate) continue;
    const n = Number(c.quantity ?? 0);
    if (!Number.isSafeInteger(n) || n < 0) return null;
    total += n * rate;
    if (!Number.isSafeInteger(total)) return null;
  }
  return total;
}

export function formatGold(total: number | null, mode: CurrencyMode) {
  if (total == null) return "—";
  const scale = mode === "standard" ? 100 : 1000;
  const whole = Math.floor(total / scale).toLocaleString("ru-RU");
  const fraction = String(total % scale)
    .padStart(mode === "standard" ? 2 : 3, "0")
    .replace(/0+$/, "");
  return fraction ? whole + "," + fraction : whole;
}
