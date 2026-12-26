import { ArrowLeft } from "lucide-react";

export function AuthHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h1 className="font-display text-3xl font-bold tracking-tight text-balance">{title}</h1>
      {children && <p className="text-muted-foreground">{children}</p>}
    </div>
  );
}

export function BackButton({ onClick, children = "Back" }: { onClick: () => void; children?: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-fit items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
    >
      <ArrowLeft className="size-4" aria-hidden />
      {children}
    </button>
  );
}

export const linkClass =
  "rounded-sm font-semibold text-brand-ink underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-ring";
