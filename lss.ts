import { ensureSlots } from "./slots.ts";
import { normalizeInventory } from "./inventory.ts";
import { inspirationCount } from "./model.ts";
import {
  type Sheet,
  type Row,
  uid,
  row,
  labels,
  names,
  russian,
  calc,
  remaining,
  find,
  bonus,
} from "./model.ts";
const val = (x: any, f: any = "") =>
  x?.value ?? (typeof x === "object" ? f : (x ?? f));
const arr = (x: any): any[] => (Array.isArray(x) ? x.filter(Boolean) : []);
const entries = (x: any): [string, any][] =>
  Object.entries(x || {}).filter(([, v]) => v != null);
export function rich(n: any, depth = 0): string {
  if (!n) return "";
  if (typeof n === "string") return n;
  if (n.text) {
    let t = String(n.text);
    for (let m of arr(n.marks)) {
      let a = m.type === "bold" ? "**" : m.type === "italic" ? "*" : "";
      t = a + t + a;
    }
    return t;
  }
  const kids = arr(n.content ?? (Array.isArray(n) ? n : [])),
    inner = kids
      .map((c) => rich(c, depth + (n.type === "listItem" ? 1 : 0)))
      .join("");
  switch (n.type) {
    case "hardBreak":
      return "  \n";
    case "divider":
    case "heading":
      return "### " + inner + "\n\n";
    case "paragraph":
      return inner + "\n\n";
    case "spoiler":
      return (
        "\n::: " +
        rich(kids[0]).trim() +
        "\n" +
        kids
          .slice(1)
          .map((c) => rich(c))
          .join("") +
        "\n:::\n\n"
      );
    case "bulletList":
    case "orderedList":
      return (
        kids
          .map(
            (c, i) =>
              "    ".repeat(depth) +
              (n.type === "orderedList" ? i + 1 + ". " : "- ") +
              rich(c, depth).trim() +
              "\n",
          )
          .join("") + "\n"
      );
    case "resource":
      return n.attrs?.id || "";
    default:
      return (
        inner ||
        n.attrs?.label ||
        n.attrs?.text ||
        (kids.length || n.type === "doc" ? "" : JSON.stringify(n))
      );
  }
}
const plain = (n: any) => rich(n).replace(/[*#]/g, "").trim();
const title = (t: string) =>
  t.slice(0, 1).toUpperCase() + t.slice(1).toLowerCase();
const slug = (t: string) =>
  t
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-zа-яё0-9]+/gi, "-")
    .replace(/^-|-$/g, "");
export const lookup = (
  cards: any[],
  type: string,
  edition: string,
  id: string,
) =>
  cards.find(
    (c) =>
      c.type === type &&
      String(c.edition ?? c.system?.edition ?? "2014") === edition &&
      [
        c.id,
        c._id,
        c.slug,
        slug(c.name.match(/[\[(]([^\])]+)[\])]/)?.[1] || c.name),
      ].includes(id),
  );
const tr: Record<string, string> = {
  evo: "Воплощение",
  abj: "Ограждение",
  con: "Вызов",
  div: "Прорицание",
  enc: "Очарование",
  ill: "Иллюзия",
  nec: "Некромантия",
  trs: "Преобразование",
  action: "действие",
  bonus: "бонусное действие",
  reaction: "реакция",
  self: "на себя",
  ft: "фт.",
  hour: "ч",
  minute: "мин",
  round: "раунд",
  inst: "мгновенно",
  touch: "касание",
};
const term = (x: any) => tr[x] || x;
const units = (x: any) => [x?.value, term(x?.units)].filter(Boolean).join(" ");
export function spell(s: Sheet, r: Row): Row {
  const c = lookup(s.cards, "spell", s.edition, r.id);
  if (!c) return r;
  const a = c.system,
    b = a.components || {};
  return {
    ...r,
    name: r.customName || c.name,
    level: a.level ?? r.level,
    source: a.source?.book || val(a.source),
    school: term(a.school),
    action: [
      a.activation?.cost,
      term(a.activation?.type),
      a.activation?.condition,
    ]
      .filter(Boolean)
      .join(" "),
    range: units(a.range),
    duration: units(a.duration),
    components: [
      b.vocal && "В",
      b.somatic && "С",
      b.material && "М",
      a.materials?.value,
    ]
      .filter(Boolean)
      .join(", "),
    concentration: b.concentration,
    ritual: b.ritual,
    full: String(val(a.description))
      .replace(/<\/?p>|<br\s*\/?>/gi, "\n\n")
      .replace(/<[^>]*>/g, "")
      .trim(),
  };
}
const backupFormat = "character-sheet";
export function serializeBackup(sheet: Sheet): string {
  return JSON.stringify({ format: backupFormat, version: 2, sheet });
}

