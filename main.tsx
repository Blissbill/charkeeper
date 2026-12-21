import { HealthButton, HealthPanel } from "./HealthPanel.tsx";
import { coinRate, defaultMode } from "./wallet.ts";
import { Balance, Wallet } from "./WalletPanel.tsx";
import { ItemIcon, ItemPicker } from "./ItemIcon.tsx";
import { Catalog } from "./CatalogView.tsx";
import { DefenseDetails, EquipmentFields, ShieldSelect } from "./Defense.tsx";
import { wearInSlot, suggestSlot } from "./slots.ts";
import { shieldChoice, selectShield, manualShield, equipped } from "./model.ts";
import { localize } from "./catalog.ts";
import { Inventory, CatalogMark } from "./InventoryView.tsx";
import { ancestors, destinations, removeItem } from "./inventory.ts";
import { WeaponIcon, WeaponPicker } from "./WeaponIcon.tsx";
import { weaponType, weaponLabels } from "./weaponType.ts";
import { inspirationCount } from "./model.ts";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Markdown from "react-markdown";
import {
  Shield,
  Zap,
  Footprints,
  Star,
  Eye,
  BicepsFlexed,
  Feather,
  HeartPulse,
  Brain,
  Sun,
  ScrollText,
  Flame,
  BaggageClaim,
  BookOpen,
  Pencil,
  Ellipsis,
  ChevronDown,
  ChevronRight,
  Plus,
  X,
  Check,
  Funnel,
  Sword,
  Shirt,
  Sparkles,
  Target,
  Minus,
  Upload,
  BookMarked,
  Cat,
  Wind,
  Orbit,
  ArrowUp,
  ArrowDown,
  Trash2,
  Lightbulb,
  Backpack,
} from "lucide-react";
import "@fontsource/pt-serif/400.css";
import "@fontsource/pt-serif/700.css";
import "@fontsource/pt-serif/400-italic.css";
import "./style.css";
import "./desktop.css";
import {
  row,
  type Row,
  type Sheet,
  labels,
  find,
  mod,
  calc,
  sign,
  check,
  attack,
  defense,
  move,
  remaining,
  bonus,
  effectStatus,
  skillEffects,
} from "./model.ts";
import { CharacterList, backup } from "./CharacterList.tsx";
import { read, exportName, spell } from "./lss.ts";
import { EffectEditor, ItemControls } from "./GearEffects.tsx";
import { demo } from "./demo.ts";
import {
  removeSheet,
  persist,
  all,
  set,
  setting,
  download,
} from "./storage.ts";
const icons: Record<string, typeof Star> = {
  star: Star,
  cat: Cat,
  sword: Sword,
  shield: Shield,
  flame: Flame,
  feather: Feather,
  spark: Sparkles,
  target: Target,
  wind: Wind,
  orbit: Orbit,
  eye: Eye,
  book: BookOpen,
};
const Icon = ({ name }: { name: string }) => {
  const I = icons[name] || Sparkles;
  return <I />;
};
const tabs = ["Лист", "Магия", "Вещи", "Заметки"];
const ranks = ["Нет владения", "Владение", "Компетентность"];
const filters = ["Все", "С владением", "Компетентность", "С преимуществом"];
const titles: Record<string, string> = {
  hero: "Персонаж",
  stats: "Характеристика",
  skills: "Навык",
  items: "Предмет",
  groups: "Раздел",
  abilities: "Способность",
  resources: "Ресурс",
  slots: "Слот",
  notes: "Заметка",
  weapons: "Оружие",
  coins: "Монеты",
  attune: "Настройка",
  spells: "Заклинание",
  lore: "Сведения",
};
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(^::: [^\n]+\n[\s\S]*?^:::$)/gm).map((part, i) =>
        i % 2 ? (
          <details key={i}>
            <summary>{part.split("\n")[0].slice(4)}</summary>
            <Rich text={part.split("\n").slice(1, -1).join("\n")} />
          </details>
        ) : (
          <Markdown
            key={i}
            skipHtml
            allowedElements={[
              "p",
              "strong",
              "em",
              "ul",
              "li",
              "ol",
              "h1",
              "h2",
              "h3",
              "h4",
              "blockquote",
              "code",
              "pre",
              "br",
              "hr",
            ]}
            unwrapDisallowed
          >
            {part}
          </Markdown>
        ),
      )}
    </>
  );
}
function OfflineStatus() {
  const [state, setState] = useState("");
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    let mounted = true;
    navigator.serviceWorker.ready.then((reg) => {
      if (!mounted || reg.scope !== new URL("./", document.baseURI).href)
        return;
      setState(
        reg.waiting
          ? "Обновление готово. Закройте все вкладки CharKeeper и откройте приложение снова."
          : "Лист и каталог доступны без сети",
      );
    });
    return () => {
      mounted = false;
    };
  }, []);
  return state ? <small role="status">{state}</small> : null;
}
function Panel({
  close,
  children,
}: {
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!,
      trigger = document.activeElement as HTMLElement,
      y = scrollY;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = "";
      trigger?.focus({ preventScroll: true });
      window.scrollTo(0, y);
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="inside">
        <button className="close" aria-label="Закрыть" onClick={close}>
          <X />
        </button>
        <article>{children}</article>
      </div>
    </dialog>
  );
}
function Mark({ rank }: { rank: number }) {
  return (
    <span className={"mark r" + rank} role="img" aria-label={ranks[rank]}>
      {rank === 2 ? "◆◆" : rank ? "●" : "○"}
    </span>
  );
}
function App() {
  const [width, resize] = useState(innerWidth);
  useEffect(() => {
    const on = () => resize(innerWidth);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  const [s, select] = useState<Sheet>(),
    [list, setList] = useState<Sheet[]>([]),
    [scale, zoom] = useState(100),
    [tab, page] = useState(0),
    [filter, filterBy] = useState(0),
    [query, search] = useState(""),
    [edit, editing] = useState(false),
    [modal, show] = useState<any>(),
    [error, warn] = useState(""),
    [, tick] = useState(0),
    [ready, loaded] = useState(false);
  const [openedBags, setOpenedBags] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    if (tab !== 2)
      setOpenedBags((previous) => (previous.size ? new Set() : previous));
  }, [tab]);
  function revealParents(item: Row) {
    const parents = ancestors(s!.items, item);
    if (parents.length)
      setOpenedBags(
        (previous) => new Set([...previous, ...parents.map((x) => x.id)]),
      );
  }
  const file = useRef<HTMLInputElement>(null),
    before = useRef<Sheet | undefined>(undefined),
    library = useRef<any[]>([]);
  const refresh = () => tick((n) => n + 1),
    close = () => {
      if (!modal?.busy) show(null);
    };
  const scrollPositions = useRef<number[]>([]);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!edit || !dirty) return;
    function guard(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [edit, dirty]);
  function fail() {
    warn(
      "Не удалось сохранить данные. Проверьте свободное место и доступ к хранилищу. Скачайте копию через меню.",
    );
  }
  useEffect(() => {
    Promise.all([
      all().then(localize),
      setting("last"),
      setting("scale"),
      setting("cards"),
    ])
      .then(([a, id, z, c]) => {
        setList(a);
        select(a.find((x) => x.id === id));
        zoom(z || 100);
        library.current = c || [];
      })
      .catch(fail)
      .finally(() => loaded(true));
  }, []);
  useEffect(() => {
    document.documentElement.style.fontSize = (scale / 100) * 16 + "px";
  }, [scale]);
  function save(x = s!) {
    refresh();
    if (!edit) persist(x).catch(fail);
    else setDirty(true);
  }
  function open(x: Sheet) {
    close();
    select(x);
    setList((a) => [x, ...a.filter((y) => y.id !== x.id)]);
    save(x);
    scrollPositions.current = [];
    page(0);
    filterBy(0);
    search("");
    scrollTo(0, 0);
  }
  async function load(f: File) {
    try {
      const x = read(await f.text());
      if (Array.isArray(x)) {
        if (s) {
          s.cards = [...x, ...s.cards];
          save();
        } else {
          library.current = x;
          await set("cards", x);
        }
        show({ kind: "message", name: "Загружено карточек — " + x.length });
        return;
      }
      await localize([x]);
      if (!x.cards.length) x.cards = library.current;
      const same = list.find(
        (y) => y.original === x.original || y.hero.name === x.hero.name,
      );
      if (same) show({ kind: "repeat", same, x });
      else open(x);
    } catch (e) {
      show({
        kind: "message",
        name:
          e instanceof SyntaxError
            ? "Ошибка JSON"
            : (e as Error).message || "Проверьте структуру данных.",
      });
    }
  }
  const upload = (
    <button className="primary" onClick={() => file.current?.click()}>
      <Upload />
      Импорт JSON
    </button>
  );
  const picker = (
    <input
      hidden
      type="file"
      accept=".json,application/json"
      ref={file}
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) load(f);
        e.target.value = "";
      }}
    />
  );
  const banner = error && (
    <button className="error" onClick={() => warn("")}>
      {error} ×
    </button>
  );
  function repeatImport() {
    const { same, x } = modal;
    return (
      <>
        <h2>Повторный импорт</h2>
        <p>{same.hero.name} уже есть в библиотеке.</p>
        <button className="primary" onClick={() => open(x)}>
          Сохранить копией
        </button>
        <button
          onClick={() => {
            if (confirm("Заменить лист и все его правки?"))
              open({ ...x, id: same.id });
          }}
        >
          Заменить
        </button>
        <button onClick={close}>Отмена</button>
      </>
    );
  }
  async function removeCharacter(sheet: Sheet) {
    await removeSheet(sheet.id);
    setList((rows) => rows.filter((r) => r.id !== sheet.id));
    select((current) => (current?.id === sheet.id ? undefined : current));
    if (s?.id === sheet.id) {
      before.current = undefined;
      show(null);
      requestAnimationFrame(() => scrollTo(0, 0));
    }
  }
  const characters = (
    <CharacterList
      list={list}
      current={s?.id}
      open={open}
      remove={removeCharacter}
    />
  );
  if (!s)
    return (
      <main className="empty">
        {picker}
        {banner}
        <BookMarked size={50} />
        <h1>{list.length ? "Мои персонажи" : "Лист персонажа"}</h1>
        {ready && (
          <>
            {list.length ? characters : <p>D&D 5e · 2014</p>}
            {upload}
            <button onClick={() => open(demo())}>Открыть пример</button>
            <small>
              Персонаж LSS, гримуар или резервная копия.
              <br />
              Данные остаются в этом браузере.
            </small>
            <OfflineStatus />
          </>
        )}
        {modal && (
          <Panel close={close}>
            {modal.kind === "repeat" ? repeatImport() : <h2>{modal.name}</h2>}
          </Panel>
        )}
      </main>
    );
  const two = width > 700 && width <= (scale > 100 ? 1140 : 980);
  const h = s.hero,
    ac = defense(s),
    per = find(s.skills, "perception"),
    passive = per ? 10 + check(s, per).value : "—";
  function change() {
    if (!edit) {
      setDirty(false);
      before.current = s;
      select(structuredClone(s));
      editing(true);
    } else {
      editing(false);
      setList((a) => a.map((x) => (x.id === s!.id ? s! : x)));
      persist(s!).catch(fail);
    }
  }
  const array = (k: string): Row[] => (s as any)[k];
  function view(kind: string, r?: Row, detail = "", props: any = {}) {
    const x =
      (kind === "spells" && r ? find(s!.spells, r.id) : r) || row("", props);
    const res = find(s!.resources, x.rid);
    show({
      kind,
      shieldId: shieldChoice(s!),
      gear:
        kind === "slots" && x.item
          ? structuredClone(find(s!.items, x.item))
          : undefined,
      r: x,
      detail,
      new: !r,
      d: structuredClone(
        kind === "items"
          ? { ...x, gearType: suggestSlot(s!, x)?.id ?? x.gearType }
          : kind === "spells" && r
            ? { ...x, name: r!.name }
            : kind === "slots" && x.id === "shield"
              ? { ...x, item: shieldChoice(s!) }
              : kind === "groups"
                ? { icon: "star", color: "#dce8dd", ...x }
                : x,
      ),
      res: structuredClone(res || row("", { current: 0, rest: "Вручную" })),
    });
  }
  const add = (k: string, props?: any) =>
    edit ? (
      <button
        aria-label={"Добавить · " + titles[k]}
        onClick={() => view(k, undefined, "", props)}
      >
        <Plus />
      </button>
    ) : null;
  const folded = (k: string) => s.closed[k];
  function toggle(k: string) {
    s!.closed[k] = !folded(k);
    save();
  }
  function section(
    k: string,
    name: string,
    body: React.ReactNode,
    extra?: React.ReactNode,
  ) {
    return (
      <section key={k}>
        <header>
          <button aria-expanded={!folded(k)} onClick={() => toggle(k)}>
            {folded(k) && <ChevronRight />}
            {name}
          </button>
          {extra}
        </header>
        {!folded(k) && body}
      </section>
    );
  }
  function group(
    k: string,
    name: string,
    right: any,
    body: React.ReactNode,
    g?: Row,
  ) {
    const C = folded(k) ? ChevronRight : ChevronDown;
    return (
      <div key={k}>
        <div className="group" style={{ backgroundColor: g?.color }}>
          <button
            data-record={k}
            aria-expanded={!folded(k)}
            onClick={() => toggle(k)}
          >
            <C />
            {g && g.icon && g.custom && <Icon name={g.icon} />}
            <span>{name}</span>
            <b>{right}</b>
          </button>
          {g && edit && (
            <>
              {add("abilities", { group: g.id })}
              <button
                aria-label={"Изменить " + name}
                onClick={() => view("groups", g)}
              >
                <Ellipsis />
              </button>
            </>
          )}
        </div>
        {!folded(k) && body}
      </div>
    );
  }
  function addHomeCounter() {
    view("resources", undefined, "", {
      customCounter: true,
      onSheet: true,
      current: 0,
      rest: "Вручную",
    });
  }
  const pinned = s.resources.filter((r) => r.onSheet);
  function stepResource(r: Row, delta: number) {
    remaining(r, Number(r.current || 0) + delta);
    save();
  }
  function counter(r: Row) {
    return (
      <button
        className="count"
        aria-label={"Счётчик " + r.name}
        onClick={() => view(edit ? "resources" : "counter", r)}
      >
        <b>
          {r.current}
          {r.max != null && "/" + r.max}
        </b>
      </button>
    );
  }
  function line(k: string, r: Row, value?: any) {
    const res = k === "resources" ? r : find(s!.resources, r.rid);
    return (
      <div className="line" key={r.id}>
        <button data-record={r.id} onClick={() => view(k, r)}>
          {k === "abilities" && <Icon name={r.icon} />}
          {(k === "items" ||
            (k === "resources" && (r.customCounter || r.itemIcon))) && (
            <ItemIcon item={r} />
          )}
          <span>{r.name}</span>
          {value != null && value !== "" && <strong>{value}</strong>}
          {!res && <ChevronRight />}
        </button>
        {res &&
          (res.max != null || res.customCounter || res.unlimited) &&
          counter(res)}
      </div>
    );
  }
  const attrs = section(
    "stats",
    "Характеристики",
    <div className="attrs">
      {s.stats.map((r, i) => {
        const I =
          [BicepsFlexed, Feather, HeartPulse, Brain, Eye, Sun][i] || Star;
        return (
          <button key={r.id} onClick={() => view("stats", r)}>
            <I />
            <span>{r.name}</span>
            <b>{sign(mod(s, r.id))}</b>
            <em>{r.score}</em>
          </button>
        );
      })}
    </div>,
  );
  const saves = section(
    "saves",
    "Спасброски",
    s.stats.map((r) => (
      <button
        className="row"
        key={r.id}
        onClick={() => view("stats", r, check(s, r, true).detail)}
      >
        <Mark rank={r.rank} />
        <span>{r.name}</span>
        <b>{sign(check(s, r, true).value)}</b>
      </button>
    )),
  );
  const skills = section(
    "skills",
    "Навыки",
    <>
      {filter > 0 && (
        <button onClick={() => filterBy(0)}>{filters[filter]} ×</button>
      )}
      {[...Object.keys(labels), ""].map((k) => {
        const rows = s.skills.filter(
          (r) =>
            (labels[r.base] ? r.base : "") === k &&
            [true, r.rank > 0, r.rank === 2, !!check(s, r).adv][filter],
        );
        return rows.length
          ? group(
              "skill-" + k,
              labels[k] || "Без характеристики",
              k && sign(mod(s, k)),
              rows.map((r) => {
                const a = check(s, r);
                return (
                  <button
                    data-record={r.id}
                    className="row skill"
                    key={r.id}
                    onClick={() => view("skills", r, a.detail)}
                  >
                    <Mark rank={r.rank} />
                    <span>
                      {r.name}
                      {a.adv && " ↑"}
                      {a.dis && " ↓"}
                    </span>
                    <b>{sign(a.value)}</b>
                  </button>
                );
              }),
            )
          : null;
      })}
      <button
        className="row passive-perception"
        disabled={!per}
        onClick={() =>
          per &&
          view(
            "skills",
            per,
            "Пассивная Внимательность · 10 " +
              sign(check(s, per).value) +
              " = " +
              passive +
              "\n" +
              check(s, per).detail,
          )
        }
      >
        <Eye aria-hidden />
        <span>Пассивная Внимательность</span>
        <b>{isFinite(+passive) ? passive : "—"}</b>
      </button>
    </>,
    <>
      {add("skills")}
      <button aria-label="Фильтр" onClick={() => show({ kind: "filter" })}>
        <Funnel />
      </button>
    </>,
  );
  const showAllWeapons = s.closed.more === false;
  const weapons = section(
    "weapons",
    "Оружие",
    <>
      {s.weapons
        .filter((r) => r.pin || showAllWeapons || tab === 2)
        .sort((a, b) => +!!b.pin - +!!a.pin)
        .map((r) => {
          const a = attack(s, r);
          return (
            <button
              data-record={r.id}
              className="weapon"
              key={r.id}
              onClick={() => view("weapons", r, a.detail)}
            >
              <WeaponIcon name={r.name} choice={r.weaponIcon} />
              <span>
                {r.name}
                {tab === 2 && r.catalogId && <CatalogMark />}
              </span>
              <b>{a.hit}</b>
              <strong>{a.damage}</strong>
            </button>
          );
        })}
      {tab !== 2 && s.weapons.some((r) => !r.pin) && (
        <button
          className="more"
          aria-expanded={showAllWeapons}
          onClick={() => {
            s.closed.more = showAllWeapons;
            save();
          }}
        >
          {showAllWeapons
            ? "Скрыть"
            : "Ещё " + s.weapons.filter((r) => !r.pin).length}
          <ChevronDown
            style={{ transform: showAllWeapons ? "rotate(180deg)" : undefined }}
          />
        </button>
      )}
    </>,
    <>
      {add("weapons")}
      <small className="attack">Атака</small>
      <small className="damage">Урон</small>
    </>,
  );
  const spare = s.slots.filter(
    (r) => r.position && r.id !== "armor" && r.id !== "shield" && !r.item,
  );
  const expanded = s.closed.freeSlots === false;
  const slots = section(
    "slots",
    "Снаряжение",
    <>
      {s.slots
        .filter((r) => expanded || !spare.includes(r))
        .map((r) => {
          const a = find(s.items, r.item),
            armor = r.id === "armor",
            I = armor ? Shirt : r.id === "shield" ? Shield : Backpack,
            status =
              a && (a.needsAttunement || a.effectSwitch)
                ? effectStatus(s, a)
                : "";
          return (
            <button
              data-record={r.id}
              className="row slot"
              key={r.id}
              onClick={() =>
                edit
                  ? view("slots", r)
                  : r.id === "shield" && !a && ac.hasShield
                    ? show({ kind: "defense" })
                    : a
                      ? view(
                          "items",
                          a,
                          armor
                            ? ac.detail
                            : r.id === "shield" && ac.hasShield
                              ? "Щит " + sign(ac.shieldValue)
                              : "",
                        )
                      : view(
                          "slots",
                          r,
                          "Другой предмет можно выбрать через «Изменить».",
                        )
              }
            >
              {!armor && r.id !== "shield" ? (
                <ItemIcon item={a || r} />
              ) : (
                <I
                  className={
                    r.id === "shield" && ac.hasShield ? "worn-shield" : ""
                  }
                />
              )}
              <span className="slot-label">
                {a ? (
                  <>
                    {!armor && <small>{r.name} · </small>}
                    {a.name}
                    {status && <small className="slot-status">{status}</small>}
                  </>
                ) : (
                  r.name
                )}
              </span>
              {a ? (
                <>
                  <b>
                    {r.id === "shield" ? (
                      sign(ac.shieldValue)
                    ) : skillEffects(a).length && !status ? (
                      <span
                        title="Эффекты активны"
                        aria-label="Эффекты активны"
                      >
                        ●
                      </span>
                    ) : (
                      a.magic
                    )}
                  </b>
                  {armor && <strong>КД {ac.display}</strong>}
                </>
              ) : r.id === "shield" && ac.hasShield ? (
                <>
                  <small>Без привязки</small>
                  <b>{sign(ac.shieldValue)}</b>
                </>
              ) : (
                <i>Не надет</i>
              )}
              {a?.wearNote && (
                <small className={"slot-note" + (status ? " inactive" : "")}>
                  {a.wearNote}
                </small>
              )}
              <ChevronRight />
            </button>
          );
        })}
      {spare.length > 0 && (
        <button
          className="more slot-toggle"
          aria-expanded={expanded}
          onClick={() => {
            s.closed.freeSlots = expanded;
            save();
          }}
        >
          {expanded
            ? "Скрыть свободные слоты"
            : "Свободные слоты · " + spare.length}
          <ChevronDown
            style={{ transform: expanded ? "rotate(180deg)" : undefined }}
          />
        </button>
      )}
    </>,
    add("slots"),
  );
  const abilities = section(
    "abilities",
    "Способности",
    s.groups.map((g) => {
      const rows = s.abilities.filter((r) => r.group === g.id);
      return group(
        g.id,
        g.name,
        folded(g.id) ? rows.length : "",
        rows.map((r) => line("abilities", r, r.short || r.action || r.summary)),
        g,
      );
    }),
    edit && (
      <button className="outline" onClick={() => view("groups")}>
        <Plus />
        Раздел
      </button>
    ),
  );
  const resources = section(
    "resources",
    "Ресурсы",
    s.resources.map((r) => line("resources", r)),
    add("resources"),
  );
  const secondary = (
    <>
      {saves}
      {section(
        "dice",
        "Кости хитов",
        <button className="row" onClick={() => view("hero", h)}>
          Осталось{" "}
          <b>
            {h.dice} / {h.level} {h.die}
          </b>
        </button>,
      )}
      {section(
        "lore",
        "Владения и чувства",
        <>
          {h.vision && (
            <button className="row" onClick={() => view("hero", h)}>
              Тёмное зрение <b>{h.vision} фт.</b>
            </button>
          )}
          {s.lore.map((r) => line("lore", r))}
        </>,
      )}
      {resources}
    </>
  );
  const match = (r: Row) =>
    [r.name, r.id, r.text, r.memo, r.note, r.full]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase());
  const field = (
    <input
      type="search"
      placeholder="Поиск"
      aria-label="Поиск"
      value={query}
      onChange={(e) => search(e.target.value)}
    />
  );
  const spells = s.spells.map((r) => spell(s, r)).filter(match);
  const magic = mod(s, h.base) + Number(h.pb);
  const stats = [
    ["КД", Shield, ac.display],
    [
      "Инициатива",
      Zap,
      sign(calc(s, h.init) + bonus(s, "initiative").total) === "—"
        ? h.init
        : sign(calc(s, h.init) + bonus(s, "initiative").total),
    ],
    ["Скорость", Footprints, h.speed ? h.speed + " фт." : "—"],
    ["Мастерство", Star, sign(+h.pb)],
  ] as const;
  const catalogButton = (
    <button className="catalog-open" onClick={() => show({ kind: "catalog" })}>
      <BookMarked />
      Каталог предметов
      <ChevronRight />
    </button>
  );
  function panel() {
    const { kind: k, r, d, res, detail } = modal;
    if (k === "catalog")
      return (
        <Catalog
          sheet={s!}
          editing={edit}
          onAdd={(kind, rows) => {
            array(kind).push(...rows);
            s!.closed[kind] = false;
            if (kind === "items") revealParents(rows[0]);
            scrollPositions.current[tab] = scrollY;
            page(2);
            close();
            save();
            requestAnimationFrame(() => {
              const el = document.querySelector<HTMLElement>(
                '[data-record="' + CSS.escape(rows[0].id) + '"]',
              );
              el?.scrollIntoView({ block: "center" });
              el?.focus({ preventScroll: true });
              el?.animate(
                [
                  { backgroundColor: "#e9cd8a" },
                  { backgroundColor: "transparent" },
                ],
                { duration: 1400 },
              );
            });
          }}
        />
      );
    if (k === "defense")
      return (
        <DefenseDetails
          sheet={s!}
          editSlot={(key) => {
            const slot = find(s!.slots, key);
            if (slot) {
              view("slots", slot);
              show((m: any) => ({ ...m, quick: !edit }));
            }
          }}
          editBase={() => {
            view("hero", h);
            show((m: any) => ({ ...m, quick: !edit }));
          }}
        />
      );
    if (k === "health")
      return (
        <HealthPanel
          hero={h}
          edit={edit}
          close={close}
          apply={async (value) => {
            modal.busy = true;
            try {
              if (edit) setDirty(true);
              else await persist({ ...s!, hero: { ...h, ...value } });
              Object.assign(h, value);
              show(null);
            } finally {
              modal.busy = false;
            }
          }}
        />
      );
    if (k === "wallet")
      return (
        <Wallet
          coins={s!.coins}
          currencyMode={s!.currencyMode}
          edit={edit}
          close={close}
          apply={async (coins, currencyMode) => {
            modal.busy = true;
            try {
              if (edit) setDirty(true);
              else await persist({ ...s!, coins, currencyMode });
              s!.coins = coins;
              s!.currencyMode = currencyMode;
              show(null);
            } finally {
              modal.busy = false;
            }
          }}
        />
      );
    if (k === "inspiration") {
      const n = Number(modal.amount);
      const valid = modal.amount !== "" && Number.isSafeInteger(n) && n >= 0;
      const adjust = (amount: string | number) => {
        modal.amount = amount;
        refresh();
      };
      return (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!valid || modal.busy) return;
            modal.busy = true;
            refresh();
            if (!edit) {
              try {
                await persist({ ...s!, hero: { ...h, inspiration: n } });
              } catch {
                modal.busy = false;
                modal.error = "Не удалось сохранить. Попробуйте ещё раз.";
                refresh();
                return;
              }
            } else setDirty(true);
            h.inspiration = n;
            show(null);
          }}
        >
          <h2>Вдохновение</h2>
          {modal.error && <p role="alert">{modal.error}</p>}
          <p>Сейчас у персонажа · {inspirationCount(h.inspiration)}</p>
          <div className="step inspiration-step">
            <button
              type="button"
              aria-label="Уменьшить"
              disabled={!valid || n === 0}
              onClick={() => adjust(n - 1)}
            >
              <Minus />
            </button>
            <input
              aria-label="Количество вдохновения"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              required
              value={modal.amount}
              onFocus={(e) => e.target.select()}
              onChange={(e) => adjust(e.target.value)}
            />
            <button
              type="button"
              aria-label="Увеличить"
              disabled={!valid || n >= Number.MAX_SAFE_INTEGER}
              onClick={() => adjust(n + 1)}
            >
              <Plus />
            </button>
          </div>
          {!valid && <p role="alert">Введите целое число от нуля.</p>}
          <footer>
            <button className="primary" disabled={!valid || modal.busy}>
              Применить
            </button>
            <button type="button" onClick={close}>
              Отмена
            </button>
          </footer>
        </form>
      );
    }
    if (k === "create")
      return (
        <>
          <h2>Что добавить?</h2>
          {catalogButton}
          <p>
            {edit
              ? "После добавления сохраните изменения в шапке."
              : "Новая запись сохранится после нажатия «Добавить»."}
          </p>
          {["Лист", "Магия", "Вещи", "Заметки"].map((name, i) => (
            <div key={i} className="create-list">
              <h3>{name}</h3>
              {[
                [
                  "homeCounter",
                  "abilities",
                  "groups",
                  "skills",
                  "slots",
                  "resources",
                ],
                ["spells", "normal", "pact"],
                ["items", "container", "weapons", "attune"],
                ["notes"],
              ][i].map((key) => (
                <button
                  key={key}
                  onClick={() => {
                    if (key === "homeCounter") addHomeCounter();
                    else if (key === "container")
                      view("items", undefined, "", {
                        container: true,
                        quantity: 1,
                      });
                    else if (key === "normal" || key === "pact")
                      view("resources", undefined, "", {
                        kind: key === "normal" ? "spells" : "spellsPact",
                        current: 1,
                        max: 1,
                      });
                    else
                      view(
                        key,
                        undefined,
                        "",
                        key === "abilities"
                          ? {}
                          : key === "weapons"
                            ? { base: "dex", pin: true }
                            : key === "skills"
                              ? { base: "str" }
                              : key === "items"
                                ? { quantity: 1 }
                                : key === "spells"
                                  ? { level: 0 }
                                  : {},
                      );
                  }}
                >
                  <Plus />
                  {(
                    {
                      homeCounter: "Счётчик на листе",
                      groups: "Раздел способностей",
                      container: "Контейнер",
                      slots: "Слот снаряжения",
                      normal: "Обычные ячейки",
                      pact: "Ячейки договора",
                      spells: "Заклинание или заговор",
                    } as Record<string, string>
                  )[key] || titles[key]}
                </button>
              ))}
            </div>
          ))}
        </>
      );
    if (k === "message") return <h2>{modal.name}</h2>;
    if (k === "repeat") return repeatImport();
    if (k === "filter")
      return (
        <>
          <h2>Навыки</h2>
          {[...filters, "Сбросить"].map((t, i) => (
            <button
              key={i}
              onClick={() => {
                filterBy(i % 4);
                close();
              }}
            >
              {i === filter && <Check />}
              {t}
            </button>
          ))}
        </>
      );
    if (k === "menu")
      return (
        <>
          <h2>Мои персонажи</h2>
          <OfflineStatus />
          {characters}
          {upload}
          <button onClick={() => open(demo())}>Открыть пример</button>
          <h3>Размер текста</h3>
          <div className="flex">
            {[100, 115, 130].map((z) => (
              <button
                key={z}
                className={z === scale ? "primary" : ""}
                onClick={() => {
                  zoom(z);
                  set("scale", z).catch(fail);
                }}
              >
                {z}%
              </button>
            ))}
          </div>
          <h3>Скачать</h3>
          <button onClick={() => backup(s!)}>Резервная копия с правками</button>
          <button
            onClick={() =>
              download(s!.original, exportName(s!.hero.name, "LSS"))
            }
          >
            Исходный LSS без правок
          </button>
        </>
      );
    if (k === "counter")
      return (
        <>
          <h2>{r.name}</h2>
          <div className="step">
            <button
              aria-label="Уменьшить"
              disabled={d.current <= 0}
              onClick={() => {
                remaining(d, d.current - 1);
                refresh();
              }}
            >
              <Minus />
            </button>
            {d.current}
            {d.max != null && " / " + d.max}
            <button
              aria-label="Увеличить"
              disabled={d.max != null && d.current >= d.max}
              onClick={() => {
                remaining(d, +d.current + 1);
                refresh();
              }}
            >
              <Plus />
            </button>
          </div>
          <p>{r.rest}</p>
          <button
            className="primary"
            onClick={() => {
              remaining(r, d.current);
              save();
              close();
            }}
          >
            Применить
          </button>
          <button onClick={close}>Отмена</button>
        </>
      );
    const a = k === "spells" ? spell(s!, r) : r;
    const contents =
      k === "items" ? s!.items.filter((x) => x.parentId === r.id) : [];
    const location =
      k === "items"
        ? ancestors(s!.items, r)
            .map((x) => x.name)
            .join(" › ")
        : "";
    if (!edit && !modal.new && !modal.quick) {
      const z = k === "resources" ? r : find(s!.resources, r.rid),
        skill = k === "skills" ? check(s!, r) : null;
      const info: Record<string, any> = {
        "КД доспеха": k === "items" && a.armorBase ? a.armorBase : null,
        "Поправка КД":
          k === "items" && a.armorExtra ? sign(+a.armorExtra) : null,
        "Бонус КД щита":
          k === "items" && (a.gearType === "shield" || ac.shield?.id === a.id)
            ? sign(a.shieldAC === "" || a.shieldAC == null ? 2 : +a.shieldAC)
            : null,
        Источник: a.source || find(s!.groups, r.group)?.name,
        Уровень: k !== "spells" ? a.level : null,
        Круг: k === "spells" ? a.level : null,
        Школа: a.school,
        Активация: a.action,
        Дистанция: a.range,
        Длительность: a.duration,
        Компоненты: a.components,
        Концентрация: a.concentration,
        Ритуал: a.ritual,
        Количество: a.quantity,
        "Где лежит": location,
        Свойства:
          k === "items" && a.catalogId
            ? a.properties?.replace(" · Требуется настройка", "")
            : a.properties,
        "Магический бонус": a.magic,
        "Источник ресурса": z?.source,
        Ресурс:
          z && z.max != null
            ? z.current + "/" + z.max
            : z?.customCounter || z?.unlimited
              ? z.current
              : null,
        Формула: z?.formula,
        Восстановление: [z?.rest, z?.condition].filter(Boolean).join(" "),
        Значение: a.short,
        Владение: typeof a.rank === "number" ? ranks[a.rank] : null,
        Преимущество: skill?.adv,
        Помеха: skill?.dis,
        Урон: k === "weapons" ? attack(s!, r).damage : null,
        Атака: k === "weapons" ? attack(s!, r).hit : null,
        Характеристика: a.score,
        Модификатор: k === "stats" ? sign(mod(s!, a.id)) : null,
        Итог: skill ? sign(skill.value) : null,
        Раса: a.race,
        Классы: a.classes,
        Предыстория: a.background,
        Мировоззрение: a.alignment,
        Опыт: a.xp,
        КД:
          k === "hero"
            ? ac.detail +
              " = " +
              (isFinite(ac.value) ? ac.value : "проверьте формулу")
            : null,
        Инициатива:
          a.init &&
          a.init + (isFinite(calc(s!, a.init)) ? "" : " (проверьте формулу)"),
        Ссылка: k === "spells" ? r.id : null,
        Редакция: k === "spells" ? s!.edition : null,
        Настройка:
          k === "attune"
            ? r.checked
            : k === "items" && a.needsAttunement
              ? s!.attune.some((x) => x.item === a.id && x.checked)
                ? "Настроено"
                : "Требуется настройка"
              : null,
      };
      return (
        <>
          <div className="card-tools">
            <small>{titles[k]}</small>
            <button
              className="outline"
              onClick={() => show({ ...modal, quick: true })}
            >
              <Pencil />
              Изменить
            </button>
          </div>
          <h2 className="record-title">
            {(k === "items" ||
              (k === "resources" && (a.customCounter || a.itemIcon))) && (
              <ItemIcon item={a} />
            )}
            {k === "weapons" && (
              <WeaponIcon name={a.name} choice={a.weaponIcon} />
            )}
            {a.name}
          </h2>
          <dl>
            {Object.entries(info)
              .filter(([, v]) => v != null && v !== "")
              .map(([t, v]) => (
                <div key={t}>
                  <dt>{t}</dt>
                  <dd>
                    {typeof v === "boolean" ? (v ? "Да" : "Нет") : String(v)}
                  </dd>
                </div>
              ))}
          </dl>
          {k === "slots" &&
            !r.item &&
            !["armor", "shield"].includes(r.id) &&
            s!.items
              .filter(
                (x) =>
                  x.gearType === r.id && !s!.slots.some((t) => t.item === x.id),
              )
              .map((x) => (
                <button
                  key={x.id}
                  className="outline"
                  onClick={() => {
                    r.item = x.id;
                    save();
                    close();
                  }}
                >
                  <ItemIcon item={x} />
                  Надеть · {x.name}
                </button>
              ))}
          {k === "items" && a.container && (
            <>
              <h3>Содержимое · {contents.length}</h3>
              {contents.map((child) =>
                line(
                  "items",
                  child,
                  child.quantity ? "×" + child.quantity : "",
                ),
              )}
              <button
                className="outline"
                onClick={() =>
                  view("items", undefined, "", { parentId: a.id, quantity: 1 })
                }
              >
                <Plus />
                Добавить внутрь
              </button>
            </>
          )}
          {k === "items" && (
            <ItemControls
              item={a}
              sheet={s!}
              save={() => {
                save();
                show({ ...modal, d: structuredClone(r) });
              }}
            />
          )}
          {detail && <p className="hint">{detail}</p>}
          {a.summary && <p className="hint">{a.summary}</p>}
          {a.full && <Rich text={a.full} />}
          {a.memo && (
            <>
              <h3>Памятка LSS</h3>
              <Rich text={a.memo} />
            </>
          )}
          {k === "spells" && !a.full && !a.text && (
            <p>
              Полной карточки нет. Импортируйте гримуар или добавьте описание в
              редакторе.
            </p>
          )}
          <Rich text={a.text || ""} />
          {a.originalEnglish && (
            <details className="original-en">
              <summary>Оригинал SRD · EN</summary>
              <div lang="en">{a.originalEnglish}</div>
            </details>
          )}
          {a.note && (
            <>
              <h3>Комментарий</h3>
              <Rich text={a.note} />
            </>
          )}
          {z && (z.max != null || z.customCounter || z.unlimited) && counter(z)}
        </>
      );
    }
    function input(key: string, label: string, type: any = "text", o = d) {
      const props = {
        "aria-label": label,
        value: o[key] ?? "",
        onChange: (e: any) => {
          o[key] =
            type === "number" && e.target.value !== ""
              ? Number(e.target.value)
              : e.target.value;
          if (key === "item" && k === "slots")
            modal.gear = structuredClone(find(s!.items, o.item));
          if (key === "current") modal.currentTouched = true;
          if (
            key === "max" &&
            !modal.currentTouched &&
            ((k === "abilities" && !d.rid) ||
              (k === "resources" && modal.new && !d.customCounter))
          )
            o.current = o.max;
          refresh();
        },
      };
      return (
        <label key={key}>
          {label}
          {type === "area" ? (
            <textarea {...props} />
          ) : type === "check" ? (
            <input
              type="checkbox"
              checked={!!o[key]}
              onChange={(e) => {
                o[key] = e.target.checked;
                refresh();
              }}
            />
          ) : typeof type === "object" ? (
            <select {...props}>
              <option value="">
                {key === "gearType"
                  ? "Обычный предмет"
                  : key === "parentId"
                    ? "Вне контейнера"
                    : key === "group"
                      ? "Особенности"
                      : key === "item"
                        ? "Не надет"
                        : key === "weaponIcon"
                          ? "Авто · " + weaponLabels[weaponType(d.name)]
                          : "—"}
              </option>
              {key === "item" && r.id === "shield" && (
                <option value={manualShield}>
                  Обычный щит без привязки (+2)
                </option>
              )}
              {Object.entries(type).map(([v, t]) => (
                <option key={v} value={v}>
                  {String(t)}
                </option>
              ))}
            </select>
          ) : (
            <input
              type={type}
              min={["max", "current"].includes(key) ? 0 : undefined}
              required={key === "name"}
              {...props}
            />
          )}
        </label>
      );
    }
    const gearSlot = k === "slots" && ["shield", "armor"].includes(r.id);
    const worn =
      k === "items" ? s!.slots.find((x) => x.item === r.id)?.id : undefined;
    const gearType = d.gearType;
    const wear = modal.wear ?? !!worn;
    const currentItem = gearType ? equipped(s!, gearType) : undefined;
    function applyWear(target: Sheet) {
      if (k === "items")
        wearInSlot(target, d.id, wear && gearType ? gearType : "");
    }
    const preview = () => {
      const draft = {
        ...s!,
        hero: { ...(k === "hero" ? d : h) },
        slots: s!.slots.map((slot) => ({ ...slot })),
        items: s!.items.map((item) =>
          item.id === modal.gear?.id
            ? modal.gear
            : k === "items" && item.id === d.id
              ? d
              : item,
        ),
      };
      if (k === "hero") selectShield(draft, modal.shieldId);
      if (gearSlot) {
        if (r.id === "shield") selectShield(draft, d.item);
        else find(draft.slots, "armor")!.item = d.item;
      }
      if (k === "items" && modal.new) draft.items.push(d);
      applyWear(draft);
      const result = defense(draft);
      return (
        <p className="hint">
          Итоговый КД ·{" "}
          <b>{isFinite(result.value) ? result.value : "проверьте формулу"}</b>
          <br />
          {result.detail}
        </p>
      );
    };
    const choices = (rows: Row[]) =>
      Object.fromEntries(rows.map((x) => [x.id, x.name]));
    const num = (key: string, name: string) => input(key, name, "number");
    const resource = (o: Row) => (
      <fieldset>
        <legend>Счётчик</legend>
        <div className="paired">
          {input("max", "Максимум", "number", o)}
          {input("current", "Осталось", "number", o)}
        </div>
        {input("source", "Источник ресурса", "text", o)}
        {input(
          "rest",
          "Восстановление",
          Object.fromEntries(
            [
              "Короткий",
              "Продолжительный",
              "Короткий или продолжительный",
              "Своё условие",
              "Вручную",
            ].map((x) => [x, x]),
          ),
          o,
        )}
        {input("condition", "Условие", "text", o)}
      </fieldset>
    );
    const symbol = input("icon", "Значок", {
      star: "Звезда",
      cat: "Кот",
      sword: "Меч",
      flame: "Пламя",
      shield: "Щит",
      feather: "Перо",
      eye: "Глаз",
      spark: "Искры",
      target: "Цель",
      wind: "Ветер",
      orbit: "Орбита",
      book: "Книга",
    });
    const affected = s!.abilities.filter((x) => x.group === r.id);
    function apply(delta = 0) {
      if (!d.name.trim()) return;
      if (k === "abilities") {
        if (!d.group)
          d.group = s!.groups.find((g) => g.name === "Особенности")?.id;
        if (!d.group) {
          const g = row("Особенности");
          s!.groups.push(g);
          d.group = g.id;
        }
        if (res.max != null && res.max !== "") {
          if (!d.rid || res.name === r.name) res.name = d.name;
          if (!d.rid) {
            d.rid = res.id;
            s!.resources.push(res);
          }
          remaining(res, res.current);
          Object.assign(find(s!.resources, d.rid)!, res);
        } else d.rid = undefined;
      }
      if (k === "resources") {
        if (d.max === "" && !d.kind) d.max = undefined;
        if (d.max == null && d.onSheet && !d.customCounter) d.unlimited = true;
        else d.unlimited = false;
        if (d.max != null || d.customCounter || d.unlimited)
          remaining(d, d.current || 0);
      }
      if (k === "skills" || k === "stats") d.rank = Number(d.rank || 0);
      if (k === "hero") {
        selectShield(s!, modal.shieldId);
        const selected = equipped(s!, "shield");
        if (selected) selected.gearType = "shield";
        d.shield = h.shield;
      }
      if (gearSlot) {
        if (d.id === "shield") {
          selectShield(s!, d.item);
          d.item = r.item;
          delete d.standard;
        }
        if (modal.gear && modal.gear.id === d.item)
          Object.assign(find(s!.items, d.item)!, modal.gear, {
            gearType: d.id,
          });
      }
      if (k === "slots" && !gearSlot && d.item) {
        const selected = find(s!.items, d.item);
        if (selected) selected.gearType = d.id;
      }
      if (k === "items") {
        const link = s!.attune.find((x) => x.item === r.id);
        if (link) {
          link.name = d.name;
          if (!d.needsAttunement) link.checked = false;
        }
      }
      if (k === "spells" && d.name !== a.name) d.customName = d.name;
      if (k === "groups") d.custom = true;
      if (k === "items") applyWear(s!);
      const moved = k === "items" && (r.parentId || "") !== (d.parentId || "");
      Object.assign(r, d);
      if (modal.new) array(k).push(r);
      if (k === "items" && (modal.new || moved)) {
        revealParents(r);
      }
      if (modal.new || moved) {
        const destination =
          r.kind ||
          (k === "attune"
            ? "tune"
            : k === "groups"
              ? "abilities"
              : k === "spells"
                ? "circle" + (r.level ?? "?")
                : k);
        s!.closed[destination] = false;
        if (k === "skills") {
          filterBy(0);
          s!.closed["skill-" + (r.base || "")] = false;
        }
        if (k === "abilities") s!.closed[r.group] = false;
        if (k === "weapons" && !r.pin) s!.closed.more = false;
        search("");
        page(
          k === "resources" && r.onSheet
            ? 0
            : k === "spells" || r.kind
              ? 1
              : ["items", "attune"].includes(k) ||
                  (["resources", "weapons"].includes(k) && tab === 2)
                ? 2
                : k === "notes"
                  ? 3
                  : 0,
        );
        save();
        requestAnimationFrame(() => {
          const el = document.querySelector<HTMLElement>(
            '[data-record="' + CSS.escape(r.id) + '"]',
          );
          if (el) {
            el.scrollIntoView({ block: "center" });
            el.focus({ preventScroll: true });
            el.animate(
              [
                { backgroundColor: "#e9cd8a" },
                { backgroundColor: "transparent" },
              ],
              { duration: 1250 },
            );
          }
        });
      }
      if (delta)
        move(array(k), r, delta, k === "abilities" ? "group" : undefined);
      if (!modal.new && !moved) save();
      close();
      refresh();
    }
    function remove() {
      if (
        !confirm(
          k === "items" && contents.length
            ? "Удалить «" +
                r.name +
                "»? Содержимое (" +
                contents.length +
                ") переместится на уровень выше."
            : k === "groups"
              ? modal.to
                ? "Перенести записи и удалить раздел?"
                : "Удалить раздел и записи (" + affected.length + ")?"
              : "Удалить «" + r.name + "»?",
        )
      )
        return;
      if (k === "groups") {
        if (modal.to) affected.forEach((a) => (a.group = modal.to));
        else s!.abilities = s!.abilities.filter((a) => a.group !== r.id);
      }
      if (k === "slots")
        for (const item of s!.items)
          if (item.gearType === r.id) item.gearType = "";
      if (k === "items") removeItem(s!, r);
      else array(k).splice(array(k).indexOf(r), 1);
      save();
      close();
    }
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          apply();
        }}
      >
        <h2>
          {k === "resources" && d.customCounter
            ? "Счётчик на листе"
            : k === "items" && d.container
              ? "Контейнер"
              : titles[k]}
        </h2>
        {edit && (
          <small>
            Черновик · После «Готово» нажмите галочку в шапке листа.
          </small>
        )}
        {modal.new && <small>Обязательно только название.</small>}
        {input("name", "Название")}
        {k === "spells" && (
          <>
            {num("level", "Круг (0 — заговор)")}
            {input("school", "Школа")}
            {input("action", "Активация")}
            {input("range", "Дистанция")}
            {input("duration", "Длительность")}
            {input("components", "Компоненты")}
            {input("concentration", "Концентрация", "check")}
            {input("ritual", "Ритуал", "check")}
          </>
        )}
        {k === "abilities" && !s!.groups.length && (
          <p>Будет создан раздел «Особенности».</p>
        )}
        {k === "hero" && (
          <>
            {input("race", "Раса")}
            {input("classes", "Классы")}
            {input("subclass", "Подкласс")}
            {num("level", "Уровень")}
            {input("background", "Предыстория")}
            {input("alignment", "Мировоззрение")}
            {num("xp", "Опыт")}
            {num("hp", "ОЗ")}
            {num("max", "Максимум ОЗ")}
            {num("temp", "Временные ОЗ")}
            {input("ac", "Основа КД")}
            {ac.armor?.armorBase && (
              <small>
                Сейчас основу задаёт надетый доспех · {ac.armor.name}.
              </small>
            )}
            <ShieldSelect
              sheet={s!}
              value={modal.shieldId}
              onChange={(v) => {
                modal.shieldId = v;
                refresh();
              }}
            />
            {preview()}
            {input("init", "Инициатива")}
            {input("speed", "Скорость")}
            {num("pb", "Мастерство")}
            {num("dice", "Кости хитов")}
            {input("die", "Кость")}
            {num("vision", "Тёмное зрение")}
            {input("base", "Магия", labels)}
            {input("dc", "Сл вручную")}
            {input("hit", "Атака вручную")}
            <label>
              Портрет
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const reader = new FileReader();
                    reader.onload = () => {
                      d.image = reader.result;
                      refresh();
                    };
                    reader.readAsDataURL(f);
                  }
                }}
              />
            </label>
            {d.image && (
              <button
                type="button"
                onClick={() => {
                  d.image = "";
                  refresh();
                }}
              >
                Убрать портрет
              </button>
            )}
          </>
        )}
        {k === "stats" && (
          <>
            {num("score", "Значение")}
            {input("rank", "Спасбросок", ranks.slice(0, 2))}
          </>
        )}
        {k === "skills" && (
          <>
            {input("base", "Характеристика", labels)}
            {input("rank", "Владение", ranks)}
            {input("extra", "Дополнительный бонус")}
            {input("adv", "Источник преимущества")}
            {input("dis", "Источник помехи")}
          </>
        )}
        {k === "slots" && (
          <>
            {input(
              "item",
              "Предмет",
              choices(
                s!.items.filter(
                  (x) =>
                    !s!.slots.some(
                      (other) => other.id !== r.id && other.item === x.id,
                    ),
                ),
              ),
            )}
            {gearSlot && modal.gear && (
              <EquipmentFields
                item={modal.gear}
                type={r.id}
                sheet={s!}
                refresh={refresh}
              />
            )}
            {gearSlot && preview()}
            <small>
              Выбор «Не надет» освобождает слот. Предмет остаётся в инвентаре.
            </small>
          </>
        )}
        {k === "groups" && (
          <>
            {symbol}
            {input("color", "Цвет", "color")}
          </>
        )}
        {k === "abilities" && (
          <>
            {input("group", "Раздел", choices(s!.groups))}
            {symbol}
            {input("short", "Краткое значение или формула")}
            {input("summary", "Краткое описание")}
            <div className="paired">
              {input("source", "Источник")}
              {num("level", "Уровень")}
              {input("action", "Активация")}
              {input("range", "Дистанция")}
            </div>
            {input("duration", "Длительность")}
            {resource(res)}
          </>
        )}
        {k === "weapons" && (
          <>
            <WeaponPicker
              name={d.name}
              choice={d.weaponIcon}
              onChange={(v) => {
                d.weaponIcon = v;
                refresh();
              }}
            />
            <div className="paired">
              {input("base", "Характеристика", labels)}
              {input("extra", "Бонус атаки")}
              {input("rank", "Владение", "check")}
              {input("pin", "Закрепить", "check")}
            </div>
            {input("damage", "Урон")}
            <small>Например, 1к8+[DEX] или 1к6+2</small>
            <div className="hint preview">
              Атака <b>{attack(s!, d).hit}</b> · Урон{" "}
              <b>{attack(s!, d).damage || "—"}</b>
            </div>
            {input("properties", "Свойства")}
          </>
        )}
        {k === "items" && (
          <>
            <ItemPicker
              item={d}
              change={(v) => {
                d.itemIcon = v;
                refresh();
              }}
            />
            {input("parentId", "Где лежит", choices(destinations(s!.items, r)))}
            {contents.length ? (
              <p className="hint">
                Контейнер · внутри {contents.length}. Чтобы сделать его обычным
                предметом, переместите содержимое.
              </p>
            ) : (
              <div className="bag-check">
                {input("container", "Контейнер", "check")}
              </div>
            )}
            {d.container && (
              <small>
                Откройте «Вещи» и нажмите «+» у контейнера, чтобы положить в
                него предмет.
              </small>
            )}
            {input("gearType", "Тип снаряжения", choices(s!.slots))}
            {worn && !gearType && (
              <small>При сохранении вещь будет снята.</small>
            )}
            <EquipmentFields
              item={d}
              type={gearType}
              sheet={s!}
              refresh={refresh}
            />
            {gearType && (
              <>
                <div className="bag-check">
                  <label>
                    <input
                      type="checkbox"
                      checked={wear}
                      onChange={(e) => {
                        modal.wear = e.target.checked;
                        refresh();
                      }}
                    />
                    Надеть
                  </label>
                </div>
                {wear && currentItem && currentItem.id !== r.id && (
                  <small>
                    Заменит «{currentItem.name}» в слоте. Предмет останется в
                    инвентаре.
                  </small>
                )}
                {(worn || wear) &&
                  ["armor", "shield"].includes(gearType) &&
                  preview()}
              </>
            )}
            {input("properties", "Свойства")}
            <label>
              Памятка на листе
              <textarea
                className="wear-note-input"
                aria-label="Памятка на листе"
                rows={2}
                placeholder="Что даёт надетая вещь?"
                value={d.wearNote ?? ""}
                onChange={(e) => {
                  d.wearNote = e.target.value;
                  refresh();
                }}
              />
            </label>
            <small>
              Показывается под названием надетой вещи. Оставьте пустой, чтобы
              скрыть.
            </small>
            <EffectEditor item={d} sheet={s!} refresh={refresh} />
            {input("magic", "Магический бонус (пометка)")}
          </>
        )}
        {["coins", "items"].includes(k) && num("quantity", "Количество")}
        {k === "attune" && input("checked", "Настроен", "check")}
        {k === "resources" && (
          <>
            {input("onSheet", "Показывать под шапкой листа", "check")}
            <ItemPicker
              item={d}
              label="Значок счётчика"
              change={(v) => {
                d.itemIcon = v;
                refresh();
              }}
            />
            {d.customCounter ? (
              <div className="paired">
                {num("current", "Значение")}
                {num("max", "Максимум (необязательно)")}
              </div>
            ) : (
              resource(d)
            )}
          </>
        )}
        {[
          "abilities",
          "spells",
          "items",
          "notes",
          "lore",
          "weapons",
          "resources",
        ].includes(k) && (
          <>
            {input("text", "Описание", "area")}
            <small>
              **Жирный**, *курсив*, список через «- », пустая строка между
              абзацами.
            </small>
            {d.text && (
              <details>
                <summary>Предпросмотр</summary>
                <Rich text={d.text} />
              </details>
            )}
          </>
        )}
        {input("note", "Комментарий", "area")}
        {!modal.new &&
          ["abilities", "groups", "slots", "weapons", "resources"].includes(
            k,
          ) && (
            <div className="flex">
              {[-1, 1].map((n) => (
                <button key={n} type="button" onClick={() => apply(n)}>
                  {n < 0 ? (
                    <>
                      <ArrowUp />
                      Вверх
                    </>
                  ) : (
                    <>
                      <ArrowDown />
                      Вниз
                    </>
                  )}
                </button>
              ))}
            </div>
          )}
        {k === "groups" &&
          affected.length > 0 &&
          input(
            "to",
            "При удалении перенести в",
            choices(s!.groups.filter((g) => g.id !== r.id)),
            modal,
          )}
        {!modal.new &&
          [
            "abilities",
            "groups",
            "items",
            "notes",
            "skills",
            "weapons",
            "attune",
            ...(r.customCounter &&
            !r.kind &&
            !s!.abilities.some((x) => x.rid === r.id) &&
            !s!.spells.some((x) => x.rid === r.id)
              ? ["resources"]
              : []),
            "slots",
          ].includes(k) &&
          !(k === "slots" && r.position) && (
            <button type="button" className="danger" onClick={remove}>
              <Trash2 />
              Удалить {k === "groups" ? "(" + affected.length + ")" : ""}
            </button>
          )}
        <footer>
          <button className="primary">
            {modal.quick
              ? "Сохранить"
              : modal.new && !edit
                ? "Добавить"
                : "Готово"}
          </button>
          <button type="button" onClick={close}>
            Отмена
          </button>
        </footer>
      </form>
    );
  }
  return (
    <div
      className={
        "app " + (scale > 100 ? "large " : "") + (edit ? "editing" : "")
      }
    >
      {picker}
      {banner}
      <div className="top">
        <button className="identity" onClick={() => view("hero", h)}>
          <span className="avatar">
            {/^data:image\/(png|jpeg|webp);base64,/.test(h.image) ? (
              <img src={h.image} />
            ) : (
              h.name.slice(0, 2).toUpperCase()
            )}
          </span>
          <div>
            <h1>
              {h.name} <small>{h.level} ур.</small>
            </h1>
            {[h.race, h.classes.replace(/\s*\([^)]*\)/g, "")]
              .filter(Boolean)
              .join(" · ")}
          </div>
        </button>
      </div>
      <nav>
        {tabs.map((t, i) => {
          const I = [ScrollText, Flame, BaggageClaim, BookOpen][i];
          return (
            <button
              key={i}
              aria-current={tab === i ? "page" : undefined}
              className={tab === i ? "active" : ""}
              onClick={() => {
                scrollPositions.current[tab] = scrollY;
                page(i);
                search("");
                requestAnimationFrame(() =>
                  scrollTo(
                    0,
                    i === tab || i === 2 ? 0 : scrollPositions.current[i] || 0,
                  ),
                );
              }}
            >
              <I />
              {t}
            </button>
          );
        })}
        <button className="quick-add" onClick={() => show({ kind: "create" })}>
          <Plus />
          Добавить
        </button>
        <div className="tools">
          {edit ? (
            <>
              <button aria-label="Сохранить" onClick={change}>
                <Check />
                <span>Сохранить</span>
              </button>
              <button
                aria-label="Отмена"
                onClick={() => {
                  select(before.current);
                  editing(false);
                }}
              >
                <X />
                <span>Отмена</span>
              </button>
            </>
          ) : (
            <>
              <button aria-label="Изменить" onClick={change}>
                <Pencil />
              </button>
              <button aria-label="Меню" onClick={() => show({ kind: "menu" })}>
                <Ellipsis />
              </button>
            </>
          )}
        </div>
      </nav>
      {edit && (
        <div className="draft-bar">
          <span>
            {dirty ? "Есть несохранённые изменения" : "Редактирование листа"}
          </span>
          <button onClick={change}>
            <Check />
            Сохранить лист
          </button>
        </div>
      )}
      <div className="summary">
        <HealthButton hero={h} open={() => show({ kind: "health" })} />
        {stats.map(([t, I, n], i) => (
          <button
            key={t}
            className={i === 0 && ac.hasShield ? "shield-active" : ""}
            onClick={() =>
              i === 0 ? show({ kind: "defense" }) : view("hero", h)
            }
          >
            <I aria-label={i === 0 && ac.hasShield ? "Щит надет" : undefined} />
            <div>
              <small>{t}</small>
              <b>{n}</b>
            </div>
          </button>
        ))}
        <Balance
          coins={s.coins}
          currencyMode={s.currencyMode}
          open={() => show({ kind: "wallet" })}
        />
        <button
          className="inspiration"
          onClick={() =>
            show({
              kind: "inspiration",
              amount: inspirationCount(h.inspiration),
            })
          }
        >
          <Lightbulb />
          <div>
            <small>Вдохновение</small>
            <b>{inspirationCount(h.inspiration)}</b>
          </div>
        </button>
      </div>
      {tab === 0 && (pinned.length > 0 || edit) && (
        <div className="home-counters">
          {pinned.map((r) => (
            <div key={r.id} className="home-counter">
              <button data-record={r.id} onClick={() => view("resources", r)}>
                <ItemIcon item={r} />
                <span>{r.name}</span>
              </button>
              <button
                aria-label={"Уменьшить " + r.name}
                disabled={!r.current}
                onClick={() => stepResource(r, -1)}
              >
                <Minus />
              </button>
              <b aria-live="polite">
                {r.current || 0}
                {r.max != null && "/" + r.max}
              </b>
              <button
                aria-label={"Увеличить " + r.name}
                disabled={r.max != null && r.current >= r.max}
                onClick={() => stepResource(r, 1)}
              >
                <Plus />
              </button>
            </div>
          ))}
          <button
            className="new-counter"
            aria-label="Добавить счётчик на лист"
            onClick={addHomeCounter}
          >
            <Plus />
            {!pinned.length && "Счётчик"}
          </button>
        </div>
      )}
      {tab === 0 ? (
        <main className="grid">
          <div className="left">
            {attrs}
            {two ? skills : null}
            {secondary}
          </div>
          {!two && <div className="middle">{skills}</div>}
          <div className="right">
            {weapons}
            {slots}
            {abilities}
          </div>
        </main>
      ) : (
        <main className={tab === 3 ? "other" : "other split"}>
          {tab === 1 ? (
            <>
              <div>
                <button className="magic" onClick={() => view("hero", h)}>
                  {labels[h.base] || "Выберите характеристику"} · Сл{" "}
                  {h.dc || (isFinite(magic) ? 8 + magic : "—")} · Атака{" "}
                  {h.hit || sign(magic)}
                </button>
                {["spells", "spellsPact"].map((k, i) =>
                  section(
                    k,
                    i ? "Ячейки договора" : "Обычные ячейки",
                    s.resources.some((r) => r.kind === k) ? (
                      s.resources
                        .filter((r) => r.kind === k)
                        .map((r) => line("resources", r))
                    ) : (
                      <p>Нет ячеек</p>
                    ),
                    add("resources", { kind: k }),
                  ),
                )}
              </div>
              <div>
                {field}
                {spells.length === 0 && <p>Заклинаний не найдено</p>}
                {Array.from(new Set(spells.map((x) => x.level ?? "?")))
                  .sort()
                  .map((l) =>
                    section(
                      "circle" + l,
                      l === 0
                        ? "Заговоры"
                        : l === "?"
                          ? "Неизвестный круг"
                          : "Круг " + l,
                      spells
                        .filter((r) => (r.level ?? "?") === l)
                        .map((r) => line("spells", { ...r })),
                    ),
                  )}
              </div>
            </>
          ) : tab === 2 ? (
            <>
              <div>
                {catalogButton}
                {weapons}
                {section(
                  "items",
                  "Предметы",
                  <Inventory
                    key={s.id + String(edit)}
                    sheet={s}
                    remove={(x) => {
                      removeItem(s, x);
                      save();
                    }}
                    expanded={openedBags}
                    toggle={(id) =>
                      setOpenedBags((previous) => {
                        const next = new Set(previous);
                        if (next.has(id)) next.delete(id);
                        else next.add(id);
                        return next;
                      })
                    }
                    open={(x) => view("items", x)}
                    add={(x) =>
                      view("items", undefined, "", {
                        parentId: x.id,
                        quantity: 1,
                      })
                    }
                  />,
                  <button
                    className="outline"
                    aria-label="Добавить · Предмет"
                    onClick={() =>
                      view("items", undefined, "", { quantity: 1 })
                    }
                  >
                    <Plus />
                    Предмет
                  </button>,
                )}
              </div>
              <div>
                {section(
                  "cash",
                  "Монеты",
                  s.coins
                    .filter(
                      (r) =>
                        coinRate(r.id, s.currencyMode ?? defaultMode) ||
                        Number(r.quantity) !== 0,
                    )
                    .map((r) => line("coins", r, r.quantity)),
                )}
                {section(
                  "tune",
                  "Настройка",
                  s.attune.map((r) =>
                    line("attune", r, r.checked ? "Да" : "Нет"),
                  ),
                  add("attune"),
                )}
                {resources}
              </div>
            </>
          ) : (
            <>
              {field}
              {section(
                "notes",
                "Заметки",
                s.notes.filter(match).map((r) => line("notes", r)),
                add("notes"),
              )}
            </>
          )}
        </main>
      )}
      {modal && (
        <Panel
          key={modal.kind + (modal.r?.id || "") + (modal.quick ? "-edit" : "")}
          close={close}
        >
          {panel()}
        </Panel>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
