"use client";

import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";

// The maths and markdown code is large, so it only loads when some text needs it.
const Content = dynamic(() => import("./rich-text-content"));

const needsFormatting = (s: string) => /[\\$*_~`#<>|[\]&⁄¦]|^\s*([-+]|\d+[.)])\s|\n\s*([-+]|\d+[.)])\s|https?:/.test(s);

/** Text written in markdown, with LaTeX and underlining, as used in questions and lessons. */
export function RichText({ text, inline, className }: { text: string | null | undefined; inline?: boolean; className?: string }) {
  if (!text) return null;
  if (inline) return <span className={cn("whitespace-pre-line", className)}>{needsFormatting(text) ? <Content text={text} inline /> : text}</span>;
  return (
    <div className={cn("rich-text", className)}>
      {needsFormatting(text) ? <Content text={text} /> : text.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
    </div>
  );
}
