import test from "node:test";
import assert from "node:assert/strict";
import { read, serializeBackup, rich, lookup, spell } from "./lss.ts";
import {
  attack,
  check,
  calc,
  defense,
  find,
  remaining,
  type Sheet,
} from "./model.ts";
function sample(extra: object = {}) {
  const data = {
    name: { value: "Тест" },
    jsonType: "character",
    stats: { dex: { score: 16 }, cha: { score: 8 } },
    info: { level: { value: 5 } },
    skills: { stealth: { isProf: 2 }, custom: { name: "Новый" } },
    weaponsList: [
      {
        id: "a",
        ability: "dex",
        isProf: true,
        name: { value: "Лук" },
        dmg: { value: "1d6+[DEX]+1" },
      },
    ],
    bonuses: [
      { target: "weapon.a.attack", expr: "1" },
      { target: "skill.stealth", expr: "advantage", label: "Свет" },
      { target: "weapon.old.attack", expr: "4" },
      { target: "ac", expr: "1" },
    ],
    vitality: { ac: { value: "12 + [DEX]" } },
    unknown: null,
    ...extra,
  };
  return read(
    JSON.stringify({
      version: "2",
      jsonType: "character",
      data: JSON.stringify(data),
    }),
  ) as Sheet;
}
test("Два уровня JSON", () => {
  for (const x of [
    "{",
    "null",
    "{}",
    '{"version":2,"jsonType":"character","data":"{"}',
  ])
    assert.throws(() => read(x));
});
test("Модификаторы и неизвестные выражения", () => {
  const s = sample();
  assert.equal(calc(s, "[DEX]+[CHA]"), 2);
  assert.equal(calc(s, "12 + [DEX]"), 15);
  assert.ok(isNaN(calc(s, "alert(1)")));
  assert.ok(isNaN(calc(s, "[unknown]")));
});
test("Защита без повторного бонуса", () => {
  const s = sample();
  s.slots[0].item = "a";
  assert.equal(defense(s).value, 16);
  s.hero.shield = true;
  assert.equal(defense(s).value, 18);
  s.hero.shield = false;
  assert.equal(defense(s).value, 16);
});
test("Владение и преимущество", () => {
  const s = sample(),
    a = check(s, find(s.skills, "stealth")!);
  assert.equal(a.value, 9);
  assert.equal(a.adv, "Свет");
  assert.equal(find(s.skills, "custom")!.base, "");
});
test("Атака по ID", () => {
  const s = sample(),
    a = attack(s, s.weapons[0]);
  assert.equal(a.hit, "+7");
  assert.equal(a.damage, "1к6+4");
});
test("Потраченные ячейки", () => {
  const r = sample({ spellsPact: { "slots-2": { value: 3, filled: 2 } } })
    .resources[0];
  assert.equal(r.current, 1);
  remaining(r, 7);
  assert.equal(r.filled, 0);
  remaining(r, -3);
  assert.equal(r.filled, 3);
});
test("Неизвестный блок и выделение", () => {
  assert.match(
    rich({
      type: "unknown",
      content: [{ text: "пример", marks: [{ type: "bold" }] }],
    }),
    /\*\*пример\*\*/,
  );
  const s = sample({
    text: {
      "notes-99": {
        value: {
          data: {
            type: "doc",
            content: [{ type: "custom", attrs: { text: "Пример" } }],
          },
        },
      },
    },
  });
  assert.equal(s.notes[0].text, "Пример");
});
test("Редакция и английский слаг", () => {
  const c = { type: "spell", name: "Искра (Spark)", system: { level: 0 } };
  assert.equal(lookup([c], "spell", "2014", "spark"), c);
  assert.equal(lookup([c], "spell", "2024", "spark"), undefined);
  const s = sample();
  s.cards = [c];
  assert.equal(spell(s, { id: "spark", name: "spark" }).level, 0);
});
test("Копия сохраняет исходник и правки", () => {
  const s = sample();
  s.hero.hp = 3;
  const copy = read(serializeBackup(s)) as Sheet;
  assert.equal(copy.original, s.original);
  assert.notEqual(s.id, copy.id);
  assert.equal(copy.hero.hp, 3);
  assert.equal(JSON.parse(JSON.parse(copy.original).data).unknown, null);
});

