"use client";

import { Check, Copy, Share2 } from "lucide-react";
import { useState } from "react";
import { cardClass } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ShareCode({
  code,
  message = "Practise for BECE and WASSCE with me on StudyPal.",
}: {
  code: string;
  message?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [canShare] = useState(() => typeof navigator !== "undefined" && !!navigator.share);
  const link = `${location.origin}/register?ref=${encodeURIComponent(code)}`;
  return (
    <div className={cn(cardClass, "space-y-4")}>
      <div>
        <p className="text-sm text-muted-foreground">Your code</p>
        <p className="font-display text-3xl font-bold tracking-wide break-all select-all">{code}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button
          className="h-11 rounded-xl px-5 font-semibold"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setCopied(true);
              setTimeout(() => setCopied(false), 2500);
            } catch {
              // Clipboard blocked: the code above can still be selected and copied.
            }
          }}
        >
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          <span aria-live="polite">{copied ? "Link copied" : "Copy invite link"}</span>
        </Button>
        {canShare && (
          <Button
            variant="outline"
            className="h-11 rounded-xl px-5"
            onClick={() => navigator.share({ title: "StudyPal", text: `${message} Use my code ${code} when you sign up.`, url: link }).catch(() => {})}
          >
            <Share2 aria-hidden /> Share
          </Button>
        )}
      </div>
    </div>
  );
}
