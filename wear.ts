import type { Row } from "./model.ts";
import type { Entry } from "./catalog.ts";

const notes: Record<string, string> = {
  "glamoured-studded-leather-armor":
    "Бонусным действием придайте доспеху вид одежды или другого доспеха.",
  "cloak-of-elvenkind":
    "Преимущество на Скрытность, когда прячетесь. У наблюдателей помеха на Внимательность при попытке вас увидеть.",
  "boots-of-elvenkind":
    "Шаги бесшумны. Преимущество на Скрытность, когда нужно двигаться тихо.",
  "cloak-of-displacement":
    "Атаки по вам с помехой. После получения урона эффект пропадает до начала вашего следующего хода.",
  "cloak-of-the-manta-ray":
    "С поднятым капюшоном можно дышать под водой и плавать со скоростью 60 футов.",
  "cloak-of-the-bat":
    "Преимущество на Скрытность. В тусклом свете и темноте доступен полёт, пока держите края плаща.",
  "cloak-of-arachnida":
    "Сопротивление яду, лазание по стенам и потолку, свободное движение в паутине.",
  "adamantine-armor": "Критические попадания по вам становятся обычными.",
  "mithral-armor": "Нет помехи Скрытности и требования к Силе от доспеха.",
  "animated-shield":
    "Бонусным действием оживите щит на минуту. Руки остаются свободными.",
  "ring-of-regeneration":
    "Пока у вас есть хотя бы один хит, вы постепенно исцеляетесь и можете восстановить утраченные части тела.",
  "ring-of-spell-storing":
    "Хранит до пяти уровней заклинаний. Носитель может применить сохранённое заклинание с параметрами исходного заклинателя.",
  "ring-of-x-ray-vision":
    "Действием на минуту получите зрение сквозь предметы. Свинец непрозрачен. Повтор до отдыха грозит истощением.",
  "ring-of-warmth": "Сопротивление урону холодом и защита от сильного мороза.",
  "ring-of-water-walking":
    "Можно стоять и перемещаться по поверхности жидкости.",
  "ring-of-feather-falling": "При падении вы плавно опускаетесь без урона.",
  "ring-of-free-action":
    "Труднопроходимая местность не замедляет. Магия не может замедлить, парализовать или опутать вас.",
  "ring-of-invisibility":
    "Действием станьте невидимым до атаки, заклинания, снятия кольца или прекращения эффекта бонусным действием.",
  "ring-of-evasion":
    "Реакцией потратьте заряд, чтобы превратить провал спасброска Ловкости в успех.",
  "ring-of-mind-shielding":
    "Защита от чтения мыслей, определения лжи, мировоззрения и типа существа. Телепатия только с вашего согласия.",
  "gloves-of-swimming-and-climbing":
    "Плавание и лазание не требуют дополнительного перемещения.",
  "gloves-of-missile-snaring":
    "Реакцией уменьшите урон от дальнобойной атаки оружием. При снижении до нуля можно поймать снаряд свободной рукой.",
  "boots-of-speed":
    "Бонусным действием удвойте скорость ходьбы. Провоцированные атаки по вам с помехой.",
  "boots-of-the-winterlands":
    "Сопротивление холоду. Снег и лёд не замедляют движение.",
  "hat-of-disguise":
    "Можно по желанию накладывать «Маскировку». При снятии шляпы эффект прекращается.",
  "helm-of-comprehending-languages":
    "Действием наложите «Понимание языков» по желанию.",
  "mantle-of-spell-resistance": "Преимущество на спасброски от заклинаний.",
  "necklace-of-adaptation":
    "Можно дышать в любой среде. Преимущество на спасброски от вредных газов и испарений.",
  "periapt-of-health":
    "Пока амулет надет, вы не можете заболеть. Имеющиеся болезни подавлены.",
  "slippers-of-spider-climbing":
    "Можно ходить по стенам и потолкам, оставляя руки свободными. Не работает на скользких поверхностях.",
  "brooch-of-shielding":
    "Сопротивление урону силовым полем и иммунитет к «Волшебной стреле».",
  "eyes-of-the-eagle":
    "Преимущество на проверки Внимательности, основанные на зрении.",
  "sun-blade":
    "Бонусным действием зажгите или погасите клинок. Он излучает солнечный свет и наносит дополнительный урон нежити.",
};

export function needsAttunement(x: Entry) {
  return (
    /Требуется настройка/i.test(x.properties) ||
    /requires attunement/i.test(x.text)
  );
}

const limitations: Record<string, string> = {
  "by a dwarf": "Только для дварфа",
  "by a paladin": "Только для паладина",
  "by a cleric, druid, or paladin": "Для жреца, друида или паладина",
  "by a spellcaster": "Только для заклинателя",
  "outdoors at night": "Ночью под открытым небом",
  "by a sorcerer, warlock, or wizard": "Для чародея, колдуна или волшебника",
  "by a bard, cleric, druid, sorcerer, warlock, or wizard":
    "Для барда, жреца, друида, чародея, колдуна или волшебника",
  "by a druid, sorcerer, warlock, or wizard":
    "Для друида, чародея, колдуна или волшебника",
  "by a bard, cleric, or druid": "Для барда, жреца или друида",
  "by a cleric, druid, or warlock": "Для жреца, друида или колдуна",
  "by a druid": "Только для друида",
  "by a creature of good alignment": "Только для существ доброго мировоззрения",
  "by a creature of evil alignment": "Только для существ злого мировоззрения",
};
export function attunementHint(x: Entry) {
  if (x.id === "hammer-of-thunderbolts")
    return "Для дополнительных свойств нужны пояс силы великана и рукавицы силы огра";
  const condition = x.text.match(/requires attunement ([^)]+)\)/i)?.[1];
  return condition ? limitations[condition] || "" : "";
}

export function applyWearDefaults(item: Row, entry?: Entry) {
  // Пустая строка и false означают явный выбор пользователя.
  if (!entry) {
    if (
      !item.catalogId &&
      /^(воровские перчатки|перчатки воровства|gloves of thievery)$/i.test(
        item.name.trim(),
      )
    )
      item.wearNote ??= "Пока перчатки надеты, они невидимы.";
    return;
  }
  item.needsAttunement ??= needsAttunement(entry);
  item.attunementHint ??= attunementHint(entry);
  let note = notes[entry.id];
  if (!note && entry.rarity && entry.summary) {
    const summary = entry.summary.trim();
    const description = summary.replace(/^[+−-]\d+ [^.]{1,34}\.\s*/, "");
    if (
      /преимущ|помех|сопротив|невидим|иммунитет|действием|реакцией|можете|можно |позволяет|не требует|не нужно|дыш|свободно|защищает/i.test(
        description,
      )
    ) {
      note =
        description.length <= 155
          ? description
          : description.slice(0, 150).replace(/\s+\S*$/, "") + "…";
    }
  }
  item.wearNote ??= note || "";
  if (entry.id === "cloak-of-elvenkind") {
    item.effectSwitch ??= "Капюшон поднят";
    item.skillEffects ??= [
      { skillId: "stealth", type: "adv", note: "только чтобы спрятаться" },
    ];
  }
}
