import { RichText } from "@/components/app/rich-text";
import { Picture } from "@/components/app/picture";
import { noteFigureUrl, type Figure } from "@/lib/app/notes";
import { cn } from "@/lib/utils";

export const LessonFigure = ({ figure: f }: { figure: Figure }) => (
  <figure className="space-y-2">
    <a href={noteFigureUrl(f.src)} target="_blank" rel="noreferrer" title="Open the picture full size" className={cn("block overflow-hidden rounded-2xl border bg-white outline-none focus-visible:ring-3 focus-visible:ring-ring/50", !f.photo && "p-3")}>
      <Picture src={noteFigureUrl(f.src)} alt={f.alt} className="h-auto w-full" style={{ aspectRatio: `${f.width} / ${f.height}` }} />
    </a>
    <figcaption className="text-base text-muted-foreground">
      <RichText text={f.caption} inline />
      {f.credit && <> <span className="text-sm">Photo: {f.creditUrl ? <a href={f.creditUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">{f.credit}</a> : f.credit}</span></>}
    </figcaption>
  </figure>
);

/** Lines of working, with the equals signs under one another. */
function WorkingLines({ lines }: { lines: string[] }) {
  return (
    <div className="mt-2 grid w-fit max-w-full grid-cols-[minmax(0,auto)_auto_minmax(0,1fr)] gap-x-1.5 gap-y-1.5 rounded-xl border bg-background px-3 py-3 text-[0.92em] tabular-nums max-sm:-ml-7 max-sm:max-w-[calc(100%+1.75rem)] sm:gap-x-2 sm:px-4 sm:text-[1em]">
      {lines.map((line, i) => {
        const [, left, sign, right] = line.match(/^(.*?)\s*([=≈])\s*(.*)$/) ?? [];
        if (!sign) return <div key={i} className="col-span-3"><RichText text={line} inline /></div>;
        return <div key={i} className="contents"><span className="text-right"><RichText text={left} inline /></span><span>{sign}</span><span><RichText text={right} inline /></span></div>;
      })}
    </div>
  );
}

/** The steps of a solution: what to do, then the working under it. */
export const SolutionSteps = ({ steps }: { steps: string[] }) => (
  <ol className="space-y-4">
    {steps.map((s, i) => {
      const [what, ...lines] = s.split("\n");
      return (
        <li key={i} className="flex gap-3">
          <span className="font-semibold tabular-nums">{i + 1}.</span>
          <div className="min-w-0 flex-1"><RichText text={what} inline />{lines.length > 0 && <WorkingLines lines={lines} />}</div>
        </li>
      );
    })}
  </ol>
);
