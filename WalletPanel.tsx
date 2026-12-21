import { useState } from "react";
import { Coins, Minus, Plus } from "lucide-react";
import type { Row } from "./model.ts";
import {
  balanceInCopper,
  formatGold,
  denominations,
  walletRows,
} from "./wallet.ts";

export function Balance({ coins, open }: { coins: Row[]; open: () => void }) {
  const value = formatGold(balanceInCopper(coins));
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
  edit,
  apply,
  close,
}: {
  coins: Row[];
  edit: boolean;
  apply: (coins: Row[]) => Promise<void>;
  close: () => void;
}) {
  const [rows, update] = useState(() => walletRows(coins));
  const [busy, wait] = useState(false);
  const [failed, fail] = useState(false);
  const total = balanceInCopper(rows);
  function adjust(id: string, n: string | number) {
    update((old) => old.map((r) => (r.id === id ? { ...r, quantity: n } : r)));
  }
  const valid =
    total !== null &&
    rows.every(
      (r) => !denominations.some((d) => d.id === r.id) || r.quantity !== "",
    );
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
            return row && denominations.some((d) => d.id === c.id)
              ? { ...c, quantity: Number(row.quantity) }
              : c;
          });
          for (const row of rows)
            if (!coins.some((c) => c.id === row.id))
              next.push({ ...row, quantity: Number(row.quantity) });
          await apply(next);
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
        <strong aria-live="polite">{valid ? formatGold(total) : "—"} зм</strong>
      </div>
      <small>Сумма в золотых монетах. Номиналы хранятся отдельно.</small>
      {denominations.map(({ id, unit, name, rate }) => {
        const r = rows.find((x) => x.id === id)!;
        const n = Number(r.quantity);
        return (
          <div key={id} className="coin-line">
            <label htmlFor={"money-" + id}>
              <i className={"token token-" + id}>{unit}</i>
              <span>
                {r.name}
                <small>{formatGold(rate)} зм</small>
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
