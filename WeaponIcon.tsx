import {
  Axe,
  Hammer,
  Sparkles,
  Sword,
  Swords,
  Sun,
  Zap,
  Wand,
  ChevronDown,
} from "lucide-react";
import { weaponType, weaponLabels } from "./weaponType.ts";

const glyphs: Record<string, typeof Sword> = {
  sword: Sword,
  sun: Sun,
  storm: Zap,
  axe: Axe,
  hammer: Hammer,
  staff: Wand,
  magic: Sparkles,
  other: Swords,
};
// Дополнительные силуэты на той же сетке 24 × 24, что и Lucide.
const paths: Record<string, string> = {
  dagger: "M4 13l7 7M7.5 16.5l-4 4M2 19l3 3M6 14l6-7 9-4-4 9-7 6",
  rapier: "M3 21 21 3M5 13l6 6M5 13C-1 20 6 25 11 19M5 13Q12 11 11 19",
  bow: "M3 3C4 7 11 4 16 8s1 12 5 13L4 20 3 3ZM3 21 21 3M16 3h5v5",
  crossbow: "M12 2v13M9 5l3-3 3 3M2 12Q12 2 22 12L12 16 2 12ZM10 15v7h4v-7",
  spear: "M3 21 16 8M12 12l1-6 9-4-4 9-6 1ZM8 13l3 3",
};
export function WeaponIcon({
  name,
  choice,
}: {
  name: string;
  choice?: string;
}) {
  const type = weaponType(name, choice),
    Icon = glyphs[type];
  if (Icon) return <Icon className="weapon-glyph" aria-hidden="true" />;
  return (
    <svg
      className="weapon-glyph"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[type]} />
    </svg>
  );
}
export function WeaponPicker({
  name,
  choice,
  onChange,
}: {
  name: string;
  choice?: string;
  onChange: (key: string) => void;
}) {
  const current = weaponLabels[weaponType(name, choice)];
  return (
    <details className="weapon-picker">
      <summary>
        <WeaponIcon name={name} choice={choice} />
        <span>Значок оружия</span>
        <b>{choice ? current : "Авто · " + current}</b>
        <ChevronDown />
      </summary>
      <div>
        {Object.entries({ auto: "Авто", ...weaponLabels }).map(
          ([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={(choice || "auto") === key}
              onClick={(e) => {
                const panel = e.currentTarget.closest("details")!;
                panel.open = false;
                panel.querySelector("summary")?.focus({ preventScroll: true });
                onChange(key === "auto" ? "" : key);
              }}
            >
              <WeaponIcon name={name} choice={key} />
              {label}
            </button>
          ),
        )}
      </div>
    </details>
  );
}
