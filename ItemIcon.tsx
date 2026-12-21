import { useState } from "react";
import {
  Shield,
  Shirt,
  Footprints,
  Hand,
  Crown,
  Glasses,
  CircleDot,
  Watch,
  Gem,
  Diamond,
  Coins,
  KeyRound,
  Lock,
  Axe,
  Pickaxe,
  Hammer,
  Sword,
  Swords,
  Crosshair,
  Target,
  WandSparkles,
  Scroll,
  BookOpen,
  Notebook,
  Feather,
  PenTool,
  Map,
  Compass,
  Telescope,
  Eye,
  Hourglass,
  Backpack,
  ShoppingBag,
  Box,
  Barrel,
  Briefcase,
  Wallet,
  Package,
  Boxes,
  Wrench,
  Scissors,
  Shovel,
  Cable,
  Tent,
  BedSingle,
  Mountain,
  Lamp,
  Flame,
  Snowflake,
  Zap,
  Sun,
  Moon,
  Star,
  Sparkles,
  Skull,
  FlaskConical,
  TestTube,
  Pill,
  HeartPulse,
  Heart,
  Droplet,
  GlassWater,
  Wine,
  CookingPot,
  Utensils,
  Apple,
  Beef,
  Carrot,
  Leaf,
  Flower2,
  TreePine,
  Music,
  Dice6,
  Bell,
  Anchor,
  Ship,
  PawPrint,
  Cat,
  Bone,
  Fish,
  Shell,
  Flag,
  Castle,
  DoorOpen,
  Paintbrush,
  Magnet,
  type LucideIcon,
} from "lucide-react";
const library: [string, string, LucideIcon, RegExp?][] = [
  ["Shield", "Щит", Shield, /(?:^|[^а-яё])щит/i],
  [
    "Shirt",
    "Одежда",
    Shirt,
    /доспех|лат[ыа]|кольчуг|кирас|одежд|ряс|плащ|роба|рубах|облачени/i,
  ],
  ["Footprints", "Сапоги", Footprints, /сапог|ботин|туфл/i],
  ["Hand", "Перчатки", Hand, /перчат|рукавиц/i],
  ["Crown", "Корона", Crown, /корон|венец|шлем/i],
  ["Glasses", "Очки", Glasses, /очки|линз/i],
  ["CircleDot", "Кольцо", CircleDot, /кольцо|кольца|перстень/i],
  ["Watch", "Часы", Watch, /час[ыа]/i],
  ["Gem", "Самоцвет", Gem, /амулет|ожерель|самоцвет|кристалл|талисман/i],
  ["Diamond", "Алмаз", Diamond, /алмаз|бриллиант/i],
  ["Coins", "Монеты", Coins, /монет|золот[ао]/i],
  ["KeyRound", "Ключ", KeyRound, /ключ/i],
  ["Lock", "Замок", Lock, /замок|замк/i],
  ["Axe", "Топор", Axe, /топор|секир/i],
  ["Pickaxe", "Кирка", Pickaxe, /кирк/i],
  ["Hammer", "Молот", Hammer, /молот|кувалд/i],
  ["Sword", "Клинок", Sword, /меч|клин|кинжал|нож|рапир|сабл|скимитар/i],
  [
    "Swords",
    "Оружие",
    Swords,
    /копь|пик[аи]|посох|палиц|дубин|алебард|булав|глеф/i,
  ],
  ["Crosshair", "Арбалет", Crosshair, /арбалет|болт/i],
  ["Target", "Лук", Target, /лук|стрел|пращ|дротик/i],
  ["WandSparkles", "Жезл", WandSparkles, /палочк|жезл/i],
  ["Scroll", "Свиток", Scroll, /свит|пергамент|бумаг/i],
  ["BookOpen", "Книга", BookOpen, /книг|том/i],
  ["Notebook", "Дневник", Notebook, /дневник|запис/i],
  ["Feather", "Перо", Feather, /перо|перья/i],
  ["PenTool", "Чернила", PenTool, /чернил|каллиграф/i],
  ["Map", "Карта", Map, /карт[ауо]|атлас/i],
  ["Compass", "Компас", Compass, /компас|навигатор/i],
  ["Telescope", "Подзорная труба", Telescope, /подзорн|телескоп/i],
  ["Eye", "Глаз", Eye, /глаз|око/i],
  ["Hourglass", "Песок", Hourglass, /песок|песочн/i],
  ["Backpack", "Рюкзак", Backpack, /рюкзак|набор/i],
  ["ShoppingBag", "Сумка", ShoppingBag, /сумк|мешо[кч]|кошел/i],
  ["Box", "Сундук", Box, /сундук|ящик|короб/i],
  ["Barrel", "Бочка", Barrel, /бочк|бочон/i],
  ["Briefcase", "Чемодан", Briefcase, /чемодан|кейс/i],
  ["Wallet", "Кошель", Wallet, /кошель/i],
  ["Package", "Предмет", Package],
  ["Boxes", "Запасы", Boxes],
  ["Wrench", "Инструменты", Wrench, /инструмент|принадлежност/i],
  ["Scissors", "Ножницы", Scissors, /ножниц/i],
  ["Shovel", "Лопата", Shovel, /лопат/i],
  ["Cable", "Верёвка", Cable, /вер[её]в|цепь|шнур|беч[её]в/i],
  ["Tent", "Палатка", Tent, /палатк|шат[её]р/i],
  ["BedSingle", "Постель", BedSingle, /одеял|постел/i],
  ["Mountain", "Горы", Mountain, /горн|скалолаз/i],
  ["Lamp", "Фонарь", Lamp, /фонар|ламп/i],
  ["Flame", "Огонь", Flame, /огн|факел|плам|свеч|трут/i],
  ["Snowflake", "Лёд", Snowflake, /лед|л[её]д|холод|мороз/i],
  ["Zap", "Молния", Zap, /молни|гром/i],
  ["Sun", "Солнце", Sun, /солн|свет/i],
  ["Moon", "Луна", Moon, /лун/i],
  ["Star", "Звезда", Star, /звезд|зв[её]зд/i],
  ["Sparkles", "Магия", Sparkles, /маги|волшеб/i],
  ["Skull", "Яд", Skull, /яд$|яда|отрав|череп/i],
  ["FlaskConical", "Зелье", FlaskConical, /зель|эликсир|склян|кислот|алхим/i],
  ["TestTube", "Флакон", TestTube, /флакон|пробир/i],
  ["Pill", "Лекарство", Pill, /лекар|противояд/i],
  ["HeartPulse", "Лечение", HeartPulse, /целител|лечен|исцелен/i],
  ["Heart", "Сердце", Heart, /сердц/i],
  ["Droplet", "Капля", Droplet, /масл|жидк/i],
  ["GlassWater", "Вода", GlassWater, /вод[аыу]|бурдюк|фляг/i],
  ["Wine", "Вино", Wine, /бутыл|вино|кубок/i],
  ["CookingPot", "Котелок", CookingPot, /кот[её]л|повар/i],
  ["Utensils", "Посуда", Utensils, /посуд|кружк/i],
  ["Apple", "Еда", Apple, /рацион|провиз|яблок/i],
  ["Beef", "Мясо", Beef, /мясо/i],
  ["Carrot", "Морковь", Carrot, /морков/i],
  ["Leaf", "Травы", Leaf, /трав|лист/i],
  ["Flower2", "Цветок", Flower2, /цветок|цветы/i],
  ["TreePine", "Дерево", TreePine, /дерев|лес/i],
  [
    "Music",
    "Музыка",
    Music,
    /флейт|лютн|лира|барабан|рожок|волын|виол|цимбал|свирел|шалм/i,
  ],
  ["Dice6", "Кости", Dice6, /игральн/i],
  ["Bell", "Колокол", Bell, /колокол|свисток/i],
  ["Anchor", "Якорь", Anchor, /якор|крюк/i],
  ["Ship", "Корабль", Ship, /кораб|галер|парус|лодк|драккар/i],
  [
    "PawPrint",
    "Животное",
    PawPrint,
    /лошад|конь|пони|слон|мастиф|мул|ос[её]л|верблюд|седло/i,
  ],
  ["Cat", "Кот", Cat],
  ["Bone", "Кость", Bone, /кость/i],
  ["Fish", "Рыба", Fish, /рыб/i],
  ["Shell", "Раковина", Shell, /ракуш/i],
  ["Flag", "Флаг", Flag, /флаг|знамя/i],
  ["Castle", "Крепость", Castle, /крепост|башн/i],
  ["DoorOpen", "Дверь", DoorOpen, /дверь|портал/i],
  ["Paintbrush", "Кисть", Paintbrush, /худож|кисть/i],
  ["Magnet", "Магнит", Magnet, /магнит/i],
];
type Item = {
  name: string;
  itemIcon?: string;
  customCounter?: boolean;
  container?: boolean;
  gearType?: string;
  category?: string;
  properties?: string;
  rarity?: string;
};
function resolve(x: Item) {
  const manual = library.find(([id]) => id === x.itemIcon);
  if (manual) return manual[2];
  if (x.customCounter) return Star;
  if (x.gearType === "shield") return Shield;
  if (x.gearType === "armor") return Shirt;
  if (/песочные часы/i.test(x.name)) return Hourglass;
  if (/спальный мешок/i.test(x.name)) return BedSingle;
  if (/противояд/i.test(x.name)) return Pill;
  return (
    library.find(([, , , match]) => match?.test(x.name))?.[2] ||
    (x.container
      ? Backpack
      : (x.category || x.properties)?.startsWith("Оружие")
        ? Sword
        : x.rarity
          ? Sparkles
          : Package)
  );
}
export function ItemIcon({ item }: { item: Item }) {
  const Icon = resolve(item);
  return <Icon aria-hidden className="item-glyph" />;
}
export function ItemPicker({
  item,
  change,
  label = "Значок предмета",
}: {
  label?: string;
  item: Item;
  change: (value: string) => void;
}) {
  const [query, search] = useState("");
  const norm = (s: string) => s.toLowerCase().replace(/ё/g, "е").trim();
  const results = library.filter(
    ([id, label, , pattern]) =>
      norm(label + " " + id).includes(norm(query)) ||
      pattern?.test(query.trim()),
  );
  return (
    <details className="item-picker">
      <summary>
        <ItemIcon item={item} /> {label} ·{" "}
        {library.find(([id]) => id === item.itemIcon)?.[1] || "Авто"}
      </summary>
      <div>
        <button
          type="button"
          aria-pressed={!item.itemIcon}
          onClick={() => change("")}
        >
          Авто
        </button>
        <input
          type="search"
          aria-label="Поиск значка"
          placeholder="Поиск значка"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      <div className="glyphs">
        {results.map(([id, label, Icon]) => (
          <button
            type="button"
            key={id}
            title={label}
            aria-label={label}
            aria-pressed={id === item.itemIcon}
            onClick={() => change(id)}
          >
            <Icon />
          </button>
        ))}
      </div>
      {!results.length && <p>Значков не найдено</p>}
    </details>
  );
}
