import { ItemIcon } from "./ItemIcon.tsx";
import { useState, useRef, useEffect } from "react";
import {
  BookMarked,
  Check,
  Trash2,
  ChevronDown,
  ChevronRight,
  Plus,
} from "lucide-react";
import { type Row, type Sheet } from "./model.ts";
import { visibleItems } from "./inventory.ts";
export function CatalogMark() {
  return (
    <small className="catalog-mark">
      <BookMarked aria-hidden="true" />
      Каталог
    </small>
  );
}
export function Inventory({
  sheet,
  expanded,
  toggle,
  open,
  add,
  remove,
}: {
  sheet: Sheet;
  expanded: ReadonlySet<string>;
  toggle: (key: string) => void;
  open: (x: Row) => void;
  add: (x: Row) => void;
  remove: (x: Row) => void;
}) {
  const [pending, ask] = useState("");
  const panel = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  function cancel() {
    ask("");
    trigger.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!pending) return;
    panel.current?.scrollIntoView({ block: "nearest" });
    panel.current?.querySelector("button")?.focus({ preventScroll: true });
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") cancel();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [pending]);
  return (
    <div className="inventory">
      {visibleItems(sheet, expanded).map(({ item: x, depth, count }) => {
        const worn = sheet.slots.find((slot) => slot.item === x.id),
          closed = !expanded.has(x.id),
          Arrow = closed ? ChevronRight : ChevronDown;
        return (
          <div key={x.id}>
            <div
              style={{
                paddingLeft:
                  "min(12vw, calc(var(--indent,22px) * " +
                  Math.min(depth, 6) +
                  "))",
              }}
              className={
                "inventory-entry" +
                (x.container ? " bag" : "") +
                (worn ? " equipped" : "")
              }
            >
              {depth > 0 && <span className="branch" aria-hidden="true" />}
              <button
                data-record={x.id}
                className="inventory-name"
                onClick={() => {
                  ask("");
                  open(x);
                }}
              >
                <ItemIcon item={x} />
                <span>
                  <span>{x.name}</span>
                  {x.catalogId && <CatalogMark />}
                  {worn && (
                    <small className="worn-mark">
                      <Check aria-hidden />
                      Надето · {worn.name}
                    </small>
                  )}
                  {x.container && (
                    <small>{count ? "Внутри · " + count : "Пусто"}</small>
                  )}
                </span>
                {x.quantity != null &&
                  x.quantity !== "" &&
                  (!x.container || +x.quantity !== 1) && (
                    <strong>×{x.quantity}</strong>
                  )}
                {!x.container && <ChevronRight />}
              </button>
              {x.container && (
                <button
                  aria-expanded={!closed}
                  aria-label={(closed ? "Развернуть " : "Свернуть ") + x.name}
                  onClick={() => {
                    ask("");
                    toggle(x.id);
                  }}
                >
                  <Arrow />
                </button>
              )}
              {x.container && (
                <button
                  aria-label={"Добавить в " + x.name}
                  title="Добавить внутрь"
                  onClick={() => {
                    ask("");
                    add(x);
                  }}
                >
                  <Plus />
                </button>
              )}
              <button
                type="button"
                className="inventory-trash"
                aria-label={"Удалить " + x.name}
                title="Удалить из инвентаря"
                aria-expanded={pending === x.id}
                onClick={(e) => {
                  trigger.current = e.currentTarget;
                  ask(pending === x.id ? "" : x.id);
                }}
              >
                <Trash2 />
              </button>
            </div>
            {pending === x.id && (
              <div
                className="remove-confirm"
                ref={panel}
                role="group"
                aria-label="Подтверждение удаления"
              >
                <div>
                  Удалить «{x.name}»{+x.quantity > 1 ? " ×" + x.quantity : ""}?
                  {count > 0 && (
                    <small>
                      Содержимое ({count}) останется в инвентаре на уровень
                      выше.
                    </small>
                  )}
                  {sheet.slots.some((slot) => slot.item === x.id) && (
                    <small>Предмет будет снят со снаряжения.</small>
                  )}
                </div>
                <div className="remove-actions">
                  <button onClick={cancel}>Отмена</button>
                  <button
                    className="confirm-delete"
                    onClick={() => {
                      ask("");
                      remove(x);
                    }}
                  >
                    Удалить
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