test("Вдохновение импортируется отдельно от ресурсов", () => {
  assert.equal(sample({ inspiration: true }).hero.inspiration, 1);
  assert.equal(sample({ inspiration: false }).hero.inspiration, 0);
});
import { weaponType } from "./weaponType.ts";
test("Количество вдохновения и совместимость со старой копией", () => {
  const s = sample({ inspiration: { value: 5 } });
  assert.equal(s.hero.inspiration, 5);
  assert.equal(sample({ inspiration: -2 }).hero.inspiration, 0);
  const copy = () =>
    read(JSON.stringify({ format: "legacy", version: 1, sheet: s })) as Sheet;
  assert.equal(copy().hero.inspiration, 5);
  s.hero.inspiration = true;
  assert.equal(copy().hero.inspiration, 1);
});
test("Выбор оружия вручную важнее имени", () => {
  assert.equal(weaponType("Длинный лук"), "bow");
  assert.equal(weaponType("Арбалет"), "crossbow");
  assert.equal(weaponType("Громовой клинок"), "storm");
  assert.equal(weaponType("Лук", "axe"), "axe");
  assert.equal(weaponType("Камень"), "other");
});
import {
  ancestors,
  destinations,
  normalizeInventory,
  releaseChildren,
  visibleItems,
  bagKey,
} from "./inventory.ts";
import { upgradeInventory } from "./lss.ts";
import { row } from "./model.ts";
test("Вложенные наборы и количество из LSS", () => {
  const text = (text: string) => ({
    type: "paragraph",
    content: [{ type: "text", text }],
  });
  const bag = (name: string, ...content: unknown[]) => ({
    type: "spoiler",
    content: [text(name), { type: "spoilerContent", content }],
  });
  const n = bag("Сумка", text("- Свечи ×5"), bag("Мешок", text("- Письмо")));
  const s = sample({
    text: { equipment: { value: { data: { type: "doc", content: [n] } } } },
  });
  const [outer, candles, inner, letter] = s.items;
  assert.equal(candles.quantity, 5);
  assert.equal(candles.name, "Свечи");
  assert.deepEqual(ancestors(s.items, letter), [outer, inner]);
  assert.deepEqual(destinations(s.items, outer), []);
  s.closed[bagKey(inner.id)] = true;
  assert.equal(visibleItems(s).length, 3);
  const backup = read(serializeBackup(s)) as Sheet;
  assert.equal(backup.items[3].parentId, inner.id);
  assert.equal(visibleItems(backup).length, 3);
  releaseChildren(s.items, inner);
  assert.equal(letter.parentId, outer.id);
  const old = row("Новое имя", {
    path: "equipment",
    text: rich(n),
    note: "Моя запись",
  });
  s.items = [old];
  delete s.inventoryVersion;
  upgradeInventory(s);
  upgradeInventory(s);
  assert.equal(s.items.length, 4);
  assert.equal(s.items[1].parentId, old.id);
  assert.equal(s.items[0].note, "Моя запись");
  const custom = row("Правка", { path: "equipment", text: "Отредактировано" });
  s.items = [custom];
  delete s.inventoryVersion;
  upgradeInventory(s);
  assert.deepEqual(s.items, [custom]);
});
test("Защита от цикла и отсутствующего родителя", () => {
  const a = row("А"),
    b = row("Б", { parentId: a.id }),
    c = row("В", { parentId: "missing" });
  a.parentId = b.id;
  const s = sample();
  s.items = [a, b, c];
  normalizeInventory(s.items);
  assert.equal(visibleItems(s).length, 3);
  assert.equal(c.parentId, undefined);
});
import { selectShield, shieldChoice, manualShield } from "./model.ts";
test("Щит из вещей заменяет ручной и не удваивает бонус", () => {
  const s = sample();
  const shield = row("Сталь", { shieldAC: 3 });
  s.items.push(shield);
  selectShield(s, manualShield);
  assert.equal(defense(s).value, 18);
  selectShield(s, shield.id);
  assert.equal(defense(s).value, 19);
  assert.equal(shieldChoice(s), shield.id);
  shield.shieldAC = 0;
  assert.equal(defense(s).value, 16);
  shield.shieldAC = "";
  assert.equal(defense(s).value, 18);
  selectShield(s, "");
  assert.equal(defense(s).value, 16);
  assert.ok(s.items.includes(shield));
});
test("КД доспеха, Ловкость и импортированный бонус", () => {
  const s = sample();
  const armor = row("Кожа", { armorBase: "13+[DEX]" });
  s.items.push(armor);
  s.slots[0].item = armor.id;
  assert.equal(defense(s).value, 17);
  armor.excludeAcBonuses = true;
  assert.equal(defense(s).value, 16);
  armor.armorExtra = 2;
  assert.equal(defense(s).value, 18);
  armor.armorBase = "неизвестно";
  assert.ok(Number.isNaN(defense(s).value));
  s.slots[0].item = "";
  assert.equal(defense(s).value, 16);
});
import { readFileSync } from "node:fs";
import {
  type Entry,
  catalogItem,
  catalogAttack,
  unpack,
  searchItems,
} from "./catalog.ts";
const catalog: Entry[] = JSON.parse(
  readFileSync(new URL("./public/items-2014.json", import.meta.url), "utf8"),
);
test("Каталог содержит уникальные предметы и связанные наборы", () => {
  assert.equal(catalog.length, 578);
  assert.equal(new Set(catalog.map((x) => x.id)).size, catalog.length);
  for (const x of catalog) {
    assert.match(x.name, /[а-яё]/i);
    if (x.gearType) assert.equal(x.category, "Доспехи");
    if (x.contents)
      assert.ok(
        unpack(catalog, x, "bag").every(
          (y) => y.parentId === "bag" && y.quantity >= 1,
        ),
      );
  }
  assert.equal(catalog.filter((x) => x.contents).length, 7);
});
test("Поиск по русскому и английскому названию и редкости", () => {
  assert.equal(
    searchItems(catalog, "зелье лечения", "", "")[0].id,
    "potion-of-healing-common",
  );
  assert.equal(
    searchItems(catalog, "bag of holding", "", "magic")[0].name,
    "Сумка хранения",
  );
  assert.equal(
    searchItems(catalog, "клепаный", "Доспехи", "ordinary")[0].id,
    "studded-leather-armor",
  );
});
test("Средний доспех ограничивает бонус ловкости, солнечный клинок даёт +2", () => {
  const s = sample({ bonuses: [] });
  const armor = catalogItem(catalog.find((x) => x.id === "half-plate-armor")!);
  s.items.push(armor);
  s.slots[0].item = armor.id;
  assert.equal(defense(s).value, 17);
  const sword = catalogAttack(
    catalog.find((x) => x.id === "sun-blade")!,
    "dex",
    true,
  );
  assert.equal(attack(s, sword).damage, "1к8+5");
  assert.equal(attack(s, sword).hit, "+8");
});
import { removeItem } from "./inventory.ts";
test("Удаление освобождает слот и сохраняет содержимое и источник", () => {
  const s = sample();
  const outer = row("Рюкзак", { container: true });
  const bag = row("Сумка", { container: true, parentId: outer.id });
  const child = catalogItem(
    catalog.find((x) => x.id === "torch")!,
    10,
    bag.id,
  );
  s.items.push(outer, bag, child);
  s.closed[bagKey(bag.id)] = true;
  s.slots[0].item = bag.id;
  removeItem(s, bag);
  assert.equal(child.parentId, outer.id);
  assert.equal(child.catalogId, "torch");
  assert.equal(child.quantity, 10);
  assert.equal(s.slots[0].item, "");
  assert.equal(s.closed[bagKey(bag.id)], undefined);
  removeItem(s, bag);
  assert.deepEqual(s.items, [outer, child]);
});
import { translateRecords } from "./catalog.ts";
test("Русские памятки для всего каталога, с доступом к оригиналу", () => {
  for (const x of catalog) {
    assert.match(x.summary || "", /[а-яё]/i, x.id);
    const r = catalogItem(x);
    assert.equal(r.text, x.summary);
    assert.equal(r.originalEnglish, x.text);
  }
});
test("Обновление старых карточек сохраняет свои описания и значки", () => {
  const x = catalog.find((x) => x.id === "sun-blade")!;
  const records = [
    {
      id: "a",
      name: "Клинок",
      catalogId: x.id,
      text: x.text,
      itemIcon: "Moon",
    },
    { id: "b", name: "Клинок", catalogId: x.id, text: "Заметка игрока" },
  ];
  translateRecords(records, catalog);
  assert.equal(records[0].text, x.summary);
  assert.equal(records[0].itemIcon, "Moon");
  assert.equal(records[1].text, "Заметка игрока");
  records[0].text = "Новое описание";
  translateRecords(records, catalog);
  assert.equal(records[0].text, "Новое описание");
});
test("Счётчики с лимитом и без него", () => {
  const r = row("Удача", { current: 0, customCounter: true });
  remaining(r, 99);
  assert.equal(r.current, 99);
  r.max = 4;
  remaining(r, 5);
  assert.equal(r.current, 4);
  remaining(r, -1);
  assert.equal(r.current, 0);
});

