"use client";

import { Volume2 } from "lucide-react";
import { ACCENTS, frenchToSay, setAccent, speak, useAccent, useVoice } from "@/lib/app/study";
import { cn } from "@/lib/utils";

/** Says a word aloud, in French or in the English accent the student has chosen. */
export function SpeakButton({ text: shown, french, label, className }: { text: string; french?: boolean; label?: string; className?: string }) {
  const english = useAccent();
  const accent = french ? "fr-FR" : english;
  const text = french ? frenchToSay(shown) : shown;
  if (useVoice(accent) === "none") return null;
  return (
    <button
      type="button"
      onClick={() => speak(text, accent)}
      aria-label={label ?? `Listen to ${text}`}
      title="Listen"
      className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-full text-brand-ink hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring", label && "w-auto gap-1.5 px-3 text-sm font-semibold", className)}
    >
      <Volume2 className="size-5" aria-hidden />{label}
    </button>
  );
}

/** Tells the student how to listen, and what to do when the device has no French voice. */
export function FrenchVoiceNote() {
  const voice = useVoice("fr-FR");
  return (
    <p className="rounded-xl bg-primary/15 px-4 py-3">
      {voice === "ready" ? "Tap the speaker beside the French words to hear them. Listen first, then say them aloud."
        : voice === "none" ? "This browser can't read French aloud. Try Chrome or Edge, or ask your teacher to read it with you."
          : "This device has no French voice, so the words may sound wrong. Chrome and Edge have one when you're online."}
    </p>
  );
}

export function AccentPicker() {
  const accent = useAccent();
  const voice = useVoice(accent);
  if (voice === "none") return <p className="text-sm text-muted-foreground">This browser can&apos;t read words aloud. Try Chrome or Edge.</p>;
  return (
    <div className="space-y-2">
      <fieldset className="flex items-center gap-2">
        <legend className="sr-only">Pronunciation</legend>
        {ACCENTS.map(([value, label]) => (
          <label key={value} className="flex min-h-9 cursor-pointer items-center rounded-full border px-3.5 text-sm font-medium has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
            <input type="radio" value={value} checked={accent === value} onChange={() => setAccent(value)} className="sr-only" />
            {label}
          </label>
        ))}
      </fieldset>
      {voice === "other" && (
        <p className="text-sm text-muted-foreground">
          This device has no {accent === "en-GB" ? "British" : "American"} voice, so you&apos;ll hear a different accent. Chrome and Edge have both when you&apos;re online.
        </p>
      )}
    </div>
  );
}
