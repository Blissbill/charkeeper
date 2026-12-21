import { read } from "./lss.ts";
import { row, type Sheet } from "./model.ts";
export function demo() {
  const value = (value: any) => ({ value });
  const doc = (...lines: string[]) => ({
    value: {
      data: {
        type: "doc",
        content: lines.map((t) => ({
          type: t.startsWith("#") ? "divider" : "paragraph",
          content: [{ type: "text", text: t.replace("#", "") }],
        })),
      },
    },
  });
  const s = read(
    JSON.stringify({
      version: "2",
      jsonType: "character",
      spells: { edition: "2014", prepared: ["light"] },
      data: JSON.stringify({
        name: value("Лира"),
        info: {
          race: value("Эльф"),
          level: value(6),
          charClass: value("Плут (Следопыт) 5 / Бард 1"),
        },
        stats: Object.fromEntries(
          ["str", "dex", "con", "int", "wis", "cha"].map((k, i) => [
            k,
            { score: [10, 18, 14, 12, 13, 16][i] },
          ]),
        ),
        saves: { dex: { isProf: true }, int: { isProf: true } },
        skills: {
          athletics: { isProf: 1 },
          stealth: { isProf: 2 },
          perception: { isProf: 1 },
          persuasion: { isProf: 2 },
          insight: { isProf: 1 },
          "sleight of hand": { isProf: 1 },
        },
        vitality: {
          ac: value("12+[DEX]"),
          speed: value(35),
          "hp-current": value(41),
          "hp-max": value(44),
          "hit-die": value("d8"),
          darkvision: value(60),
        },
        spellsInfo: { base: { code: "cha" } },
        spells: { "slots-1": { value: 2, filled: 0 } },
        weaponsList: ["Клинок рассвета", "Ледяная рапира", "Кинжал"].map(
          (name, i) => ({
            name: value(name),
            ability: "dex",
            isProf: true,
            dmg: value((i === 2 ? "1d4" : "1d8") + "+[DEX]"),
          }),
        ),
        text: {
          traits: doc(
            "#ЭЛЬФ",
            "Ночное зрение: 60 фт.",
            "Чуткий слух",
            "Лесной шаг",
            "#ПЛУТ 1",
            "Скрытая атака 3к6",
            "#ПЛУТ 2",
            "Хитрое действие: в свой ход можно использовать бонусное действие для рывка, отхода или засады.",
            "#ПЛУТ 3",
            "Быстрый шаг",
            "Точное прицеливание",
            "Лёгкое движение",
            "#ПЛУТ 5",
            "Невероятное уклонение: реакция",
            "#БАРД 1",
            "Бардовское вдохновение",
            "Песнь странника",
          ),
          equipment: doc("Клёпаный доспех", "Компас"),
          prof: doc("#Языки", "Общий, эльфийский"),
          "notes-1": doc("Найти дорогу к старому маяку."),
        },
      }),
    }),
  ) as Sheet;
  s.slots[0].item = s.items[0].id;
  const bag = row("Рюкзак путешественника", { container: true, quantity: 1 });
  const pouch = row("Кожаный мешочек", {
    container: true,
    parentId: bag.id,
    quantity: 1,
  });
  s.items.push(
    bag,
    row("Спальный мешок", { parentId: bag.id, quantity: 1 }),
    row("Факелы", { parentId: bag.id, quantity: 10 }),
    row("Рационы", { parentId: bag.id, quantity: 5 }),
    row("Бурдюк", { parentId: bag.id, quantity: 1 }),
    pouch,
    row("Рубин", { parentId: pouch.id, quantity: 2 }),
    row("Изумруд", { parentId: pouch.id, quantity: 1 }),
  );
  const r = row("Бардовское вдохновение", {
    current: 3,
    max: 3,
    rest: "Продолжительный",
  });
  s.resources.push(r);
  s.abilities.find((x) => x.name === r.name)!.rid = r.id;
  Object.assign(s.abilities[3], {
    source: "Плут",
    action: "При попадании",
    short: "3к6",
    text: "Один раз за ход вы можете нанести **дополнительный урон** одной цели, если атаковали с преимуществом.\n\nИспользуйте дальнобойное оружие или оружие со свойством *фехтовальное*.\n\n### Условия\n\n- Проверьте положение союзников.\n- Учитывайте помеху при атаке.",
  });
  Object.assign(s.spells[0], { name: "Свет", level: 0 });
  return s;
}
