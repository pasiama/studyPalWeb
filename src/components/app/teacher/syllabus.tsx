import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { cardClass, rowLinkClass } from "@/components/app/page";
import { Picture } from "@/components/app/picture";
import { figureUrl, subStrandTitle, type Exemplar, type Indicator, type Strand, type Unit } from "@/lib/app/syllabus";
import { cn } from "@/lib/utils";

/** Strands and sub-strands down the side on wide screens. Phones use the page's dropdown. */
export function SyllabusContents({ strands, current, href }: { strands: Strand[]; current: string; href: (at: string) => string }) {
  return (
    <nav aria-label="Strands" className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] space-y-5 overflow-y-auto pr-2 pb-4 lg:block">
      {strands.map((s) => (
        <div key={s.number} className="space-y-1">
          <p className="px-3 text-sm font-semibold">{s.number}. {s.title}</p>
          <ul>
            {s.subStrands.map((x) => {
              const at = `${s.number}.${x.number}`;
              return (
                <li key={at}>
                  <Link
                    href={href(at)}
                    aria-current={at === current ? "true" : undefined}
                    className={cn(
                      "flex gap-2 rounded-lg px-3 py-2 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                      at === current ? "bg-secondary font-medium" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <span className="tabular-nums">{at}</span>
                    <span>{subStrandTitle(x)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

const NESTED = /^(•|o\s|[-–]\s|\(?[a-z][.)]\s|\(?[ivx]+[.)]\s)/;

function Exemplars({ items }: { items: Exemplar[] }) {
  return (
    <div className="space-y-2.5">
      {items.map((e, i) =>
        e.figure ? (
          // Printed on white, so they keep a white ground in dark mode.
          <div key={i} className="w-fit max-w-full overflow-x-auto rounded-lg bg-white p-2">
            <Picture src={figureUrl(e.figure.src)} alt={e.figure.alt || "Diagram from the curriculum"} className="h-auto max-w-none sm:max-w-full" style={{ width: Math.round(e.figure.width * 1.3), aspectRatio: `${e.figure.width} / ${e.figure.height}` }} />
          </div>
        ) : (
          <p key={i} className={cn("break-words", NESTED.test(e.text) && "pl-5")}>{e.text}</p>
        ),
      )}
    </div>
  );
}

function IndicatorCard({ indicator: i, lang }: { indicator: Indicator; lang?: string }) {
  return (
    <article className={cn(cardClass, "space-y-4")}>
      <header className="space-y-1">
        <p className="text-sm font-medium text-brand-ink tabular-nums">{i.code}</p>
        <h4 lang={lang} className="text-lg font-semibold text-pretty">{i.text}</h4>
      </header>
      {i.exemplars.length > 0 && (
        <div className="space-y-2">
          <h5 className="text-sm font-semibold text-muted-foreground">Exemplars</h5>
          <div lang={lang}><Exemplars items={i.exemplars} /></div>
        </div>
      )}
      {i.competencies.length > 0 && (
        <div className="space-y-2 border-t pt-4 text-sm">
          <h5 className="font-semibold text-muted-foreground">Core competencies</h5>
          <ul className="space-y-1">
            {i.competencies.map((c, k) => <li key={k}>{c}</li>)}
          </ul>
        </div>
      )}
    </article>
  );
}

export function SyllabusUnit({ unit, previous, next, href, french }: { unit: Unit; previous?: Unit; next?: Unit; href: (at: string) => string; french: boolean }) {
  const lang = french ? "fr" : undefined;
  return (
    <div className="min-w-0 space-y-8">
      <div className="space-y-1">
        <p className="text-sm text-muted-foreground">Strand {unit.strand.number}: <span lang={lang}>{unit.strand.title}</span></p>
        <h2 lang={lang} className="font-display text-2xl font-bold text-balance">{unit.at} {subStrandTitle(unit)}</h2>
      </div>
      {unit.standards.map((s) => (
        <section key={s.code} className="space-y-3">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-muted-foreground">Content standard <span className="tabular-nums">{s.code}</span></h3>
            {s.text && <p lang={lang} className="max-w-prose whitespace-pre-line">{s.text}</p>}
          </div>
          {s.indicators.map((i) => <IndicatorCard key={i.code} indicator={i} lang={lang} />)}
        </section>
      ))}
      <nav aria-label="Sub-strands" className="grid gap-3 sm:grid-cols-2">
        {previous && (
          <Link href={href(previous.at)} className={cn(cardClass, rowLinkClass, "flex items-center gap-3")}>
            <ArrowLeft className="size-4 shrink-0" aria-hidden />
            <span><span className="block text-sm text-muted-foreground">Previous</span>{subStrandTitle(previous)}</span>
          </Link>
        )}
        {next && (
          <Link href={href(next.at)} className={cn(cardClass, rowLinkClass, "flex items-center justify-end gap-3 text-right sm:col-start-2")}>
            <span><span className="block text-sm text-muted-foreground">Next</span>{subStrandTitle(next)}</span>
            <ArrowRight className="size-4 shrink-0" aria-hidden />
          </Link>
        )}
      </nav>
    </div>
  );
}
