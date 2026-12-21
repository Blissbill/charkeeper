import { needsAttunement, attunementHint } from "./wear.ts";
import { ItemIcon } from "./ItemIcon.tsx";
import { useEffect, useState, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Package,
  Backpack,
  Sparkles,
  Shield,
  Sword,
  Plus,
} from "lucide-react";
import {
  loadCatalog,
  catalogItem,
  catalogAttack,
  unpack,
  searchItems,
  type Entry,
} from "./catalog.ts";
import { type Sheet, type Row, labels, attack } from "./model.ts";
import { destinations } from "./inventory.ts";

export function Catalog({
  sheet,
  onAdd,
  editing,
}: {
  sheet: Sheet;
  onAdd: (kind: string, rows: Row[]) => void;
  editing: boolean;
}) {
  const [entries, load] = useState<Entry[]>([]),
    [error, setError] = useState(false),
    [query, search] = useState(""),
    [category, choose] = useState(""),
    [tuning, tune] = useState(false),
    [rarity, filter] = useState(""),
    [limit, more] = useState(40),
    [current, select] = useState<Entry>(),
    [quantity, amount] = useState(1),
    [parent, store] = useState(""),
    [base, stat] = useState("str"),
    [rank, train] = useState(false);
  const root = useRef<HTMLDivElement>(null),
    offset = useRef(0);
  useEffect(() => {
    loadCatalog()
      .then((rows: Entry[]) =>
        load([...rows].sort((a, b) => a.name.localeCompare(b.name, "ru"))),
      )
      .catch(() => setError(true));
  }, []);
  function pick(x?: Entry) {
    const article = root.current?.closest("article");
    if (x) {
      offset.current = article?.scrollTop || 0;
      stat(x.base || "str");
      train(false);
      amount(1);
      store("");
    }
    select(x);
    requestAnimationFrame(() => {
      if (article) article.scrollTop = x ? 0 : offset.current;
    });
  }
  if (error)
    return (
      <p>
        Не удалось открыть каталог. Проверьте доступ к локальному приложению.
      </p>
    );
  if (!entries.length) return <p>Открываю каталог…</p>;
  const found = searchItems(entries, query, category, rarity).filter(
    (z) => !tuning || needsAttunement(z),
  );
  const x = current;
  if (!x)
    return (
      <div ref={root} className="catalog">
        <small>SRD 5.1 · Правила 2014</small>
        <h2>Каталог предметов</h2>
        <input
          type="search"
          aria-label="Поиск предметов"
          placeholder="Название на русском или английском"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            more(40);
          }}
        />
        <div className="paired">
          <select
            aria-label="Категория"
            value={category}
            onChange={(e) => {
              choose(e.target.value);
              more(40);
            }}
          >
            <option value="">Все категории</option>
            {[...new Set(entries.map((z) => z.category))]
              .sort((a, b) => a.localeCompare(b, "ru"))
              .map((v) => (
                <option key={v}>{v}</option>
              ))}
          </select>
          <select
            aria-label="Редкость"
            value={rarity}
            onChange={(e) => {
              filter(e.target.value);
              more(40);
            }}
          >
            <option value="">Все предметы</option>
            <option value="ordinary">Немагические</option>
            <option value="magic">Магические</option>
            {[
              "Обычный",
              "Необычный",
              "Редкий",
              "Очень редкий",
              "Легендарный",
              "Артефакт",
              "Разная редкость",
            ]
              .filter((v) => entries.some((z) => z.rarity === v))
              .map((v) => (
                <option key={v}>{v}</option>
              ))}
          </select>
        </div>
        <label className="tune-filter">
          <input
            type="checkbox"
            checked={tuning}
            onChange={(ev) => {
              tune(ev.target.checked);
              more(40);
            }}
          />
          Только требующие настройки
        </label>
        <div className="catalog-total">
          <small>
            Найдено · {found.length} из {entries.length}
          </small>
          <button
            onClick={() => {
              search("");
              choose("");
              filter("");
              tune(false);
              more(40);
            }}
          >
            Сбросить
          </button>
        </div>
        {found.slice(0, limit).map((z) => {
          return (
            <button
              className="catalog-result"
              key={z.id}
              onClick={() => pick(z)}
            >
              <ItemIcon item={z} />
              <span>
                {z.name}
                <small>
                  {z.category} ·{" "}
                  {z.rarity || z.properties.split(" · ")[0] || z.en}
                  {needsAttunement(z) && (
                    <span className="tune-tag">Нужна настройка</span>
                  )}
                </small>
              </span>
              <ChevronRight />
            </button>
          );
        })}
        {found.length > limit && (
          <button className="outline" onClick={() => more(limit + 40)}>
            Ещё {Math.min(40, found.length - limit)}
          </button>
        )}
      </div>
    );
  const item = catalogItem(x, quantity, parent);
  const inside = unpack(entries, x, item.id);
  const weapon = catalogAttack(x, base, rank),
    result = attack(sheet, weapon);
  const valid = Number.isSafeInteger(quantity) && quantity >= 1;
  return (
    <div ref={root} className="catalog">
      <button className="catalog-back" onClick={() => pick()}>
        <ChevronLeft />К результатам
      </button>
      <h2>{x.name}</h2>
      <small>{x.en} · SRD 5.1</small>
      <p className="hint">
        {item.properties.replace(" · Требуется настройка", "")}
      </p>
      {x.rarity && (
        <p className={item.needsAttunement ? "tune-tag" : "hint"}>
          {item.needsAttunement
            ? "Требуется настройка"
            : "Настройка не требуется"}
          {attunementHint(x) && " · " + attunementHint(x)}
        </p>
      )}
      {editing && <p>Запись добавится в черновик. Затем сохраните лист.</p>}
      <div className="paired">
        {!inside.length && (
          <label>
            Количество
            <input
              type="number"
              min="1"
              value={quantity || ""}
              onChange={(e) => amount(Number(e.target.value))}
            />
          </label>
        )}
        <label>
          Куда положить
          <select
            aria-label="Куда положить"
            value={parent}
            onChange={(e) => store(e.target.value)}
          >
            <option value="">Вне контейнера</option>
            {destinations(sheet.items, item).map((y) => (
              <option key={y.id} value={y.id}>
                {y.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button
        className="primary"
        disabled={!valid}
        onClick={() => onAdd("items", [item, ...inside])}
      >
        <Plus />
        {inside.length ? "Добавить набор с содержимым" : "Добавить в вещи"}
      </button>
      {(x.base || (x.category === "Оружие" && x.id === "net")) && (
        <details>
          <summary>Добавить как атаку</summary>
          <label>
            Характеристика
            <select
              aria-label="Характеристика"
              value={base}
              onChange={(e) => stat(e.target.value)}
            >
              {Object.entries(labels).map(([key, title]) => (
                <option key={key} value={key}>
                  {title}
                </option>
              ))}
            </select>
          </label>
          <div className="bag-check">
            <label>
              <input
                type="checkbox"
                checked={rank}
                onChange={(e) => train(e.target.checked)}
              />
              Владение
            </label>
          </div>
          <p>
            Атака {result.hit} · Урон {result.damage}
          </p>
          <button
            className="outline"
            onClick={() => onAdd("weapons", [weapon])}
          >
            Добавить только атаку
          </button>
        </details>
      )}
      {inside.length > 0 && (
        <>
          <h3>Содержимое</h3>
          {inside.map((y) => (
            <div className="catalog-total" key={y.id}>
              {y.name}
              <b>×{y.quantity}</b>
            </div>
          ))}
        </>
      )}
      {x.summary && <p className="catalog-summary">{x.summary}</p>}
      {x.text && (
        <details className="original-en">
          <summary>Оригинал SRD · EN</summary>
          <div lang="en" style={{ whiteSpace: "pre-wrap" }}>
            {x.text}
          </div>
        </details>
      )}
    </div>
  );
}
