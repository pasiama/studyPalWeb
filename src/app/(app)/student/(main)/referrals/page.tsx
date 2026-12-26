"use client";

import { Check, Copy, Gift, Share2 } from "lucide-react";
import { useState } from "react";
import { Async, Empty, Meter, PageHeader, Section, cardClass } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { plural, shortDate } from "@/lib/app/format";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

type Stats = {
  referralCode: string;
  confirmedReferrals: number;
  pendingReferrals: number;
  confirmedEarnings: number;
  pendingEarnings: number;
};
type Entry = { name: string; date: string; amount: number; status: string };
const NEEDED = 10;

export default function ReferralsPage() {
  const stats = useApi<Stats>("/referrals/stats");
  const log = useApi<Entry[]>("/referrals/log");
  return (
    <div className="space-y-8">
      <PageHeader title="Refer and earn">Earn GH₵5 for each friend who signs up with your code.</PageHeader>
      <Async of={stats}>
        {(s) => (
          <div className="grid gap-4 md:grid-cols-2">
            <ShareCode code={s.referralCode} />
            <div className={cn(cardClass, "space-y-4")}>
              <p>
                <span className="font-display text-4xl font-bold tabular-nums">GH₵{s.confirmedEarnings}</span> earned
                {s.pendingEarnings > 0 && <span className="block text-sm text-muted-foreground">GH₵{s.pendingEarnings} more waiting for friends to finish signing up</span>}
              </p>
              <Meter value={Math.min(100, (s.confirmedReferrals / NEEDED) * 100)} label="Progress towards a payout" />
              <p className="text-sm text-muted-foreground">
                {s.confirmedReferrals >= NEEDED
                  ? "You've reached the 10 friends needed for a payout. Requesting one isn't open on the web yet."
                  : `${s.confirmedReferrals} of ${NEEDED} friends needed before you can be paid`}
              </p>
            </div>
          </div>
        )}
      </Async>
      <Section title="Friends you've invited">
        <Async of={log}>
          {(all) =>
            all.length ? (
              <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
                {all.map((e, i) => (
                  <li key={i} className="flex justify-between gap-4 p-4 sm:px-5">
                    <span>
                      <span className="block font-medium">{e.name}</span>
                      <span className="text-sm text-muted-foreground">Joined {shortDate(e.date)}</span>
                    </span>
                    <span className="text-right">
                      <span className="block tabular-nums">GH₵{e.amount}</span>
                      <span className="text-sm text-muted-foreground">{e.status === "confirmed" ? "Earned" : "Waiting"}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty icon={Gift} title="Nobody has used your code yet">{plural(NEEDED, "friend")} gets you to your first payout.</Empty>
            )
          }
        </Async>
      </Section>
    </div>
  );
}

function ShareCode({ code }: { code: string }) {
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
            onClick={() => navigator.share({ title: "StudyPal", text: `Practise for BECE and WASSCE with me on StudyPal. Use my code ${code} when you sign up.`, url: link }).catch(() => {})}
          >
            <Share2 aria-hidden /> Share
          </Button>
        )}
      </div>
    </div>
  );
}
