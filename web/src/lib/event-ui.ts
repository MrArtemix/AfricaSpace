import type { Phase } from "~/lib/events";

export const EVENT_TYPES = [
  "conference",
  "launch",
  "salon",
  "astronomical",
  "hackathon",
  "competition",
  "institutional",
  "training",
] as const;

export type EventTypeKey = (typeof EVENT_TYPES)[number];

/** Accent CSS classes for event type chips. */
export function eventTypeAccent(type: string): string {
  switch (type) {
    case "launch":
      return "border-solar/35 bg-solar/12 text-solar-dim";
    case "conference":
    case "institutional":
      return "border-stellar/35 bg-stellar/12 text-stellar-dim";
    case "hackathon":
    case "competition":
      return "border-emerald-400/35 bg-emerald-500/12 text-emerald-300";
    case "astronomical":
      return "border-violet-400/35 bg-violet-500/12 text-violet-300";
    case "salon":
    case "training":
      return "border-border bg-surface-2/80 text-muted";
    default:
      return "border-border bg-surface-2/80 text-muted";
  }
}

export function phaseAccent(phase: Phase): string {
  switch (phase) {
    case "during":
      return "bg-emerald-500/15 text-emerald-300";
    case "before":
      return "bg-stellar/15 text-stellar-dim";
    default:
      return "bg-surface-2 text-muted";
  }
}

export type CountdownParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  done: boolean;
};

export function getCountdownParts(target: Date | string, now = Date.now()): CountdownParts {
  const end = typeof target === "string" ? new Date(target).getTime() : target.getTime();
  const totalMs = Math.max(0, end - now);
  const done = totalMs <= 0;
  const sec = Math.floor(totalMs / 1000);
  return {
    days: Math.floor(sec / 86400),
    hours: Math.floor((sec % 86400) / 3600),
    minutes: Math.floor((sec % 3600) / 60),
    seconds: sec % 60,
    totalMs,
    done,
  };
}

/** Days until start (ceil). Negative if past. */
export function daysUntil(startDate: string, now = Date.now()): number {
  const start = new Date(startDate).getTime();
  const dayMs = 86_400_000;
  return Math.ceil((start - now) / dayMs);
}

export type ProximityKind = "live" | "today" | "tomorrow" | "days" | null;

export function proximityKind(
  startDate: string,
  phase: Phase,
  now = Date.now(),
): { kind: ProximityKind; days?: number } {
  if (phase === "during") return { kind: "live" };
  if (phase === "after") return { kind: null };
  const days = daysUntil(startDate, now);
  if (days <= 0) return { kind: "today" };
  if (days === 1) return { kind: "tomorrow" };
  if (days <= 7) return { kind: "days", days };
  return { kind: null };
}

export function dayKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Number of days in a month (0-indexed). */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/** Day of week for the 1st of the month (Monday = 0). */
export function getFirstDayOfWeek(year: number, month: number): number {
  const d = new Date(year, month, 1).getDay();
  return d === 0 ? 6 : d - 1;
}

/**
 * Parse year/month/day from an ISO date string WITHOUT converting to local
 * timezone. An event stored as "2025-03-01T00:00:00Z" will always be parsed
 * as March 1st regardless of the user's timezone offset.
 */
export function parseIsoDate(iso: string): { year: number; month: number; day: number } {
  const part = iso.slice(0, 10).split("-");
  return {
    year: Number(part[0]),
    month: Number(part[1]) - 1,
    day: Number(part[2]),
  };
}