export function read(raw: string): Sheet | any[] {
  let a, d;
  try {
    a = JSON.parse(raw.replace(/^\uFEFF/, ""));
  } catch {
    throw Error("Файл содержит некорректный JSON.");
  }
  if (
    Array.isArray(a) &&
    a.length &&
    a.every((c) => typeof c?.name === "string" && c.type && c.system)
  )
    return a;
  // Копии первой версии распознаём по структуре листа независимо от старого названия.
  const legacy =
    a?.version === 1 &&
    typeof a.format === "string" &&
    a.format.length > 0 &&
    a.sheet;
  if (legacy || (a?.format === backupFormat && a.version === 2)) {
    const s = a.sheet;
    if (
      typeof s?.hero?.name === "string" &&
      typeof s.hero.classes === "string" &&
      typeof s.original === "string" &&
      s.closed &&
      "stats skills weapons items slots groups abilities resources notes lore spells cards coins attune bonuses"
        .split(" ")
        .every(
          (k) =>
            Array.isArray(s[k]) &&
            s[k].every((x: any) => x && typeof x === "object"),
        )
    ) {
      if (
        !s.cards.every((c: any) => typeof c.name === "string" && c.system) ||
        ![
          "skills",
          "groups",
          "stats",
          "abilities",
          "weapons",
          "items",
          "slots",
          "resources",
          "notes",
          "spells",
          "lore",
          "attune",
          "coins",
        ].every((k) =>
          s[k].every(
            (r: any) =>
              typeof r.name === "string" &&
              typeof r.id === "string" &&
              (r.text == null || typeof r.text === "string"),
          ),
        )
      )
        throw Error("Повреждены записи копии.");
      s.hero.inspiration = inspirationCount(s.hero.inspiration);
      upgradeInventory(s);
      s.id = uid();
      return s;
    }
    throw Error("Копия повреждена.");
  }
  if (a?.jsonType !== "character" || String(a.version) !== "2")
    throw Error("Нужен экспорт персонажа LSS v2, гримуар или копия листа.");
  try {
    d = typeof a.data === "string" ? JSON.parse(a.data) : a.data;
  } catch {
    throw Error("Повреждён вложенный JSON в поле data.");
  }
  if (
    !d ||
    typeof d !== "object" ||
    Array.isArray(d) ||
    !(d.name || d.stats || d.info) ||
    (d.jsonType && d.jsonType !== "character")
  )
    throw Error("В data нет данных персонажа.");
  const i = d.info || {},
    v = d.vitality || {},
    m = d.spellsInfo || {},
    level = +val(i.level, 1),
    classes = val(i.charClass),
    race = val(i.race);
  if (
    typeof val(d.name) !== "string" ||
    typeof classes !== "string" ||
    typeof race !== "string"
  )
    throw Error("Неверные поля имени, класса или расы в data.");
  const hero = row(val(d.name) || "Без имени", {
    level,
    classes,
    race,
    inspiration: inspirationCount(val(d.inspiration, 0)),
    subclass: val(i.charSubclass),
    background: val(i.background),
    alignment: val(i.alignment),
    xp: val(i.experience),
    pb: d.proficiency ?? Math.ceil(level / 4) + 1,
    hp: val(v["hp-current"], 0),
    max: val(v["hp-max"], 0),
    temp: val(v["hp-temp"], 0),
    ac: val(v.ac, "10+[DEX]"),
    shield: !!val(v.shield, false),
    speed: val(v.speed),
    init: val(v.initiative) || "[DEX]",
    dice: val(v["hp-dice-current"], level),
    die: String(val(v["hit-die"])).replace("d", "к"),
    vision: val(v.darkvision),
    base:
      m.base?.code ||
      Object.keys(labels).find((k) => labels[k] === val(m.base)),
    dc: val(m.save),
    hit: val(m.mod),
  });
  const s: Sheet = {
    id: uid(),
    original: raw,
    hero,
    edition: String(a.spells?.edition ?? a.edition ?? "2014"),
    stats: entries(labels).map(([id, name]) =>
      row(name, {
        id,
        score: d.stats?.[id]?.score ?? 10,
        rank: +!!d.saves?.[id]?.isProf,
      }),
    ),
    skills: [],
    weapons: [],
    items: [],
    inventoryVersion: 1,
    groups: [],
    slots: ensureSlots([]),
    abilities: [],
    resources: [],
    notes: [],
    lore: [],
    spells: [],
    cards: [],
    coins: [],
    attune: [],
    bonuses: arr(d.bonuses),
    closed: {},
  };
  const order = Object.values(names).flat();
  for (let id of new Set([...order, ...Object.keys(d.skills || {})])) {
    const x = d.skills?.[id] || {};
    s.skills.push(
      row(russian[order.indexOf(id)] || x.name || id, {
        id,
        base:
          x.baseStat ??
          Object.keys(names).find((k) => names[k].includes(id)) ??
          "",
        rank: +x.isProf || 0,
        extra: x.bonus || 0,
        adv: x.advantage ? "LSS" : "",
        dis: x.disadvantage ? "LSS" : "",
      }),
    );
  }
  s.weapons = arr(d.weaponsList).map((w) =>
    row(val(w.name) || "Оружие", {
      id: w.id || uid(),
      damage: val(w.dmg),
      properties: val(w.dmgType),
      base: w.ability,
      rank: !!w.isProf,
      text: val(w.description),
      extra: val(w.attack, 0),
    }),
  );
  const priority = (w: Row) =>
    bonus(s, "weapon." + w.id + ".attack").total * 10 +
    Number(/кинжал/i.test(w.name));
  s.weapons
    .sort((x, y) => priority(y) - priority(x))
    .forEach((w, i) => (w.pin = i < 3));
  for (let [id, r] of entries(d.resources)) {
    const max = r.max ?? calc(s, r.maxExpr);
    s.resources.push(
      row(r.name || id, {
        id,
        max: isFinite(max) ? max : undefined,
        current: r.current ?? 0,
        formula: r.maxExpr,
        rest:
          r.isShortRest && r.isLongRest
            ? "Короткий или продолжительный"
            : r.isShortRest
              ? "Короткий"
              : r.isLongRest
                ? "Продолжительный"
                : "Вручную",
      }),
    );
  }
  for (let kind of ["spells", "spellsPact"])
    for (let [key, x] of entries(d[kind])) {
      const circle = key.split("-").pop();
      const r = row(
        (kind === "spells" ? "Обычные" : "Договор") + " · " + circle + " круг",
        {
          kind,
          circle,
          max: +x.value || 0,
          rest:
            kind === "spells"
              ? "Продолжительный"
              : "Короткий или продолжительный",
        },
      );
      remaining(r, r.max - (x.filled || 0));
      s.resources.push(r);
    }
  const memos: Row[] = [];
  const cls = String(classes)
    .split("/")
    .map((x) => x.trim().match(/^([^()0-9]+?)\s*(?:\((.+)\))?\s*(\d+)$/))
    .filter((x) => x != null);
  const group = (name: string, icon: string) => {
    const g = row(name, { icon, color: "#dce8dd" });
    s.groups.push(g);
    return g;
  };
  for (let [key, x] of entries(d.text)) {
    const doc = x.value?.data ?? val(x),
      nodes = arr(doc?.content ?? doc);
    const text = rich(doc).trim(),
      origin = { path: key, text };
    if (!text) continue;
    if (key === "equipment") {
      s.lore.push(row("Исходный список вещей", origin));
      importItems(s, nodes);
      if (!nodes.length) s.items.push(row("Снаряжение", origin));
    } else if (key === "prof" || key === "attacks")
      s.lore.push(row(key === "prof" ? "Владения и языки" : "Атаки", origin));
    else if (key === "traits" || key === "features") {
      s.lore.push(row("Исходный текст способностей", origin));
      let g: Row | undefined,
        level = "",
        resource: Row | undefined,
        pact = false;
      for (let [idx, n] of (nodes.length ? nodes : [doc]).entries()) {
        const t = plain(n),
          path = key + "." + idx;
        if (n.type === "divider") {
          resource = undefined;
          pact = /магия договора/i.test(t);
          if (pact) {
            g ??= group("Магия", "flame");
            s.abilities.push(
              row("Магия договора", {
                group: g.id,
                rid: s.resources.find((r) => r.kind === "spellsPact" && r.max)
                  ?.id,
                icon: "flame",
                text: t,
                level,
                path,
              }),
            );
            continue;
          }
          const base = t.split(/\s+\d/)[0],
            c = cls.find(
              (c) => c[1].trim().toLowerCase() === base.toLowerCase(),
            );
          level = t.match(/\d+/)?.[0] || "";
          const name: string = c
            ? c[1] + " " + c[3] + (c[2] ? " · " + c[2] : "")
            : t.toLowerCase() === String(race).toLowerCase()
              ? race
              : title(t);
          g =
            (c && s.groups.find((y) => y.name === name)) ||
            group(name || "Особенности", c ? "sword" : "star");
          if (g.name === race && cls.length) s.closed[g.id] = true;
          continue;
        }
        if (!t) continue;
        g ??= group("Особенности", "star");
        if (pact) {
          const z = t.split("•");
          if (z.length > 1 && /заговор|круг/i.test(z[1]))
            memos.push(
              row(z[0].trim(), {
                level: /заговор/i.test(z[1])
                  ? 0
                  : Number(z[1].match(/\d+/)?.[0]),
                memo: t,
              }),
            );
          s.abilities.at(-1)!.text += "\n\n" + rich(n);
          continue;
        }
        if (n.type === "resource") {
          const r = find(s.resources, n.attrs?.id);
          resource = row(r?.name || t, {
            rid: r?.id,
            group: g.id,
            icon: "flame",
            level,
            path,
            text: "",
          });
          s.abilities.push(resource);
          continue;
        }
        if (resource && !/^[^.:]{2,36}[.:]/.test(t)) {
          resource.text += rich(n);
          continue;
        }
        resource = undefined;
        const parts = t.split(/: | - |\. | (?=\d+к\d+$)/),
          short = t.match(/\d+к\d+$|^\D+:\s*(\d+ фт\.)/i);
        s.abilities.push(
          row(parts[0] || "Особенность", {
            group: g.id,
            path,
            level,
            text: rich(n).trim(),
            short:
              short?.[1] ||
              short?.[0] ||
              (/: реакци/i.test(t) ? "реакция" : ""),
            icon: /уклон/i.test(t)
              ? "shield"
              : /действ/i.test(t)
                ? "feather"
                : /прицел/i.test(t)
                  ? "target"
                  : "spark",
          }),
        );
      }
    } else {
      const titles: Record<string, string> = {
        feats: "Особенности и записи",
        allies: "Союзники и NPC",
        backstory: "Биография",
        personality: "Характер",
      };
      s.notes.push(
        row(
          x.title ||
            x.value?.name ||
            titles[key] ||
            key.replace("notes-", "Заметки · "),
          origin,
        ),
      );
    }
  }
  if (entries(d.subInfo).some(([, x]) => val(x)))
    s.notes.push(
      row("Внешность", {
        text: entries(d.subInfo)
          .filter(([, x]) => val(x))
          .map(([k, x]) => k + " — " + val(x))
          .join("\n\n"),
      }),
    );
  function links(x: any): string[] {
    if (!x) return [];
    if (typeof x === "string") return [x];
    if (Array.isArray(x)) return x.flatMap(links);
    if (typeof x === "object") {
      if (x.id || x.slug) return [String(x.id || x.slug)];
      return Object.values(x).flatMap(links);
    }
    return [];
  }
  const refs = Array.from(
    new Set(
      links([
        a.spells?.prepared,
        a.spells?.book,
        a.spells?.pending,
        a.pending?.spells,
        a.pending instanceof Array ? a.pending : null,
      ]),
    ),
  );
  const known: Record<string, string> = {
    "booming-blade": "Громовой клинок",
    "mage-hand": "Волшебная рука",
    "armor-of-agathys": "Доспех Агатиса",
    shield: "Щит",
  };
  for (let id of refs) {
    let memo = memos.find((x) => x.name === known[id] || slug(x.name) === id);
    s.spells.push({ ...(memo || row(id)), id });
  }
  for (let [id, name] of entries({
    cp: "Медные",
    sp: "Серебряные",
    ep: "Электрум",
    gp: "Золотые",
    pp: "Платиновые",
  }))
    s.coins.push(row(name, { id, quantity: val(d.coins?.[id], 0) }));
  if (!s.lore.some((r) => r.path === "prof")) {
    const p = entries(d.prof)
      .filter(([, v]) => val(v))
      .map(([k]) => k);
    if (p.length) s.lore.push(row("Владения", { text: p.join(", ") }));
  }
  s.attune = arr(d.attunementsList).map((x) =>
    row(x.value || "Свободно", { checked: !!x.checked }),
  );
  return s;
}
function importItems(s: Sheet, nodes: any[], parentId = "", legacy = false) {
  for (const n of nodes) {
    const kids = arr(n.content);
    if (["bulletList", "orderedList", "spoilerContent"].includes(n.type)) {
      importItems(s, kids, parentId, legacy);
      continue;
    }
    if (n.type === "resource") continue;
    const bag =
      n.type === "spoiler" || (n.type === "listItem" && kids.length > 1);
    const head = bag || n.type === "listItem" ? kids[0] : n;
    const raw = plain(head)
      .replace(/^[-•–]\s+/, "")
      .trim();
    if (!raw) continue;
    const qty = raw.match(/\s*[×xх]\s*(\d+)\s*$/i);
    const name = qty ? raw.slice(0, qty.index).trim() || raw : raw;
    let item: Row;
    if (legacy) {
      // Обновляем только нетронутые исходные описания из старой версии.
      if (n.type !== "spoiler") continue;
      const old = s.items.find(
        (x) => x.path === "equipment" && x.text === rich(n) && !x.container,
      );
      if (!old) continue;
      item = old;
      item.container = true;
      item.text = "";
    } else {
      item = row(name, {
        path: "equipment",
        parentId,
        container: bag,
        quantity: qty ? Number(qty[1]) : 1,
        magic: raw.match(/\+\d+/)?.[0],
      });
      s.items.push(item);
    }
    if (bag) importItems(s, kids.slice(1), item.id);
  }
}
export function upgradeInventory(s: Sheet) {
  ensureSlots(s.slots);
  if (!s.inventoryVersion) {
    let nodes: any[] = [];
    try {
      const source = JSON.parse(s.original.replace(/^\uFEFF/, ""));
      const data =
        typeof source.data === "string" ? JSON.parse(source.data) : source.data;
      nodes = arr(data?.text?.equipment?.value?.data?.content);
    } catch {
      /* Сохраняем локальные записи, даже если исходник недоступен. */
    }
    importItems(s, nodes, "", true);
    s.inventoryVersion = 1;
  }
  normalizeInventory(s.items);
}
export function exportName(
  name: string,
  kind: "Чаркипер" | "LSS" = "Чаркипер",
) {
  const clean = (name || "")
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\.+$/, "");
  return (
    (Array.from(clean).slice(0, 55).join("").trim() || "Персонаж") +
    " - " +
    kind
  );
}