test("Копия листа имеет нейтральное имя и проверяемую версию", () => {
  const data = JSON.parse(serializeBackup(sample()));
  assert.equal(data.format, "character-sheet");
  assert.equal(data.version, 2);
  assert.throws(() => read(JSON.stringify({ ...data, format: "unknown" })));
  assert.throws(() => read(JSON.stringify({ ...data, version: 3 })));
  assert.throws(() =>
    read(JSON.stringify({ version: 1, format: "legacy", sheet: {} })),
  );
});

test("Эффекты связаны с надетой вещью и не удваиваются при повторной ссылке", () => {
  const s = sample();
  const first = find(s.skills, "stealth")!,
    second = find(s.skills, "sleight of hand")!;
  const before = [first, second].map((x) => check(s, x).value);
  const item = row("Перчатки", {
    skillEffects: [first, second].map((x) => ({
      skillId: x.id,
      type: "bonus",
      value: 5,
    })),
  });
  s.items.push(item);
  const slot = row("Руки", { item: item.id });
  s.slots.push(slot, row("Дубль", { item: item.id }));
  for (const [i, x] of [first, second].entries()) {
    assert.equal(check(s, x).value, before[i] + 5);
    assert.match(check(s, x).detail, /Перчатки \+5/);
  }
  const copy = read(serializeBackup(s)) as Sheet;
  assert.equal(check(copy, first).value, before[0] + 5);
  removeItem(s, item);
  assert.equal(check(s, first).value, before[0]);
  assert.equal(slot.item, "");
});
test("Условное преимущество требует вещи, настройки и активации", () => {
  const s = sample(),
    skill = find(s.skills, "stealth")!;
  s.bonuses = [];
  const item = row("Накидка", {
    needsAttunement: true,
    effectSwitch: "Капюшон",
    skillEffects: [
      { skillId: skill.id, type: "adv", note: "при попытке спрятаться" },
    ],
  });
  s.items.push(item);
  const slot = row("Плечи", { item: item.id }),
    link = row(item.name, { item: item.id, checked: false });
  s.slots.push(slot);
  s.attune.push(link);
  const advantage = () => check(s, skill).adv;
  assert.ok(!advantage());
  item.effectActive = true;
  assert.ok(!advantage());
  link.checked = true;
  assert.match(advantage(), /Накидка · при попытке спрятаться/);
  item.effectActive = false;
  assert.ok(!advantage());
  item.effectActive = true;
  slot.item = "";
  assert.ok(!advantage());
  removeItem(s, item);
  assert.ok(!s.attune.includes(link));
});

