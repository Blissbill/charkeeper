import { upgradeInventory } from "./lss.ts";
import { inspirationCount } from "./model.ts";
import Dexie, { type Table } from "dexie";
import type { Sheet } from "./model.ts";
const db = new Dexie("tablet-sheets");
db.version(1).stores({ sheets: "id", settings: "id" });
const sheets: Table<Sheet, string> = db.table("sheets");
export const all = async () =>
  (await sheets.toArray()).map((s) => {
    s.hero.inspiration = inspirationCount(s.hero.inspiration);
    upgradeInventory(s);
    return s;
  });
export const setting = async (id: string) =>
  (await db.table("settings").get(id))?.value;
export const set = (id: string, value: unknown) =>
  db.table("settings").put({ id, value });
export function persist(s: Sheet) {
  const data = structuredClone(s);
  return db.transaction("rw", sheets, db.table("settings"), async () => {
    await sheets.put(data);
    await set("last", data.id);
  });
}
export function download(data: string, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function removeSheet(id: string) {
  const settings = db.table("settings");
  return db.transaction("rw", sheets, settings, async () => {
    await sheets.delete(id);
    if ((await settings.get("last"))?.value === id)
      await settings.delete("last");
  });
}
