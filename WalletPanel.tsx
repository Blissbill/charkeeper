import { useState } from "react";
import { Coins, Minus, Plus } from "lucide-react";
import type { Row } from "./model.ts";
import {
  balanceInUnits,
  coinRate,
  defaultMode,
  type CurrencyMode,
  formatGold,
  denominations,
  walletRows,
} from "./wallet.ts";

export function Balance({
  coins,
  currencyMode = defaultMode,
  open,
}: {
  coins: Row[];
  currencyMode?: CurrencyMode;
  open: () => void;
}) {
  const value = formatGold(balanceInUnits(coins, currencyMode), currencyMode);
  return (
    <button
      className="balance"
      aria-label={"Баланс · " + value + " зм"}
      onClick={open}
    >
      <Coins aria-hidden />
      <div>
        <small>Баланс · зм</small>
        <b
          className={
            value.length > 9 ? "sum-long" : value.length > 6 ? "sum-medium" : ""
          }
        >
          {value}
        </b>
      </div>
    </button>
  );
}

export function Wallet({
  coins,
  currencyMode = defaultMode,
  edit,
  apply,
  close,
}: {
  coins: Row[];
  currencyMode?: CurrencyMode;
  edit: boolean;
  apply: (coins: Row[], currencyMode: CurrencyMode) => Promise<void>;
  close: () => void;
}) {
  const [rows, update] = useState(() => walletRows(coins));
  const [busy, wait] = useState(false);
  const [failed, fail] = useState(false);
  const [mode, setMode] = useState<CurrencyMode>(currencyMode);
  const total = balanceInUnits(rows, mode);
  const other = rows.filter(
    (c) => !coinRate(c.id, mode) && Number(c.quantity) !== 0,
  );
  const changed = mode !== currencyMode;

  function adjust(id: string, n: string | number) {
    update((old) => old.map((r) => (r.id === id ? { ...r, quantity: n } : r)));
  }
  const valid =
    total !== null &&
    rows.every((r) => !coinRate(r.id, mode) || r.quantity !== "");
  return (
    <form
      className="wallet"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid || busy) return;
        wait(true);
        fail(false);
        try {
          const next = coins.map((c) => {
            const row = rows.find((r) => r.id === c.id);
            return row &&
              coinRate(c.id, "standard") &&
              String(row.quantity) !== String(c.quantity ?? 0)
              ? { ...c, quantity: Number(row.quantity) }
              : c;
          });
          for (const row of rows)
            if (
              (coinRate(row.id, mode) || Number(row.quantity) > 0) &&
              coinRate(row.id, "standard") &&
              !coins.some((c) => c.id === row.id)
            )
              next.push({ ...row, quantity: Number(row.quantity) });
          await apply(next, mode);
        } catch {
          wait(false);
          fail(true);
        }
      }}
    >
      <h2>Кошелёк</h2>
      <div className="wallet-total">
        <span>
          <Coins /> Баланс
        </span>
        <strong aria-live="polite">
          {valid ? formatGold(total, mode) : "—"} зм
        </strong>
      </div>
      <label className="currency-mode">
        Курс
        <select
          aria-label="Курс"
          disabled={busy}
          value={mode}
          onChange={(ev) => {
            const mode = ev.target.value as CurrencyMode;
            update((previous) =>
              previous.map((r) =>
                coinRate(r.id, "standard") &&
                !coinRate(r.id, mode) &&
                (r.quantity === "" ||
                  !Number.isSafeInteger(Number(r.quantity)) ||
                  Number(r.quantity) < 0)
                  ? {
                      ...r,
                      quantity: coins.find((c) => c.id === r.id)?.quantity ?? 0,
                    }
                  : r,
              ),
            );
            setMode(mode);
          }}
        >
          <option value="silver1000">1 зм = 1 000 см</option>
          <option value="standard">D&amp;D 2014 · 1 зм = 10 см</option>
        </select>
      </label>
      <small>Курс хранится в листе персонажа. Монеты не обмениваются.</small>
      {denominations.map(({ id, unit, name }) => {
        const rate = coinRate(id, mode);
        if (!rate) return null;
        const r = rows.find((x) => x.id === id)!;
        const n = Number(r.quantity);
        return (
          <div key={id} className="coin-line">
            <label htmlFor={"money-" + id}>
              <i className={"token token-" + id}>{unit}</i>
              <span>
                {r.name}
                {mode === "standard" && (
                  <small>{formatGold(rate, mode)} зм</small>
                )}
              </span>
            </label>
            <div>
              <button
                type="button"
                disabled={busy || !(n > 0)}
                aria-label={"Уменьшить · " + name}
                onClick={() => adjust(id, n - 1)}
              >
                <Minus />
              </button>
              <input
                id={"money-" + id}
                aria-label={name}
                type="number"
                step="1"
                required
                min="0"
                inputMode="numeric"
                disabled={busy}
                value={r.quantity}
                onFocus={(e) => e.target.select()}
                onChange={(e) => adjust(id, e.target.value)}
              />
              <button
                type="button"
                disabled={busy || !Number.isSafeInteger(n + 1)}
                aria-label={"Увеличить · " + name}
                onClick={() => adjust(id, n + 1)}
              >
                <Plus />
              </button>
            </div>
          </div>
        );
      })}
      {other.length > 0 && (
        <p className="hint">
          Вне баланса ·{" "}
          {other.map((c) => c.name + " ×" + c.quantity).join(", ")}. Они
          останутся в инвентаре.
        </p>
      )}
      {changed && <small>Новый курс вступит в силу после применения.</small>}
      {!valid && (
        <p role="alert">
          Укажите количество монет целым числом от нуля. Проверьте размер суммы.
        </p>
      )}
      {failed && (
        <p role="alert">Не удалось сохранить баланс. Попробуйте ещё раз.</p>
      )}
      {edit && (
        <p className="hint">
          После применения сохраните черновик галочкой в шапке.
        </p>
      )}
      <footer>
        <button className="primary" disabled={!valid || busy}>
          Применить
        </button>
        <button type="button" disabled={busy} onClick={close}>
          Отмена
        </button>
      </footer>
    </form>
  );
}