import { ensureSlots, suggestSlot, wearInSlot } from "./slots.ts";
test("Старый лист получает недостающие слоты без дублирования своих", () => {
  const s = sample();
  assert.equal(s.slots.length, 11);
  const glove = row("Варежки");
  s.items.push(glove);
  s.slots = [
    ...s.slots.slice(0, 2),
    row("Кисти", { id: "hands", item: glove.id }),
    row("Плечи", { id: "my-cloak" }),
    row("Трофей", { id: "prize" }),
  ];
  const copy = read(serializeBackup(s)) as Sheet;
  ensureSlots(copy.slots);
  assert.equal(copy.slots.length, 12);
  assert.equal(find(copy.slots, "hands")?.item, glove.id);
  assert.equal(find(copy.slots, "my-cloak")?.position, "shoulders");
  assert.equal(find(copy.slots, "prize")?.name, "Трофей");
});
test("Кольца занимают разные слоты, перемещение и снятие не оставляют дублей", () => {
  const s = sample();
  const a = row("Кольцо защиты"),
    b = row("Кольцо тепла");
  s.items.push(a, b);
  assert.equal(suggestSlot(s, a)?.id, "ring1");
  wearInSlot(s, a.id, "ring1");
  assert.equal(suggestSlot(s, b)?.id, "ring2");
  wearInSlot(s, b.id, "ring2");
  const copy = read(serializeBackup(s)) as Sheet;
  assert.equal(find(copy.slots, "ring2")?.item, b.id);
  wearInSlot(copy, a.id, "ring2");
  assert.equal(find(copy.slots, "ring1")?.item, "");
  assert.equal(find(copy.slots, "ring2")?.item, a.id);
  assert.ok(find(copy.items, b.id));
  wearInSlot(copy, a.id, "");
  assert.ok(!copy.slots.some((x) => x.item === a.id));
});
test("Смена слота щита снимает бонус КД", () => {
  const s = sample(),
    item = row("Щит", { shieldAC: 3 });
  s.items.push(item);
  const ac = defense(s).value;
  wearInSlot(s, item.id, "shield");
  assert.equal(defense(s).value, ac + 3);
  wearInSlot(s, item.id, "hands");
  assert.equal(defense(s).value, ac);
  assert.equal(s.hero.shield, false);
});

