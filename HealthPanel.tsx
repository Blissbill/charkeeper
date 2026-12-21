import { useState } from "react";
import { Heart, Minus, Plus } from "lucide-react";
import type { Row } from "./model.ts";
import { changeHealth, type Health } from "./health.ts";

function read(hero: Row): Health {
  return {
    hp: Number(hero.hp || 0),
    max: Number(hero.max || 0),
    temp: Number(hero.temp || 0),
  };
}
function Readout({ value: { hp, max, temp } }: { value: Health }) {
  const scale = Math.max(1, max, hp + temp);
  const size = (hp + "/" + max + (temp ? " +" + temp : "")).length;
  return (
    <div className="hp-readout">
      <small>Здоровье</small>
      <b
        style={{
          maxWidth: "100%",
          fontSize: size > 6 ? "min(1.65rem," + 180 / size + "cqw)" : undefined,
        }}
      >
        {hp}/{max}
        {temp > 0 && (
          <span className="hp-temp" aria-label={"Временные хиты " + temp}>
            {" "}
            +{temp}
          </span>
        )}
      </b>
      <div className="hp-track" aria-hidden>
        <span style={{ width: (hp / scale) * 100 + "%" }} />
        {temp > 0 && <span style={{ width: (temp / scale) * 100 + "%" }} />}
      </div>
    </div>
  );
}
export function HealthButton({ hero, open }: { hero: Row; open: () => void }) {
  return (
    <button className="health" onClick={open}>
      <Heart aria-hidden />
      <Readout value={read(hero)} />
    </button>
  );
}
const fields = { hp: "Текущие", max: "Максимум", temp: "Временные" };
export function HealthPanel({
  hero,
  apply,
  close,
  edit,
}: {
  hero: Row;
  apply: (value: Health) => Promise<void>;
  close: () => void;
  edit: boolean;
}) {
  const [draft, set] = useState<Record<keyof Health, string | number>>(() =>
    read(hero),
  );
  const [amount, enter] = useState("1");
  const [busy, wait] = useState(false);
  const [failed, fail] = useState(false);
  const value = { hp: +draft.hp, max: +draft.max, temp: +draft.temp };
  const valid =
    Object.values(draft).every(
      (v) => v !== "" && Number.isSafeInteger(+v) && +v >= 0,
    ) && value.hp <= value.max;
  const pending = amount !== "1" && amount !== "";
  const ready = valid && Number.isSafeInteger(+amount) && +amount > 0 && !busy;
  function adjust(sign: number) {
    set(changeHealth(value, sign * +amount));
    enter("1");
  }
  return (
    <form
      className="hp-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid || pending || busy) return;
        wait(true);
        try {
          await apply(value);
        } catch {
          fail(true);
          wait(false);
        }
      }}
    >
      <h2>Здоровье</h2>
      <div className="hp-preview">
        <Readout value={valid ? value : read(hero)} />
      </div>
      <div className="hp-actions">
        <button type="button" disabled={!ready} onClick={() => adjust(-1)}>
          <Minus />
          Урон
        </button>
        <input
          type="number"
          aria-label="Количество хитов"
          inputMode="numeric"
          min="1"
          value={amount}
          onFocus={(e) => e.target.select()}
          onChange={(e) => enter(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.preventDefault();
          }}
        />
        <button type="button" disabled={!ready} onClick={() => adjust(1)}>
          <Plus />
          Лечение
        </button>
      </div>
      {pending ? (
        <p className="hint" role="status">
          {ready
            ? "Нажмите «Урон» или «Лечение», чтобы учесть введённое количество."
            : "Проверьте хиты и введите положительное целое количество."}
        </p>
      ) : (
        <p className="hint">
          Урон сначала снимает временные хиты. Лечение восстанавливает только
          обычные.
        </p>
      )}
      <div className="hp-fields">
        {(Object.keys(fields) as (keyof Health)[]).map((k) => (
          <label key={k}>
            {fields[k]}
            <input
              type="number"
              inputMode="numeric"
              min="0"
              value={draft[k]}
              onFocus={(e) => e.target.select()}
              onChange={(e) => set({ ...draft, [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      {!valid && (
        <p role="alert">
          {value.hp > value.max
            ? "Текущие хиты превышают максимум."
            : "Введите целые числа от нуля."}
        </p>
      )}
      {failed && (
        <p role="alert">Не удалось сохранить хиты. Попробуйте ещё раз.</p>
      )}
      {edit && (
        <p className="hint">
          После применения сохраните черновик галочкой в шапке.
        </p>
      )}
      <footer>
        <button className="primary" disabled={!valid || pending || busy}>
          Применить
        </button>
        <button type="button" disabled={busy} onClick={close}>
          Отмена
        </button>
      </footer>
    </form>
  );
}
