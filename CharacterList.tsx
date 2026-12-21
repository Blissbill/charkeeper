import { useState, useRef, useEffect } from "react";
import { Check, Download, Trash2 } from "lucide-react";
import type { Sheet } from "./model.ts";
import { download } from "./storage.ts";
import { serializeBackup, exportName } from "./lss.ts";

export function backup(sheet: Sheet) {
  download(serializeBackup(sheet), exportName(sheet.hero.name));
}

export function CharacterList({
  list,
  current,
  open,
  remove,
}: {
  list: Sheet[];
  current?: string;
  open: (x: Sheet) => void;
  remove: (x: Sheet) => Promise<void>;
}) {
  const [pending, ask] = useState("");
  const [busy, wait] = useState(false);
  const [error, warn] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const confirmation = useRef<HTMLDivElement>(null);
  function cancel() {
    ask("");
    warn(false);
    trigger.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!pending) return;
    confirmation.current?.scrollIntoView({ block: "nearest" });
    confirmation.current
      ?.querySelector<HTMLButtonElement>(".cancel-delete")
      ?.focus({ preventScroll: true });
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      if (!busy) cancel();
    };
    document.addEventListener("keydown", escape, true);
    return () => document.removeEventListener("keydown", escape, true);
  }, [pending, busy]);
  async function confirmRemoval(sheet: Sheet) {
    if (busy || sheet.id !== pending) return;
    wait(true);
    try {
      await remove(sheet);
      ask("");
    } catch {
      warn(true);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="character-list">
      {list.map((sheet) => {
        const name = sheet.hero.name || "Без имени";
        const active = sheet.id === current;
        const expanded = sheet.id === pending;
        return (
          <div key={sheet.id}>
            <div className={"character-entry" + (active ? " current" : "")}>
              <button
                className="character-open"
                aria-current={active ? "true" : undefined}
                disabled={busy}
                onClick={() => open(sheet)}
              >
                {active && <Check aria-hidden />}
                <span>
                  {name} · {sheet.hero.level} ур.
                </span>
              </button>
              <button
                className="character-trash"
                disabled={busy}
                title={"Удалить " + name}
                aria-label={"Удалить " + name}
                aria-expanded={expanded}
                onClick={(e) => {
                  if (expanded) return cancel();
                  trigger.current = e.currentTarget;
                  warn(false);
                  ask(sheet.id);
                }}
              >
                <Trash2 />
              </button>
            </div>
            {expanded && (
              <div
                ref={confirmation}
                className="remove-confirm"
                role="group"
                aria-label="Подтверждение удаления персонажа"
              >
                <div>
                  <strong>Удалить «{name}»?</strong>
                  <small>
                    Этот лист и его правки исчезнут из этого браузера. Отменить
                    удаление нельзя.
                  </small>
                </div>
                <button
                  className="save-before-delete"
                  disabled={busy}
                  onClick={() => backup(sheet)}
                >
                  <Download />
                  Скачать копию
                </button>
                <div className="remove-actions">
                  <button
                    className="cancel-delete"
                    disabled={busy}
                    onClick={cancel}
                  >
                    Отмена
                  </button>
                  <button
                    className="confirm-delete"
                    disabled={busy}
                    onClick={() => confirmRemoval(sheet)}
                  >
                    Удалить
                  </button>
                </div>
                {error && (
                  <small role="alert">
                    Не удалось удалить персонажа. Попробуйте ещё раз.
                  </small>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
