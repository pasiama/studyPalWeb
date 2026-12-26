"use client";

import { LoaderCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Notice, SubmitButton } from "@/components/app/form";
import { Async, PageHeader, Section, cardClass } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/app/client";
import { plural, shortDate } from "@/lib/app/format";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

type Balance = { balance: number; costs: Record<string, number> };
type Package = { id: string; name: string; credits: number; price: number; badge?: string; };
type Transaction = { id: string; type: string; amount: number; balanceAfter: number; service: string | null; createdAt: string };

const SERVICES: Record<string, string> = {
  question_insight: "AI explanation",
  think_carefully: "Deeper AI explanation",
  essay_marking: "Essay marking",
  visual_grading: "Drawing marked by AI",
  ai_report: "Progress report",
  lesson_content_note: "Lesson note",
  lesson_content_quiz: "Quiz draft",
};
const TYPES: Record<string, string> = {
  PURCHASE: "Credits bought", EARN: "Credits earned", REFUND: "Refund", ADMIN_GRANT: "Added by StudyPal", ADMIN_DEDUCT: "Removed by StudyPal",
};
const describe = (t: Transaction) => {
  const service = SERVICES[t.service ?? ""];
  if (t.type === "SPEND") return service ?? "AI help";
  return t.type === "REFUND" && service ? `Refund: ${service}` : (TYPES[t.type] ?? "Credits changed");
};

/** Balance, packages and history. `path` is this page's address, which Paystack sends people back to. */
export function Credits({
  path,
  intro,
  spending,
  unit,
}: {
  path: string;
  intro: string;
  spending: (costs: Record<string, number>) => string;
  /** What a package is measured in: its price in `costs`, and its name. */
  unit: { cost: string; name: string };
}) {
  const reference = useSearchParams().get("reference");
  const balance = useApi<Balance>("/credits/balance");
  const packages = useApi<Package[]>("/credits/packages");
  const [page, setPage] = useState(1);
  const history = useApi<Transaction[], { data: Transaction[]; pagination: { pages: number } }>(`/credits/history?page=${page}`);
  const pages = history.body?.pagination.pages ?? 1;
  const [buying, setBuying] = useState<string | null>(null);
  const [error, setError] = useState("");

  const buy = async (packageId: string) => {
    setBuying(packageId);
    setError("");
    try {
      const { data } = await api<{ data: { checkoutUrl: string } }>("/credits/purchase/initiate", {
        method: "POST",
        body: { packageId, redirectUrl: `${location.origin}${path}` },
      });
      location.assign(data.checkoutUrl);
    } catch (e) {
      setError(`${errorMessage(e)}. You haven't been charged.`.replace("..", "."));
      setBuying(null);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader title="AI credits">{intro}</PageHeader>
      {reference && <PaymentCheck key={reference} reference={reference} onPaid={() => { balance.reload(); history.reload(); }} />}
      <Async of={balance} rows={1}>
        {(b) => (
          <div className={cn(cardClass, "space-y-1")}>
            <p><span className="font-display text-5xl font-bold tabular-nums">{b.balance}</span> <span className="text-xl text-muted-foreground">{b.balance === 1 ? "credit" : "credits"} left</span></p>
            <p className="text-muted-foreground">
              {spending(b.costs)}
            </p>
          </div>
        )}
      </Async>
      <Section title="Get more credits">
        {error && <Notice>{error}</Notice>}
        <Async of={packages}>
          {(all) => (
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {all.map((p) => (
                <li key={p.id} className={cn(cardClass, "flex flex-col gap-4")}>
                  <div className="flex-1 space-y-1">
                    <p className="font-display text-lg font-semibold">{p.name}</p>
                    <p><span className="font-display text-2xl font-bold tabular-nums">{p.credits.toLocaleString("en-GB")}</span> credits</p>
                    {balance.data && <p className="text-sm text-muted-foreground">Enough for {plural(Math.floor(p.credits / balance.data.costs[unit.cost]), unit.name)}</p>}
                    {p.badge && <p className="text-sm font-medium text-brand-ink">{p.badge}</p>}
                  </div>
                  <SubmitButton type="button" variant="outline" className="hover:bg-muted" pending={buying === p.id} disabled={!!buying} onClick={() => void buy(p.id)} aria-label={`Buy ${p.name} for GH₵${p.price}`}>
                    Buy for GH₵{p.price}
                  </SubmitButton>
                </li>
              ))}
            </ul>
          )}
        </Async>
        <p className="text-sm text-muted-foreground">You pay on Paystack&apos;s secure page, then come back here.</p>
      </Section>
      <Section title="History">
        <Async of={history}>
          {(all) =>
            all.length ? (
              <>
                <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
                  {all.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-4 p-4 sm:px-5">
                      <span>
                        <span className="block font-medium">{describe(t)}</span>
                        <span className="text-sm text-muted-foreground">{shortDate(t.createdAt)}</span>
                      </span>
                      <span className="text-right tabular-nums">
                        <span className="block font-semibold">{t.amount > 0 ? "+" : "−"}{Math.abs(t.amount)}</span>
                        <span className="text-sm text-muted-foreground">{t.balanceAfter} left</span>
                      </span>
                    </li>
                  ))}
                </ul>
                {pages > 1 && (
                  <nav aria-label="History pages" className="flex items-center justify-between gap-3">
                    <Button variant="outline" className="h-10 rounded-xl px-4" disabled={page <= 1} onClick={() => setPage(page - 1)}>Newer</Button>
                    <span className="text-sm text-muted-foreground">Page {page} of {pages}</span>
                    <Button variant="outline" className="h-10 rounded-xl px-4" disabled={page >= pages} onClick={() => setPage(page + 1)}>Older</Button>
                  </nav>
                )}
              </>
            ) : (
              <p className="text-muted-foreground">Nothing yet. Credits you use or buy are listed here.</p>
            )
          }
        </Async>
      </Section>
    </div>
  );
}

/** Confirms a payment after Paystack sends the person back. */
function PaymentCheck({ reference, onPaid }: { reference: string; onPaid: () => void }) {
  const [state, setState] = useState<{ kind: "checking" | "paid" | "waiting" | "failed"; credits?: number }>({ kind: "checking" });
  const [attempt, setAttempt] = useState(0);
  const [paid] = useState(() => onPaid);

  useEffect(() => {
    let live = true;
    api<{ status: string; credits?: number }>(`/credits/purchase/verify/${encodeURIComponent(reference)}`).then(
      (r) => {
        if (!live) return;
        if (r.status === "completed") {
          setState({ kind: "paid", credits: r.credits });
          paid();
        } else setState({ kind: "waiting" });
      },
      (e) => live && setState({ kind: e?.data?.status === "failed" || e?.status === 404 ? "failed" : "waiting" }),
    );
    return () => {
      live = false;
    };
  }, [reference, attempt, paid]);

  if (state.kind === "checking")
    return <p role="status" className="flex items-center gap-2"><LoaderCircle className="size-4 animate-spin" aria-hidden /> Checking your payment</p>;
  if (state.kind === "paid") return <Notice tone="success">Payment received. {plural(state.credits ?? 0, "credit")} added.</Notice>;
  if (state.kind === "failed") return <Notice>This payment didn&apos;t go through, so no credits were added.</Notice>;
  return (
    <Notice>
      We can&apos;t confirm this payment yet. If you paid, your credits will still arrive.{" "}
      <button type="button" className="font-semibold underline" onClick={() => { setState({ kind: "checking" }); setAttempt(attempt + 1); }}>Check again</button>
    </Notice>
  );
}
