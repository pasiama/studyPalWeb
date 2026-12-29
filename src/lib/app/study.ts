"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { ApiError, api, errorMessage, responseCache } from "./client";

// ── Words ─────────────────────────────────────────────────────────────────────

export type WordResult = {
  word: string;
  /** Meanings written in StudyPal's own lessons. */
  lessons: { term: string; meaning: string; subject: string; class: number; lesson: string; lessonTitle: string; subjectName: string; className: string }[];
  kinds: { kind: string; from?: string; meanings: { meaning: string; example?: string }[] }[];
  suggestions: string[];
};

// ── Saying a word ─────────────────────────────────────────────────────────────

export const ACCENTS = [["en-GB", "British"], ["en-US", "American"]] as const;
export type Accent = (typeof ACCENTS)[number][0];
/** What a device can be asked to speak: English as the student likes it, and French in the French lessons. */
export type Voice = Accent | "fr-FR";
const ACCENT_KEY = "studypal-accent";

const accentListeners = new Set<() => void>();
const watchAccent = (fn: () => void) => {
  accentListeners.add(fn);
  return () => void accentListeners.delete(fn);
};
const readAccent = (): Accent => {
  try {
    return localStorage.getItem(ACCENT_KEY) === "en-US" ? "en-US" : "en-GB";
  } catch {
    return "en-GB";
  }
};
export function setAccent(accent: Accent) {
  try {
    localStorage.setItem(ACCENT_KEY, accent);
  } catch {}
  accentListeners.forEach((fn) => fn());
}
/** The English the student wants to hear. Ghana's schools use British English, so that comes first. */
export const useAccent = () => useSyncExternalStore(watchAccent, readAccent, () => "en-GB" as Accent);

const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;
/** A voice on the device itself also works without internet. */
const voiceFor = (accent: Voice) =>
  speechSynthesis.getVoices().filter((v) => v.lang.replace("_", "-").startsWith(accent)).sort((a, b) => Number(b.localService) - Number(a.localService))[0];
const watchVoices = (fn: () => void) => {
  if (!canSpeak()) return () => {};
  speechSynthesis.addEventListener("voiceschanged", fn);
  return () => speechSynthesis.removeEventListener("voiceschanged", fn);
};

/** "other": the device can speak, but not in this accent. */
export const useVoice = (accent: Voice) =>
  useSyncExternalStore(watchVoices, () => (!canSpeak() ? "none" : !speechSynthesis.getVoices().length || voiceFor(accent) ? "ready" : "other"), () => "ready");

/** The French in a table cell or a list of key words, without the marks that are only for the eye. */
export const frenchToSay = (text: string) => text.replace(/\*/g, "").replace(/\s*[/→]\s*/g, ", ");

export function speak(text: string, accent: Voice) {
  if (!canSpeak()) return;
  speechSynthesis.cancel();
  const said = new SpeechSynthesisUtterance(text.replace(/\s*\([^)]*\)/g, ""));
  const voice = voiceFor(accent);
  said.lang = accent;
  if (voice) said.voice = voice;
  said.rate = 0.85;
  speechSynthesis.speak(said);
}

// ── Sticky notes ──────────────────────────────────────────────────────────────

export type StudyNote = { id: string; text: string; createdAt: string; updatedAt: string };
export type NotesGroup = {
  key: string;
  subject: string;
  class: number;
  /** Null when the lesson has been renamed or taken away. */
  lesson: string | null;
  title: string;
  subjectName: string;
  className: string;
  topicTitle: string;
  notes: StudyNote[];
};

export type NoteState = "new" | "waiting" | "saving" | "saved" | "failed" | "removed";
export type Entry = { id: string; lesson: string; text: string; state: NoteState; error?: string; onServer: boolean };

const SAVE_AFTER = 800;
const RETRY_AFTER = 15_000;

/**
 * What was typed since the page opened, kept outside the page so that leaving a lesson never loses it.
 * Until the server has a note, a copy stays on the device, and is sent the next time StudyPal opens.
 */
let owner: string | null = null;
let entries: readonly Entry[] = [];
const timers = new Map<string, number>();
const listeners = new Set<() => void>();
const NONE: readonly Entry[] = [];

const draftsKey = () => `studypal-notes:${owner}`;
const unsaved = (e: Entry) => e.state === "waiting" || e.state === "saving" || e.state === "failed" || (e.state === "removed" && e.onServer);

function commit(next: readonly Entry[]) {
  entries = next;
  try {
    const drafts = entries.filter(unsaved).map(({ id, lesson, text, state, onServer }) => ({ id, lesson, text, onServer, removed: state === "removed" }));
    if (drafts.length) localStorage.setItem(draftsKey(), JSON.stringify(drafts));
    else localStorage.removeItem(draftsKey());
  } catch {}
  listeners.forEach((fn) => fn());
}
const patch = (id: string, change: Partial<Entry>) => commit(entries.map((e) => (e.id === id ? { ...e, ...change } : e)));

