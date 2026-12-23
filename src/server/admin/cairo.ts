import "server-only";

const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });

/** A moment as Cairo wall-clock time, "YYYY-MM-DDTHH:mm", the value of a datetime-local field. */
export function toCairoLocal(iso: string | Date) {
  const p = Object.fromEntries(parts.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Cairo wall-clock time to UTC. Egypt has daylight saving, so the offset is measured, not assumed. */
export function fromCairoLocal(local: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null;
  const wall = Date.parse(`${local}:00Z`);
  if (Number.isNaN(wall)) return null;
  const offset = (at: number) => Date.parse(`${toCairoLocal(new Date(at))}:00Z`) - at;
  return new Date(wall - offset(wall - offset(wall)));
}
