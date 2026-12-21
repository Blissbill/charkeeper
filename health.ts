export type Health = { hp: number; max: number; temp: number };
export function changeHealth({ hp, max, temp }: Health, delta: number): Health {
  if (delta >= 0) return { hp: Math.min(max, hp + delta), max, temp };
  return {
    hp: Math.max(0, hp + Math.min(0, temp + delta)),
    max,
    temp: Math.max(0, temp + delta),
  };
}