function schedule(id: string, delay: number) {
  window.clearTimeout(timers.get(id));
  timers.set(id, window.setTimeout(() => void push(id), delay));
}

async function push(id: string) {
  const mine = owner;
  const e = entries.find((x) => x.id === id);
  // A save already on its way looks again when it is done.
  if (!e || !unsaved(e) || e.state === "saving") return;
  const { text, lesson } = e;
  const remove = e.state === "removed" || !text.trim();
  if (!remove) patch(id, { state: "saving", error: undefined });
  try {
    if (!remove) await api(`/study/notes/${id}`, { method: "PUT", body: { lesson, text } });
    else if (e.onServer) await api(`/study/notes/${id}`, { method: "DELETE" });
    if (owner !== mine) return;
    for (const path of responseCache.keys()) if (path.startsWith("/study/notes")) responseCache.delete(path);
    const now = entries.find((x) => x.id === id);
    if (!now) return;
    const changed = now.text !== text || (now.state === "removed" && !remove);
    patch(id, { onServer: !remove, state: now.state === "removed" ? "removed" : changed ? "waiting" : "saved" });
    if (changed) schedule(id, 0);
  } catch (err) {
    if (owner !== mine) return;
    const now = entries.find((x) => x.id === id);
    if (now?.state !== "removed") patch(id, { state: "failed", error: errorMessage(err) });
    // Asking again only helps when the server couldn't be reached or had a problem of its own.
    if (!(err instanceof ApiError) || !err.status || err.status >= 500) schedule(id, RETRY_AFTER);
  }
}

const sendAll = () => entries.filter(unsaved).forEach((e) => schedule(e.id, 0));

function openFor(userId: string) {
  if (owner === userId) return;
  timers.forEach((t) => window.clearTimeout(t));
  timers.clear();
  owner = userId;
  let drafts: (Pick<Entry, "id" | "lesson" | "text" | "onServer"> & { removed: boolean })[] = [];
  try {
    drafts = JSON.parse(localStorage.getItem(draftsKey()) ?? "[]");
  } catch {}
  entries = drafts.map(({ removed, ...d }) => ({ ...d, state: removed ? "removed" : "waiting" }));
  listeners.forEach((fn) => fn());
  sendAll();
}

const watch = (fn: () => void) => {
  if (!listeners.size) window.addEventListener("online", sendAll);
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (!listeners.size) window.removeEventListener("online", sendAll);
  };
};

/** Notes typed on this device since StudyPal was opened, over what the server last sent. */
export function useNoteEntries() {
  const { user } = useAuth();
  const id = user?.id;
  useEffect(() => {
    if (id) openFor(id);
  }, [id]);
  return useSyncExternalStore(watch, () => entries, () => NONE);
}

/** `crypto.randomUUID` is missing on pages that aren't https, such as a phone on the same Wi-Fi in testing. */
export function makeId() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("").replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5");
}

export function newNote(lesson: string, id = makeId()) {
  commit([...entries, { id, lesson, text: "", state: "new", onServer: false }]);
  return id;
}

/** `blank` is the empty paper that waits beside a lesson; it becomes a note with the first letter. */
export function editNote(id: string, lesson: string, text: string, blank = false) {
  if (blank) newNote(lesson, id);
  if (entries.some((e) => e.id === id)) patch(id, { text, ...(entries.find((e) => e.id === id)!.state === "saving" ? {} : { state: "waiting" }) });
  else commit([...entries, { id, lesson, text, state: "waiting", onServer: true }]);
  schedule(id, SAVE_AFTER);
}

export function removeNote(id: string, lesson: string) {
  const e = entries.find((x) => x.id === id);
  // While a save is on its way the note may be on the server already.
  if (e) patch(id, { state: "removed", onServer: e.onServer || e.state === "saving" });
  else commit([...entries, { id, lesson, text: "", state: "removed", onServer: true }]);
  schedule(id, 0);
}

export const retryNote = (id: string) => schedule(id, 0);

export type ShownNote = { id: string; text: string; state?: NoteState; error?: string };

/** The server's notes with what has been typed since on top. */
export function mergeNotes(server: StudyNote[], local: readonly Entry[], lesson: string): ShownNote[] {
  const typed = new Map(local.map((e) => [e.id, e]));
  const known = new Set(server.map((n) => n.id));
  return [...server.map((n) => typed.get(n.id) ?? n), ...local.filter((e) => e.lesson === lesson && !known.has(e.id))].filter((n) => !("state" in n) || n.state !== "removed");
}
