export type Row = { id: string; name: string; [key: string]: any };
export type Sheet = {
  id: string;
  original: string;
  edition: string;
  hero: Row;
  stats: Row[];
  skills: Row[];
  weapons: Row[];
  items: Row[];
  inventoryVersion?: number;
  slots: Row[];
  groups: Row[];
  abilities: Row[];
  resources: Row[];
  notes: Row[];
  lore: Row[];
  spells: Row[];
  cards: any[];
  coins: Row[];
  currencyMode?: "silver1000" | "standard";
  attune: Row[];
  bonuses: any[];
  closed: Record<string, boolean>;
};
export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2);
export const row = (name: string, props: Record<string, any> = {}): Row => ({
  id: uid(),
  name,
  ...props,
});
export const labels: Record<string, string> = {
  str: "Сила",
  dex: "Ловкость",
  con: "Телосложение",
  int: "Интеллект",
  wis: "Мудрость",
  cha: "Харизма",
};
export const names: Record<string, string[]> = {
  str: ["athletics"],
  dex: ["acrobatics", "sleight of hand", "stealth"],
  int: ["investigation", "history", "arcana", "nature", "religion"],
  wis: ["perception", "survival", "medicine", "insight", "animal handling"],
  cha: ["performance", "intimidation", "deception", "persuasion"],
};
export const russian =
  "Атлетика|Акробатика|Ловкость рук|Скрытность|Анализ|История|Магия|Природа|Религия|Внимательность|Выживание|Медицина|Проницательность|Уход за животными|Выступление|Запугивание|Обман|Убеждение".split(
    "|",
  );
export const find = (arr: Row[], id: string) => arr.find((x) => x.id === id);
export function move(arr: Row[], r: Row, delta: number, key?: string) {
  let i = arr.indexOf(r),
    j = i + delta;
  while (arr[j] && key && arr[j][key] !== r[key]) j += delta;
  if (arr[j]) [arr[i], arr[j]] = [arr[j], arr[i]];
}
export const clamp = (n: number, max: number) =>
  Math.max(0, Math.min(+n, +max));
export function remaining(r: Row, n: number) {
  r.current = clamp(
    n,
    (r.customCounter || r.unlimited) && r.max == null
      ? Number.MAX_SAFE_INTEGER
      : r.max,
  );
  if (r.kind) r.filled = r.max - r.current;
}
export const sign = (n: number) =>
  Number.isFinite(n) ? (n >= 0 ? "+" : "−") + Math.abs(n) : "—";
export const mod = (s: Sheet, key: string) =>
  Math.floor((Number(find(s.stats, key)?.score) - 10) / 2);
