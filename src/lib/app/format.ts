export const percent = (score: number | null | undefined, max: number | null | undefined) =>
  max ? Math.min(100, Math.round(((score ?? 0) / max) * 100)) : 0;

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;

export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const clockTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export function ago(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  if (mins < 1440) return `${Math.floor(mins / 60)} hr ago`;
  return shortDate(iso);
}

/** The backend stores several lists as JSON text. */
export function parseJson<T>(value: unknown, fallback: T): T {
  if (value == null || value === "") return fallback;
  if (typeof value !== "string") return value as T;
  try {
    return JSON.parse(value) ?? fallback;
  } catch {
    return fallback;
  }
}

export const lessonHref = (subject: string, topic: string, level?: string | null) =>
  `/student/library/lesson?${new URLSearchParams({ subject, topic, level: level || "JHS" })}`;