test("Инвентарь открывается со свёрнутыми сумками независимо от старой копии", () => {
  const s = sample();
  const outer = row("Рюкзак", { container: true }),
    inner = row("Мешок", { container: true, parentId: outer.id }),
    gem = row("Камень", { parentId: inner.id });
  s.items = [outer, inner, gem];
  s.closed[bagKey(outer.id)] = false;
  const open = new Set<string>();
  assert.equal(visibleItems(s, open).length, 1);
  open.add(outer.id);
  assert.equal(visibleItems(s, open).length, 2);
  open.add(inner.id);
  assert.equal(visibleItems(s, open).length, 3);
  assert.equal(visibleItems(s, new Set()).length, 1);
});

import { needsAttunement, attunementHint, applyWearDefaults } from "./wear.ts";
test("Предметы с настройкой помечены в каталоге и переносят требование в инвентарь", () => {
  assert.equal(catalog.filter(needsAttunement).length, 169);
  for (const x of catalog) {
    assert.equal(
      catalogItem(x).needsAttunement,
      /requires attunement/i.test(x.text),
      x.id,
    );
    if (/requires attunement (by|outdoors)/i.test(x.text))
      assert.ok(attunementHint(x), x.id);
  }
  const gloves = row("Воровские перчатки");
  applyWearDefaults(gloves);
  assert.ok(!gloves.needsAttunement);
  assert.match(gloves.wearNote, /невидимы/);
});
test("Памятки и требования добавляются к существующей копии, сохраняя пользовательские настройки", () => {
  const old = row("Плащ", {
    catalogId: "cloak-of-elvenkind",
    catalogLanguage: "ru",
    text: "Своё описание",
  });
  translateRecords([old], catalog);
  assert.ok(old.needsAttunement);
  assert.match(old.wearNote, /помеха на Внимательность/);
  assert.equal(old.text, "Своё описание");
  old.needsAttunement = false;
  old.wearNote = "";
  old.skillEffects = [];
  translateRecords([old], catalog);
  assert.equal(old.wearNote, "");
  assert.equal(old.needsAttunement, false);
  assert.deepEqual(old.skillEffects, []);
  const armor = catalogItem(
    catalog.find((x) => x.id === "glamoured-studded-leather-armor")!,
  );
  assert.match(armor.wearNote, /Бонусным действием/);
  assert.ok(!armor.needsAttunement);
});
import { exportName } from "./lss.ts";
test("Имена файлов копии персонажа и исходного LSS", () => {
  assert.equal(exportName("  Лира  "), "Лира - Чаркипер");
  assert.equal(exportName("Лира: / Звезда?", "LSS"), "Лира Звезда - LSS");
  assert.equal(exportName("..."), "Персонаж - Чаркипер");
});
import {
  balanceInUnits,
  formatGold as gold,
  walletRows,
  defaultMode,
} from "./wallet.ts";
const balanceInCopper = (coins: Sheet["coins"]) =>
  balanceInUnits(coins, "standard");
