import { type Row, type Sheet } from "./model.ts";

export function ancestors(items: Row[], r: Row) {
  const byId = new Map(items.map((x) => [x.id, x]));
  const seen = new Set([r.id]);
  const parents: Row[] = [];
  let parent = byId.get(r.parentId);
  while (parent && !seen.has(parent.id)) {
    seen.add(parent.id);
    parents.push(parent);
    parent = byId.get(parent.parentId);
  }
  return parents.reverse();
}

export function destinations(items: Row[], item: Row) {
  return items
    .filter(
      (x) =>
        x.container &&
        x.id !== item.id &&
        !ancestors(items, x).some((p) => p.id === item.id),
    )
    .map((x) => ({
      ...x,
      name: [...ancestors(items, x), x].map((p) => p.name).join(" › "),
    }));
}
export function normalizeInventory(items: Row[]) {
  const byId = new Map(items.map((x) => [x.id, x]));
  if (byId.size !== items.length)
    throw Error("В копии повторяются идентификаторы вещей.");
  const done = new Set<string>();
  for (const item of items) {
    const chain = new Set<string>();
    let x = item;
    while (!done.has(x.id) && x.parentId) {
      chain.add(x.id);
      const p = byId.get(x.parentId);
      if (!p || chain.has(p.id)) {
        delete x.parentId;
        break;
      }
      p.container = true;
      x = p;
    }
    for (const id of chain) done.add(id);
  }
}

export function releaseChildren(items: Row[], parent: Row) {
  for (const x of items)
    if (x.parentId === parent.id) x.parentId = parent.parentId || "";
}

export const bagKey = (id: string) => "bag-" + id;

// Визуальный отступ ограничен, глубина дерева не ограничена размером экрана.
export function visibleItems(s: Sheet, expanded?: ReadonlySet<string>) {
  const children = new Map<string, Row[]>();
  for (const x of s.items) {
    const key = x.parentId || "";
    if (!children.has(key)) children.set(key, []);
    children.get(key)!.push(x);
  }
  const stack = (children.get("") || [])
    .map((item) => ({ item, depth: 0 }))
    .reverse();
  const result: { item: Row; depth: number; count: number }[] = [];
  while (stack.length) {
    const { item, depth } = stack.pop()!;
    const kids = children.get(item.id) || [];
    result.push({ item, depth, count: kids.length });
    if (expanded ? expanded.has(item.id) : !s.closed[bagKey(item.id)])
      for (let i = kids.length - 1; i >= 0; i--)
        stack.push({ item: kids[i], depth: depth + 1 });
  }
  return result;
}
export function removeItem(sheet: Sheet, item: Row) {
  const index = sheet.items.indexOf(item);
  if (index < 0) return;
  releaseChildren(sheet.items, item);
  delete sheet.closed[bagKey(item.id)];
  for (const slot of sheet.slots) {
    if (slot.item !== item.id) continue;
    slot.item = "";
    if (slot.id === "shield") sheet.hero.shield = false;
  }
  sheet.attune = sheet.attune.filter((x) => x.item !== item.id);
  sheet.items.splice(index, 1);
}
