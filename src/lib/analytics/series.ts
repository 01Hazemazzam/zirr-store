import type { Daily } from "./types";

export type Point = { day: string; placed: number; net: number; orders: number };

/** Up to 60 days stay daily. Longer ranges become full weeks counted back from the last day, so no point covers a part of a week. */
export function toSeries(daily: Daily[]): { points: Point[]; weekly: boolean } {
  const point = (d: Daily): Point => ({ day: d.day, placed: Number(d.placed_value), net: Number(d.net_revenue), orders: Number(d.orders) });
  if (daily.length <= 60) return { points: daily.map(point), weekly: false };
  const points: Point[] = [];
  for (let end = daily.length; end >= 7; end -= 7) {
    const week = daily.slice(end - 7, end).map(point);
    points.unshift({ day: week[0].day, placed: week.reduce((s, x) => s + x.placed, 0), net: week.reduce((s, x) => s + x.net, 0), orders: week.reduce((s, x) => s + x.orders, 0) });
  }
  return { points, weekly: true };
}
