"use client";

/** A test in progress. Kept on this device so a refresh or lost connection doesn't lose answers. */
export type Attempt = {
  testId: string;
  title: string;
  startedAt: number;
  endsAt: number | null;
  index: number;
  answers: Record<string, string>;
  /** Question id to PNG data URL. */
  drawings: Record<string, string>;
};

const PREFIX = "studypal-attempt";
const keyFor = (userId: string, testId: string) => `${PREFIX}:${userId}:${testId}`;

function read(key: string): Attempt | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

export const loadAttempt = (userId: string, testId: string) => read(keyFor(userId, testId));

/** Returns false when not everything could be stored. Typed answers are saved even if drawings don't fit. */
export function saveAttempt(userId: string, attempt: Attempt) {
  const key = keyFor(userId, attempt.testId);
  for (const drawings of [attempt.drawings, {}]) {
    try {
      localStorage.setItem(key, JSON.stringify({ ...attempt, drawings }));
      return drawings === attempt.drawings;
    } catch {
      // Storage is full or blocked: try again without the drawings.
    }
  }
  return false;
}

export function clearAttempt(userId: string, testId: string) {
  try {
    localStorage.removeItem(keyFor(userId, testId));
  } catch {}
}

/** Tests this person has started and not handed in, newest first. */
export function openAttempts(userId: string): Attempt[] {
  try {
    return Object.keys(localStorage)
      .filter((k) => k.startsWith(`${PREFIX}:${userId}:`))
      .map(read)
      .filter((a): a is Attempt => !!a)
      .sort((a, b) => b.startedAt - a.startedAt);
  } catch {
    return [];
  }
}
