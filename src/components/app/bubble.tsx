import { cn } from "@/lib/utils";

/** One bubble from an objective answer sheet. Shaded means chosen or done. */
export function Bubble({
  shaded,
  children,
  className,
}: {
  shaded?: boolean;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative inline-flex h-5 w-8 shrink-0 items-center justify-center rounded-full border border-current/40 text-[0.65rem] font-bold",
        className,
      )}
    >
      {shaded && <span className="shade-in absolute -inset-px rounded-full bg-primary" />}
      <span className={cn("relative", shaded && "text-primary-foreground")}>{children}</span>
    </span>
  );
}

/** Progress through a short sequence, one bubble per step. */
export function StepBubbles({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex items-center gap-3 text-muted-foreground">
      <span className="flex gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <Bubble key={i} shaded={i < step}>
            {i + 1}
          </Bubble>
        ))}
      </span>
      <span className="text-sm">
        Step {step} of {total}
      </span>
    </div>
  );
}
