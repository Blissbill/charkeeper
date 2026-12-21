import { type Sheet, type Row, find, selectShield } from "./model.ts";

const positions = [
  ["armor", "Доспех", "Shirt"],
  ["shield", "Щит", "Shield"],
  ["head", "Голова", "Crown", /шлем|шляп|венец|корона|диадема|голов/],
  ["neck", "Шея", "Gem", /амулет|ожерель|кулон|талисман|медальон|шея/],
  ["shoulders", "Плечи", "Shirt", /плащ|накидк|мантия|плечи/],
  ["wrists", "Запястья", "Watch", /браслет|наручи|запясть/],
  ["hands", "Кисти", "Hand", /перчат|рукавиц|кисти/],
  ["waist", "Пояс", "Wallet", /пояс|ремень/],
  ["feet", "Ноги", "Footprints", /сапог|ботин|туфл|обувь|ноги|сандал/],
  ["ring1", "Кольцо 1", "CircleDot", /кольцо|перстень/],
  ["ring2", "Кольцо 2", "CircleDot", /кольцо|перстень/],
] as const;

export function ensureSlots(slots: Row[]) {
  // Сохраняем идентификаторы ранее созданных пользователем слотов.
  const matched = new Set<Row>();
  for (const [key, name, itemIcon] of positions) {
    let slot =
      slots.find((x) => x.id === key) ||
      slots.find((x) => x.position === key && !matched.has(x));
    if (!slot && key !== "armor" && key !== "shield") {
      const names = [name.toLowerCase()];
      if (key === "hands") names.push("перчатки", "руки");
      if (key === "shoulders") names.push("плащ", "спина");
      if (key === "ring1") names.push("кольцо", "кольцо 1", "кольцо Ⅰ");
      if (key === "ring2") names.push("кольцо 2", "кольцо Ⅱ");
      slot = slots.find(
        (x) =>
          !matched.has(x) &&
          !x.position &&
          !positions.some((p) => p[0] === x.id) &&
          names.includes(x.name.trim().toLowerCase()),
      );
    }
    if (!slot) {
      slot = { id: key, name };
      slots.push(slot);
    }
    slot.position = key;
    slot.itemIcon ??= itemIcon;
    matched.add(slot);
  }
  return slots;
}

export function suggestSlot(s: Sheet, item: Row) {
  const worn = s.slots.find((x) => x.item === item.id);
  if (worn) return worn;
  const assigned = find(s.slots, item.gearType);
  if (assigned || item.gearType === "") return assigned;
  const name = item.name.trim().toLowerCase();
  const matches = positions
    .filter((p) => p[3]?.test(name))
    .map((p) => s.slots.find((x) => x.position === p[0]))
    .filter((x): x is Row => !!x);
  return matches.find((x) => !x.item) || matches[0];
}

export function wearInSlot(s: Sheet, id: string, slotId: string) {
  const slot = slotId ? find(s.slots, slotId) : undefined;
  if (slotId && !slot) return;
  for (const old of s.slots) {
    if (old.item !== id || old === slot) continue;
    if (old.id === "shield") selectShield(s, "");
    else old.item = "";
  }
  if (slot?.id === "shield") selectShield(s, id);
  else if (slot) slot.item = id;
}
