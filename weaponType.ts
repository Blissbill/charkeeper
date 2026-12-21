export const weaponLabels: Record<string, string> = {
  sword: "Меч",
  sun: "Солнечный клинок",
  storm: "Громовой клинок",
  dagger: "Кинжал",
  rapier: "Рапира",
  bow: "Лук",
  crossbow: "Арбалет",
  axe: "Топор",
  hammer: "Молот",
  spear: "Копьё",
  staff: "Посох",
  magic: "Магия",
  other: "Прочее",
};
export function weaponType(name: string, choice?: string) {
  if (choice && Object.hasOwn(weaponLabels, choice)) return choice;
  const rules: [RegExp, string][] = [
    [/арбалет|crossbow/i, "crossbow"],
    [/лук|bow/i, "bow"],
    [/кинжал|нож|dagger/i, "dagger"],
    [/рапир|rapier/i, "rapier"],
    [/топор|секир|axe/i, "axe"],
    [/молот|булав|hammer|mace/i, "hammer"],
    [/копь|пик[аи]|spear|javelin/i, "spear"],
    [/посох|staff/i, "staff"],
    [/громов|ледян|booming/i, "storm"],
    [/солнеч|рассвет|sun blade/i, "sun"],
    [/меч|клин|сабл|sword/i, "sword"],
    [/луч|сгусток|огонь|blast|bolt/i, "magic"],
  ];
  return rules.find(([pattern]) => pattern.test(name))?.[1] || "other";
}
