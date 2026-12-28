import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Cta({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("btn", className)}>
      {children}
      <ArrowRight className="size-4.5" aria-hidden />
    </Link>
  );
}

/** The yellow opening band shared by the inner pages. */
export function PageTop({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <header className="bg-[#facc15] pt-36 pb-16 text-[#020617] sm:pt-44 sm:pb-24">
      <div className="wrap">
        <h1 className="title max-w-4xl text-[clamp(2.6rem,7vw,5.5rem)]!">{title}</h1>
        <div className="lead mt-6 max-w-2xl">{children}</div>
      </div>
    </header>
  );
}

export function Faq({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <section className="band">
      <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <h2 className="title rise">{title}</h2>
        <div className="border-t">
          {items.map(([q, a]) => (
            <details key={q} className="faq border-b">
              <summary className="focus flex items-center justify-between gap-6 py-6 font-display text-lg font-semibold sm:text-xl">
                {q}
                <Plus className="size-5 shrink-0" aria-hidden />
              </summary>
              <p className="max-w-2xl pb-7 leading-relaxed text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