export function calc(s: Sheet, expr: unknown) {
  const text = String(expr)
    .replace(/\s+/g, "")
    .replace(/−/g, "-")
    .replace(/\[DEX2\]/gi, () => String(Math.min(2, mod(s, "dex"))))
    .replace(/\[([a-z]+)\]/gi, (_, k) =>
      String(
        ["prof", "pb"].includes(k.toLowerCase())
          ? s.hero.pb
          : mod(s, k.toLowerCase()),
      ),
    );
  if (!/^[+-]?\d+(?:[+-][+-]?\d+)*$/.test(text)) return NaN;
  return text
    .replace(/--/g, "+")
    .replace(/\+-|-\+/g, "-")
    .replace(/\+\+/g, "+")
    .match(/[+-]?\d+/g)!
    .reduce((a, b) => a + Number(b), 0);
}
export type SkillEffect = {
  skillId: string;
  type: "bonus" | "adv" | "dis";
  value?: number;
  note?: string;
};
export function skillEffects(item: Row): SkillEffect[] {
  return Array.isArray(item.skillEffects)
    ? item.skillEffects.filter(
        (e) =>
          typeof e?.skillId === "string" &&
          ["bonus", "adv", "dis"].includes(e.type),
      )
    : [];
}
export function effectStatus(s: Sheet, item: Row) {
  if (!s.slots.some((slot) => slot.item === item.id)) return "Предмет не надет";
  if (
    item.needsAttunement &&
    !s.attune.some((x) => x.item === item.id && x.checked)
  )
    return "Требуется настройка";
  if (item.effectSwitch && !item.effectActive)
    return item.effectSwitch === "Капюшон поднят"
      ? "Капюшон опущен"
      : "Не выполнено · " + item.effectSwitch;
  return "";
}
export function gearBonuses(s: Sheet, target: string) {
  if (!target.startsWith("skill.")) return [];
  const list = [];
  const seen = new Set<string>();
  for (const slot of s.slots) {
    if (!slot.item || seen.has(slot.item)) continue;
    seen.add(slot.item);
    const item = find(s.items, slot.item);
    if (!item || effectStatus(s, item)) continue;
    for (const e of skillEffects(item)) {
      if (target !== "skill." + e.skillId) continue;
      list.push({
        target,
        label: item.name + (e.note ? " · " + e.note : ""),
        expr: e.type === "bonus" ? (e.value ?? 0) : e.type,
      });
    }
  }
  return list;
}
export function bonus(s: Sheet, target: string) {
  let total = 0,
    adv = "",
    dis = "",
    parts: string[] = [];
  for (const b of [...s.bonuses, ...gearBonuses(s, target)].filter(
    (b) =>
      b?.target === target &&
      b.enabled !== false &&
      (!b.conditional || b.enabled === true),
  )) {
    const source = b.label || "Бонус LSS",
      e = b.expr ?? b.value ?? b.type;
    if (/^(adv|advantage|преимущество)$/i.test(e) || b.advantage === true)
      adv = source;
    else if (/^(dis|disadvantage|помеха)$/i.test(e) || b.disadvantage === true)
      dis = source;
    else {
      const v = calc(s, e);
      total += v;
      parts.push(
        source + " " + (isFinite(v) ? sign(v) : e + " (проверьте формулу)"),
      );
    }
  }
  return { total, adv, dis, parts };
}
export function check(s: Sheet, r: Row, save = false) {
  const key = save ? r.id : r.base,
    b = bonus(s, (save ? "save." : "skill.") + r.id),
    a = key ? mod(s, key) : 0,
    p = +s.hero.pb * (+r.rank || 0),
    extra = calc(s, r.extra || 0);
  return {
    value: a + p + extra + b.total,
    adv: r.adv || b.adv,
    dis: r.dis || b.dis,
    detail: [
      key ? labels[key] + " " + sign(a) : "Без характеристики",
      p ? "Мастерство " + sign(p) : "",
      ...b.parts,
      extra !== 0
        ? "Дополнительно " +
          (isFinite(extra) ? sign(extra) : r.extra + " (проверьте формулу)")
        : "",
    ]
      .filter(Boolean)
      .join(" · "),
  };
}
// Ручной щит нужен старым листам без ссылки на предмет. Связанный щит имеет приоритет.
export const manualShield = "__manual_shield__";
export function equipped(s: Sheet, slot: string) {
  return find(s.items, find(s.slots, slot)?.item);
}
export function shieldChoice(s: Sheet) {
  return equipped(s, "shield")?.id || (s.hero.shield ? manualShield : "");
}
export function selectShield(s: Sheet, id: string) {
  const slot = find(s.slots, "shield");
  if (slot) {
    slot.item = id === manualShield ? "" : id;
    delete slot.standard;
  }
  s.hero.shield = id === manualShield;
}
export function defense(s: Sheet) {
  const armor = equipped(s, "armor"),
    shield = equipped(s, "shield");
  const base = String(armor?.armorBase || s.hero.ac);
  const origin = armor?.armorBase ? armor.name : "Основа листа";
  const expanded = base.replace(/\[([a-z]+2?)\]/gi, (token, key) => {
    const value = calc(s, token);
    return isFinite(value) ? String(value) : token;
  });
  const inherited = bonus(s, "ac");
  const includeLss = !armor?.excludeAcBonuses;
  const adjustment =
    armor?.armorExtra == null || armor.armorExtra === ""
      ? 0
      : Number(armor.armorExtra);
  const hasShield = !!shield || !!s.hero.shield;
  const shieldValue = shield
    ? Number(
        shield.shieldAC == null || shield.shieldAC === "" ? 2 : shield.shieldAC,
      )
    : hasShield
      ? 2
      : 0;
  const subtotal = calc(s, base);
  const value =
    subtotal + (includeLss ? inherited.total : 0) + adjustment + shieldValue;
  const parts = [
    base,
    ...(includeLss ? inherited.parts : []),
    adjustment ? armor?.name + " " + sign(adjustment) : "",
    hasShield
      ? (shield?.name || "Щит без привязки") + " " + sign(shieldValue)
      : "",
  ].filter(Boolean);
  return {
    armor,
    shield,
    hasShield,
    shieldValue,
    value,
    base,
    expanded,
    origin,
    subtotal,
    includeLss,
    inherited,
    adjustment,
    detail: parts.join(" · "),
    display: isFinite(value) ? String(value) : base,
  };
}
export function attack(s: Sheet, w: Row) {
  const prefix = "weapon." + w.id + ".",
    b = bonus(s, prefix + "attack"),
    d = bonus(s, prefix + "damage");
  const hit =
    (w.base ? mod(s, w.base) : 0) +
    (w.rank ? +s.hero.pb : 0) +
    b.total +
    calc(s, w.extra || 0);
  const m = String(w.damage)
      .trim()
      .match(/^(\d+)[dк](\d+)(.*)$/i),
    v = calc(s, m?.[3].trim() || 0) + d.total;
  return {
    hit: sign(hit),
    damage:
      !m && isFinite(calc(s, w.damage)) && isFinite(d.total)
        ? String(calc(s, w.damage) + d.total)
        : m && isFinite(v)
          ? m[1] + "к" + m[2] + (v ? sign(v) : "")
          : w.damage,
    detail: [
      ...b.parts,
      ...d.parts,
      !isFinite(hit) || !isFinite(v)
        ? "Проверьте формулу " + (w.extra || w.damage)
        : "",
    ]
      .filter(Boolean)
      .join(" · "),
  };
}
export function inspirationCount(raw: unknown) {
  const n = Number(raw);
  return Number.isSafeInteger(n) && n >= 0 ? n : 0;
}
