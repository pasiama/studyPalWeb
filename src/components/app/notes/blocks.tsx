import { FlaskConical, Lightbulb, PinIcon, Sprout, TriangleAlert } from "lucide-react";
import { RichText } from "@/components/app/rich-text";
import { SpeakButton } from "@/components/app/study/speak-button";
import { type Block } from "@/lib/app/notes";
import { cn } from "@/lib/utils";
import { LessonFigure, SolutionSteps } from "./solution";

/** Markdown joins single line breaks; the lessons mean them. */
const lines = (s: string) => s.replace(/([^\n])\n(?!\n)/g, "$1  \n");

const List = ({ items, ordered }: { items: string[]; ordered?: boolean }) => {
  const Tag = ordered ? "ol" : "ul";
  return <Tag className={cn("space-y-1.5 pl-6", ordered ? "list-decimal" : "list-disc")}>{items.map((x, i) => <li key={i}><RichText text={x} inline /></li>)}</Tag>;
};

const CALLOUTS = {
  think: { icon: Lightbulb, box: "bg-primary/15" },
  careful: { icon: TriangleAlert, box: "bg-destructive/10" },
  life: { icon: Sprout, box: "bg-success/10" },
  remember: { icon: PinIcon, box: "border-2 border-primary" },
};

/** A column headed "French" can be listened to, line by line or as a whole. */
function LessonTable({ block }: { block: Extract<Block, { type: "table" }> }) {
  const french = block.head.indexOf("French");
  const cell = (c: string, k: number) => (k === french && c ? <span className="flex items-start justify-between gap-2"><span className="py-1.5"><RichText text={c} inline /></span><SpeakButton text={c} french /></span> : french >= 0 ? <span className="block py-1.5"><RichText text={c} inline /></span> : <RichText text={c} inline />);
  return (
    <div className="overflow-x-auto rounded-2xl border" tabIndex={0} role="region" aria-label={block.caption ?? "Table"}>
      <table className="w-full text-left text-base">
        {block.caption && <caption className="border-b bg-muted px-4 py-3 text-left font-semibold">
          <span className="flex flex-wrap items-center justify-between gap-2">{block.caption}{french >= 0 && <SpeakButton french label="Listen to all" text={block.rows.map((r) => r[french]).filter(Boolean).join("\n")} />}</span>
        </caption>}
        <thead>
          <tr className="border-b">{block.head.map((h, i) => <th key={i} scope="col" className="min-w-24 px-4 py-2.5 align-bottom font-semibold"><RichText text={h} inline /></th>)}</tr>
        </thead>
        <tbody>
          {block.rows.map((r, i) => (
            <tr key={i} className="border-b last:border-0">
              {r.map((c, k) => (k === 0 ? <th key={k} scope="row" className="px-4 py-2.5 align-top font-medium">{cell(c, k)}</th> : <td key={k} className="px-4 py-2.5 align-top">{cell(c, k)}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LessonBlock({ block: b }: { block: Block }) {
  switch (b.type) {
    case "text":
      return <RichText text={b.text} />;
    case "heading":
      return <h2 className="pt-4 font-display text-2xl font-semibold text-balance">{b.text}</h2>;
    case "list":
      return <List items={b.items} ordered={b.ordered} />;
    case "table":
      return <LessonTable block={b} />;
    case "figure":
      return <LessonFigure figure={b} />;
    case "callout": {
      const { icon: Icon, box } = CALLOUTS[b.kind];
      return (
        <aside className={cn("space-y-2 rounded-2xl p-5", box)}>
          <h3 className="flex items-center gap-2 font-display text-lg font-semibold"><Icon className="size-5 shrink-0" aria-hidden />{b.title}</h3>
          <RichText text={lines(b.text)} />
        </aside>
      );
    }
    case "example":
      return (
        <section className="space-y-3 rounded-2xl bg-muted p-5">
          <h3 className="font-display text-lg font-semibold">{b.title}</h3>
          <RichText text={b.question} />
          {b.figure && <LessonFigure figure={b.figure} />}
          <h4 className="font-semibold">Solution</h4>
          <SolutionSteps steps={b.steps} />
          {b.solutionFigure && <LessonFigure figure={b.solutionFigure} />}
          <p className="border-t pt-3"><span className="font-semibold">Answer: </span><RichText text={b.answer} inline /></p>
        </section>
      );
    case "activity":
      return (
        <section className="space-y-4 rounded-2xl border bg-card p-5">
          <h3 className="flex items-center gap-2 font-display text-xl font-semibold"><FlaskConical className="size-5 shrink-0 text-brand-ink" aria-hidden />Try it: {b.title}</h3>
          {b.safety && <p className="rounded-xl bg-destructive/10 px-4 py-3"><span className="font-semibold">Stay safe. </span><RichText text={b.safety} inline /></p>}
          <div className="space-y-2"><h4 className="font-semibold">You need</h4><List items={b.need} /></div>
          <div className="space-y-2"><h4 className="font-semibold">What to do</h4><List items={b.steps} ordered /></div>
          <details>
            <summary className="w-fit cursor-pointer rounded-sm font-semibold text-brand-ink focus-visible:outline-2 focus-visible:outline-ring">What should happen, and why?</summary>
            <div className="mt-3 space-y-2 border-l-4 border-primary pl-4"><p><RichText text={b.see} inline /></p><p><RichText text={b.why} inline /></p></div>
          </details>
        </section>
      );
  }
}
