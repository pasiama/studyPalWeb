"use client";

import { SmilePlus } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export type Reaction = { id: string; userId: string; emoji: string };

const NAMES: Record<string, string> = {
  "👍": "Thumbs up", "❤️": "Heart", "😂": "Laughing", "😮": "Surprised", "😢": "Sad", "🔥": "Fire", "🎉": "Celebrate", "✅": "Tick",
};

export function Reactions({
  reactions,
  choices,
  userId,
  onToggle,
  disabled,
}: {
  reactions: Reaction[];
  choices: string[];
  userId: string;
  onToggle: (emoji: string, mine: boolean) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const used = [...new Set(reactions.map((r) => r.emoji))];
  const mine = (emoji: string) => reactions.some((r) => r.emoji === emoji && r.userId === userId);
  const pill = "flex h-8 items-center gap-1 rounded-full border px-2.5 text-sm hover:border-foreground/40 focus-visible:outline-2 focus-visible:outline-ring";
  const pick = (emoji: string) => {
    onToggle(emoji, mine(emoji));
    setOpen(false);
  };
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {used.map((emoji) => {
        const count = reactions.filter((r) => r.emoji === emoji).length;
        return (
          <button key={emoji} type="button" disabled={disabled} aria-pressed={mine(emoji)} aria-label={`${NAMES[emoji] ?? emoji}, ${count}`} onClick={() => pick(emoji)} className={cn(pill, "bg-background", mine(emoji) && "border-brand-ink bg-primary/15")}>
            <span aria-hidden>{emoji}</span> <span className="tabular-nums">{count}</span>
          </button>
        );
      })}
      {!disabled && (
        <>
          <button type="button" aria-label="Add a reaction" aria-expanded={open} onClick={() => setOpen(!open)} className={cn(pill, "bg-background text-muted-foreground")}>
            <SmilePlus className="size-4" aria-hidden />
          </button>
          {open &&
            choices.filter((c) => !used.includes(c)).map((emoji) => (
              <button key={emoji} type="button" aria-label={NAMES[emoji] ?? emoji} onClick={() => pick(emoji)} className={cn(pill, "border-transparent text-lg hover:bg-muted")}>
                {emoji}
              </button>
            ))}
        </>
      )}
    </div>
  );
}
