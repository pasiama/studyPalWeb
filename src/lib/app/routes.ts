import type { User } from "./types";

export type Area = "student" | "teacher" | "parent";

/** Admins use the teacher area, as they do in the mobile app. */
export function areaFor(user: Pick<User, "role">): Area {
  if (user.role === "teacher" || user.role === "admin") return "teacher";
  return user.role === "parent" ? "parent" : "student";
}

/** `setupComplete` can be missing when the backend falls back to a basic profile, so only an explicit false counts. */
export function needsSetup(user: User) {
  if (user.role === "student") return !user.name || !user.level || user.setupComplete === false;
  if (user.role === "teacher") return user.setupComplete === false;
  return false;
}

/** Where to send someone after login. `next` is only honoured inside their own area. */
export function destinationFor(user: User, next?: string | null) {
  if (needsSetup(user)) return "/setup";
  const home = `/${areaFor(user)}`;
  return next && (next === home || next.startsWith(`${home}/`) || next.startsWith(`${home}?`)) ? next : home;
}
