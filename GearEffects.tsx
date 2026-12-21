import {
  type Sheet,
  type Row,
  find,
  row,
  skillEffects,
  effectStatus,
  sign,
} from "./model.ts";
import { Plus, Trash2 } from "lucide-react";

export function EffectEditor({
  item,
  sheet,
  refresh,
}: {
  item: Row;
  sheet: Sheet;
  refresh: () => void;
}) {
  const effects = skillEffects(item);
  function update() {
    item.skillEffects = effects;
    refresh();
  }
  return (
    <details className="gear-effects">
      <summary>
        Эффекты снаряжения{effects.length ? " · " + effects.length : ""}
      </summary>
      <small>
        Действуют, пока вещь надета. Если бонус уже внесён вручную, уберите его
        перед добавлением.
      </small>
      {effects.map((e, i) => (
        <div className="effect-line" key={i}>
          <select
            required
            aria-label="Навык"
            value={e.skillId}
            onChange={(ev) => {
              e.skillId = ev.target.value;
              update();
            }}
          >
            <option value="">Навык…</option>
            {sheet.skills.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Эффект"
            value={e.type}
            onChange={(ev) => {
              e.type = ev.target.value as typeof e.type;
              update();
            }}
          >
            <option value="bonus">Бонус</option>
            <option value="adv">Преимущество</option>
            <option value="dis">Помеха</option>
          </select>
          {e.type === "bonus" && (
            <input
              type="number"
              aria-label="Величина бонуса"
              required
              value={e.value ?? ""}
              onChange={(ev) => {
                e.value =
                  ev.target.value === "" ? undefined : Number(ev.target.value);
                update();
              }}
            />
          )}
          <button
            type="button"
            aria-label="Убрать эффект"
            onClick={() => {
              effects.splice(i, 1);
              update();
            }}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="outline"
        onClick={() => {
          effects.push({ skillId: "", type: "bonus", value: 1 });
          update();
        }}
      >
        <Plus />
        Добавить эффект
      </button>
      {!!effects.length && (
        <>
          <label>
            <input
              type="checkbox"
              checked={!!item.needsAttunement}
              onChange={(ev) => {
                item.needsAttunement = ev.target.checked;
                refresh();
              }}
            />
            Требуется настройка
          </label>
          <label>
            Условие активации
            <input
              placeholder="Например, поднят капюшон"
              value={item.effectSwitch || ""}
              onChange={(ev) => {
                item.effectSwitch = ev.target.value;
                item.effectActive = false;
                refresh();
              }}
            />
          </label>
        </>
      )}
    </details>
  );
}

export function ItemControls({
  sheet,
  item,
  save,
}: {
  sheet: Sheet;
  item: Row;
  save: () => void;
}) {
  const worn = sheet.slots.find((x) => x.item === item.id);
  const slot = worn || find(sheet.slots, item.gearType);
  const effects = skillEffects(item);
  const attuned = sheet.attune.find((x) => x.item === item.id);
  const canEquip = slot && !["armor", "shield"].includes(slot.id);
  if (!effects.length && !canEquip) return null;
  const reason = effectStatus(sheet, item);
  return (
    <div className="gear-effects">
      {canEquip && (
        <button
          className="outline"
          onClick={() => {
            const old = find(sheet.items, slot.item);
            if (
              old &&
              !worn &&
              !confirm(
                "Заменить «" + old.name + "» в слоте «" + slot.name + "»?",
              )
            )
              return;
            slot.item = worn ? "" : item.id;
            item.gearType = slot.id;
            save();
          }}
        >
          {worn ? "Снять" : "Надеть"} · {slot.name}
        </button>
      )}
      {effects.length > 0 && (
        <>
          <b>{reason || "Эффекты активны"}</b>
          {effects.map((e, i) => (
            <div key={i}>
              {find(sheet.skills, e.skillId)?.name || "Навык удалён"} ·{" "}
              {e.type === "adv"
                ? "Преимущество"
                : e.type === "dis"
                  ? "Помеха"
                  : sign(e.value ?? 0)}
              {e.note && " · " + e.note}
            </div>
          ))}
          {item.needsAttunement && (
            <label>
              <input
                type="checkbox"
                checked={!!attuned?.checked}
                onChange={(ev) => {
                  if (attuned) attuned.checked = ev.target.checked;
                  else
                    sheet.attune.push(
                      row(item.name, { item: item.id, checked: true }),
                    );
                  save();
                }}
              />
              Настроено
            </label>
          )}
          {item.effectSwitch && (
            <label>
              <input
                type="checkbox"
                checked={!!item.effectActive}
                disabled={!worn}
                onChange={(ev) => {
                  item.effectActive = ev.target.checked;
                  save();
                }}
              />
              {item.effectSwitch}
            </label>
          )}
        </>
      )}
    </div>
  );
}
