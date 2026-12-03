import type { NewTrip } from "../api/trips";

/** Properties sent with a Pendo Track Event. */
export type TrackProperties = Record<string, string | number | boolean | string[]>;

declare global {
  interface Window {
    /** The Pendo agent, when it's installed on the page. It attaches the visitor and account itself. */
    pendo?: { track: (event: string, properties?: TrackProperties) => void };
  }
}

const DAY_MS = 86_400_000;

/** A trip date ("YYYY-MM-DD") as UTC midnight, so day counts don't shift with time zones. */
function toUtcDay(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

/** The number of days a trip spans, counting both the start and the end date. */
export function tripLengthDays(trip: Pick<NewTrip, "startDate" | "endDate">): number {
  return Math.round((toUtcDay(trip.endDate) - toUtcDay(trip.startDate)) / DAY_MS) + 1;
}

/** The number of days from today until a trip starts (negative once it has started). */
export function daysUntilStart(trip: Pick<NewTrip, "startDate">): number {
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((toUtcDay(trip.startDate) - today) / DAY_MS);
}
