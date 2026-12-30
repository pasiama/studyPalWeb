import { RichText } from "@/components/app/rich-text";
import { hasVoice, type Formula, type NotesLesson } from "@/lib/app/notes";
import { SpeakButton } from "./speak-button";

const Formulas = ({ items }: { items: Formula[] }) => (
  <dl className="space-y-3">
    {items.map((f) => (
      <div key={f.name} className="space-y-1">
        <dt className="text-sm text-muted-foreground">{f.name}</dt>
        <dd className="rounded-xl bg-primary/15 px-3 py-2 font-medium"><RichText text={f.formula} inline /></dd>
        {f.note && <dd className="text-sm text-muted-foreground"><RichText text={f.note} inline /></dd>}
      </div>
    ))}
  </dl>
);

/** What to keep from a lesson: the main point, the formulas and the key words. */
export function MustKnow({ lesson: l }: { lesson: NotesLesson }) {
  const points = l.blocks.flatMap((b) => (b.type === "callout" && b.kind === "remember" ? [b.text] : []));
  const facts = l.subject === "mathematics" ? "Formulas" : "Formulas and facts";
  return (
    <div className="space-y-6">
      {points.map((p) => <RichText key={p} text={p} />)}
      {l.formulas.length > 0 && <div className="space-y-3"><h3 className="font-semibold">{facts}</h3><Formulas items={l.formulas} /></div>}
      {l.topicFormulas.length > 0 && (
        <details>
          <summary className="w-fit cursor-pointer rounded-sm font-semibold text-brand-ink focus-visible:outline-2 focus-visible:outline-ring">More from this topic</summary>
          <div className="mt-4 space-y-5">
            {l.topicFormulas.map((t) => <div key={t.id} className="space-y-2"><h4 className="font-medium">{t.title}</h4><Formulas items={t.formulas} /></div>)}
          </div>
        </details>
      )}
      <div className="space-y-2">
        <h3 className="font-semibold">Key words</h3>
        <dl className="space-y-3">
          {l.words.map((w) => (
            <div key={w.term}>
              <dt className="flex items-center justify-between gap-2 font-medium">{w.term}{hasVoice(l.subject) && <SpeakButton text={w.term} french={l.subject === "french"} />}</dt>
              <dd className="text-muted-foreground"><RichText text={w.meaning} inline /></dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
