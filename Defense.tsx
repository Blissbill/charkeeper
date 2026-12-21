import { Shield, Shirt, ChevronRight } from "lucide-react";
import { type Sheet, type Row, defense, manualShield, sign } from "./model.ts";

export function DefenseDetails({
  sheet,
  editSlot,
  editBase,
}: {
  sheet: Sheet;
  editSlot: (r: string) => void;
  editBase: () => void;
}) {
  const ac = defense(sheet);
  return (
    <>
      <small>Защита</small>
      <h2>Класс доспеха · {isFinite(ac.value) ? ac.value : "?"}</h2>
      <div className="defense-sum">
        {ac.expanded}
        {ac.includeLss &&
          ac.inherited.total !== 0 &&
          " " + sign(ac.inherited.total)}
        {ac.adjustment !== 0 && " " + sign(ac.adjustment)}
        {ac.hasShield && " " + sign(ac.shieldValue)} ={" "}
        {isFinite(ac.value) ? ac.value : "проверьте формулу"}
      </div>
      <dl>
        <div>
          <dt>Основа</dt>
          <dd>
            {ac.origin}
            <br />
            {ac.base} = {isFinite(ac.subtotal) ? ac.subtotal : "?"}
          </dd>
        </div>
        {ac.inherited.parts.map((part, i) => (
          <div key={i}>
            <dt>Бонус из LSS</dt>
            <dd>
              {part}
              {!ac.includeLss && " · отключён"}
            </dd>
          </div>
        ))}
        {!!ac.adjustment && (
          <div>
            <dt>Доспех</dt>
            <dd>
              {ac.armor?.name} {sign(ac.adjustment)}
            </dd>
          </div>
        )}
        <div>
          <dt>Щит</dt>
          <dd>
            {ac.hasShield
              ? (ac.shield?.name || "Без привязки") + " " + sign(ac.shieldValue)
              : "Не надет"}
          </dd>
        </div>
      </dl>
      <p>Выберите источник, чтобы изменить расчёт.</p>
      <button onClick={() => editSlot("armor")}>
        <Shirt />
        Доспех · {ac.armor?.name || "Не надет"}
        <ChevronRight />
      </button>
      <button onClick={() => editSlot("shield")}>
        <Shield />
        Щит · {ac.shield?.name || (ac.hasShield ? "Без привязки" : "Не надет")}
        <ChevronRight />
      </button>
      <button onClick={editBase}>Изменить основу листа</button>
    </>
  );
}
export function ShieldSelect({
  sheet,
  value,
  onChange,
}: {
  sheet: Sheet;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label>
      Щит
      <select
        aria-label="Щит"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Не надет</option>
        <option value={manualShield}>Обычный щит без привязки (+2)</option>
        {sheet.items
          .filter(
            (x) =>
              !sheet.slots.some(
                (slot) => slot.id !== "shield" && slot.item === x.id,
              ),
          )
          .map((x) => (
            <option key={x.id} value={x.id}>
              {x.name} (
              {sign(Number(x.shieldAC || x.shieldAC === 0 ? x.shieldAC : 2))})
            </option>
          ))}
      </select>
    </label>
  );
}
export function EquipmentFields({
  item,
  type,
  sheet,
  refresh,
}: {
  item: Row;
  type: string;
  sheet: Sheet;
  refresh: () => void;
}) {
  function field(
    key: string,
    label: string,
    placeholder: string,
    numeric = false,
  ) {
    return (
      <label>
        {label}
        <input
          aria-label={label}
          type={numeric ? "number" : "text"}
          placeholder={placeholder}
          value={item[key] ?? ""}
          onChange={(e) => {
            item[key] = e.target.value;
            refresh();
          }}
        />
      </label>
    );
  }
  if (type === "shield")
    return (
      <fieldset>
        <legend>Щит</legend>
        {field("shieldAC", "Бонус КД щита", "2", true)}
        <small>
          Укажите полный бонус щита с учётом магии. Пустое поле даёт +2, ноль
          отключает бонус.
        </small>
      </fieldset>
    );
  if (type !== "armor") return null;
  return (
    <fieldset>
      <legend>Доспех</legend>
      {field("armorBase", "КД доспеха", String(sheet.hero.ac))}
      <small>
        Например, 16 или 12 + [DEX]. Для средней брони [DEX2] ограничивает бонус
        Ловкости до +2. Пустое поле использует основу листа.
      </small>
      {field("armorExtra", "Дополнительно к КД", "0", true)}
      {defense(sheet).inherited.parts.length > 0 && (
        <div className="bag-check">
          <label>
            <input
              type="checkbox"
              checked={!item.excludeAcBonuses}
              onChange={(e) => {
                item.excludeAcBonuses = !e.target.checked;
                refresh();
              }}
            />
            Учитывать бонусы КД из LSS ·{" "}
            {defense(sheet).inherited.parts.join(", ")}
          </label>
        </div>
      )}
    </fieldset>
  );
}