const formatGold = (total: number | null) => gold(total, "standard");
test("Баланс суммирует пять номиналов без обмена и потери меди", () => {
  const s = sample({
    coins: {
      pp: { value: 1 },
      gp: { value: 3 },
      ep: { value: 1 },
      sp: { value: 2 },
      cp: { value: 1 },
    },
  });
  const original = structuredClone(s.coins);
  assert.equal(balanceInCopper(s.coins), 1371);
  assert.equal(formatGold(balanceInCopper(s.coins)), "13,71");
  assert.deepEqual(s.coins, original);
  assert.equal(formatGold(1), "0,01");
  assert.equal(formatGold(100), "1");
  assert.equal(formatGold(0), "0");
});
test("Кошелёк открывает неполный набор монет и не считает неверную сумму", () => {
  const c = row("Золотые", { id: "gp", quantity: "12", note: "Клад" });
  const rows = walletRows([c]);
  assert.equal(rows.length, 5);
  assert.equal(balanceInCopper(rows), 1200);
  const gp = find(rows, "gp")!;
  gp.quantity = -1;
  assert.equal(balanceInCopper(rows), null);
  gp.quantity = 1.5;
  assert.equal(balanceInCopper(rows), null);
  assert.equal(c.quantity, "12");
  assert.equal(gp.note, "Клад");
});

test("По умолчанию тысяча серебряных равна одной золотой, остальные монеты остаются в листе", () => {
  const s = sample({
    coins: {
      pp: { value: 1 },
      gp: { value: 2 },
      sp: { value: 1 },
      cp: { value: 5 },
    },
  });
  const amount = (n: number) =>
    gold(
      balanceInUnits([row("Серебро", { id: "sp", quantity: n })], defaultMode),
      defaultMode,
    );
  assert.equal(amount(1), "0,001");
  assert.equal(amount(1000), "1");
  assert.equal(amount(999), "0,999");
  assert.equal(amount(1250), "1,25");
  assert.equal(
    gold(balanceInUnits(s.coins, defaultMode), defaultMode),
    "2,001",
  );
  s.currencyMode = "standard";
  const copy = read(serializeBackup(s)) as Sheet;
  assert.equal(copy.currencyMode, "standard");
  assert.deepEqual(copy.coins, s.coins);
  assert.equal(
    gold(balanceInUnits(copy.coins, copy.currencyMode!), copy.currencyMode!),
    "12,15",
  );
});
import { changeHealth } from "./health.ts";
test("Damage consumes temporary HP first, healing preserves them", () => {
  const full = { hp: 45, max: 45, temp: 8 };
  assert.deepEqual(changeHealth(full, -3), { ...full, temp: 5 });
  assert.deepEqual(changeHealth(full, -12), { hp: 41, max: 45, temp: 0 });
  assert.deepEqual(changeHealth(full, -80), { hp: 0, max: 45, temp: 0 });
  assert.deepEqual(changeHealth({ ...full, hp: 40 }, 12), full);
});
