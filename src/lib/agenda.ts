import type { BoardEvent, LiveEvent } from "./board-types";
import { eventSortKey, isUpcoming, withinDays } from "./format";

export function manualToLive(events: BoardEvent[]): LiveEvent[] {
  return events.map((event) => ({
    id: event.id,
    title: event.title,
    start: event.startsAt,
    end: event.endsAt,
    allDay: /^\d{4}-\d{2}-\d{2}$/.test(event.startsAt),
    place: event.place,
    source: "tafel",
  }));
}

export function mergeAgenda(
  groups: LiveEvent[][],
  timeZone: string,
  now = new Date(),
  options?: { days?: number; allDay?: boolean },
): LiveEvent[] {
  const days = options?.days ?? 2;
  const allDay = options?.allDay !== false;
  const seen = new Set<string>();
  const merged: LiveEvent[] = [];
  for (const group of groups) {
    for (const event of group) {
      if (!allDay && event.allDay) continue;
      if (!withinDays(event, timeZone, now, days)) continue;
      if (!isUpcoming(event, timeZone, now)) continue;
      const key = `${event.title.trim().toLowerCase()}@${event.start.slice(0, 16)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(event);
    }
  }
  merged.sort(
    (a, b) =>
      eventSortKey(a, timeZone) - eventSortKey(b, timeZone) ||
      a.title.localeCompare(b.title),
  );
  const cap = days >= 14 ? 28 : days > 2 ? 20 : 10;
  return merged.slice(0, cap);
}
