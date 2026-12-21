import { applyWearDefaults } from "./wear.ts";
import { row, type Row } from "./model.ts";
export type Entry = {
  id: string;
  name: string;
  en: string;
  category: string;
  rarity?: string;
  properties: string;
  text: string;
  summary?: string;
  container?: boolean;
  contents?: [string, number][];
  gearType?: string;
  armorBase?: string;
  armorExtra?: number;
  shieldAC?: number;
  dice?: string;
  base?: string;
  extra?: number;
};
export function normalized(value: string) {
  return value
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/['’]/g, "")
    .replace(/[-,·]/g, " ");
}
export function searchItems(
  entries: Entry[],
  query: string,
  category: string,
  rarity: string,
) {
  const terms = normalized(query).trim().split(/\s+/);
  const matches = entries.filter((x) => {
    if (category && category !== x.category) return false;
    if (
      rarity === "ordinary"
        ? !!x.rarity
        : rarity === "magic"
          ? !x.rarity
          : rarity && x.rarity !== rarity
    )
      return false;
    const name = normalized([x.name, x.en, x.category, x.properties].join(" "));
    return terms.every((t) => name.includes(t));
  });
  const q = normalized(query.trim());
  if (!q) return matches;
  function score(x: Entry) {
    const names = [normalized(x.name), normalized(x.en)];
    return names.includes(q) ? 0 : names.some((n) => n.startsWith(q)) ? 1 : 2;
  }
  return matches.sort((a, b) => score(a) - score(b));
}
export function catalogItem(x: Entry, quantity = 1, parentId = ""): Row {
  const result = row(x.name, {
    catalogId: x.id,
    source: "SRD 5.1 · " + x.en,
    quantity,
    parentId,
    container: x.container,
    gearType: x.gearType,
    armorBase: x.armorBase,
    armorExtra: x.armorExtra,
    shieldAC: x.shieldAC,
    properties: [x.category, x.rarity, x.properties]
      .filter(Boolean)
      .join(" · "),
    text: x.summary || x.text,
    originalEnglish: x.text,
    catalogLanguage: "ru",
  });
  applyWearDefaults(result, x);
  return result;
}
export function unpack(entries: Entry[], pack: Entry, parentId: string) {
  const byId = new Map(entries.map((x) => [x.id, x]));
  return (pack.contents || []).map(([id, n]) =>
    catalogItem(byId.get(id)!, n, parentId),
  );
}
export function catalogAttack(x: Entry, base: string, rank: boolean) {
  const item = catalogItem(x);
  return {
    ...item,
    base,
    rank,
    pin: true,
    extra: x.extra || 0,
    damage: x.dice
      ? x.dice +
        "+[" +
        base.toUpperCase() +
        "]" +
        (x.extra ? "+" + x.extra : "")
      : "—",
  };
}
let pending: Promise<Entry[]> | undefined;
export function loadCatalog() {
  return (pending ??= fetch("./items-2014.json", { cache: "no-cache" })
    .then((res) => {
      if (!res.ok) throw Error("catalog");
      return res.json() as Promise<Entry[]>;
    })
    .catch((e) => {
      pending = undefined;
      throw e;
    }));
}
export function translateRecords(rows: Row[], entries: Entry[]) {
  const byId = new Map(entries.map((x) => [x.id, x]));
  for (const r of rows) {
    const x = byId.get(r.catalogId);
    if (x) applyWearDefaults(r, x);
    if (!x?.summary || r.catalogLanguage) continue;
    if (r.text === x.text) {
      r.text = x.summary;
      delete r.summary;
    } else r.summary = x.summary;
    r.originalEnglish = x.text;
    r.catalogLanguage = "ru";
  }
}
export async function localize<T extends { items: Row[]; weapons: Row[] }>(
  sheets: T[],
) {
  for (const s of sheets)
    for (const item of s.items) if (!item.catalogId) applyWearDefaults(item);
  const rows = sheets
    .flatMap((s) => [...s.items, ...s.weapons])
    .filter(
      (r) =>
        r.catalogId &&
        (!r.catalogLanguage || r.needsAttunement == null || r.wearNote == null),
    );
  if (rows.length)
    try {
      translateRecords(rows, await loadCatalog());
    } catch {
      /* Keep local records available offline. */
    }
  return sheets;
}
