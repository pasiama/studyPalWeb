"use client";

import { ArrowLeft, Search, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Query } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  children,
  back,
  action,
}: {
  title: string;
  children?: React.ReactNode;
  back?: { href: string; label: string };
  action?: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      {back && (
        <Link
          href={back.href}
          className="flex w-fit items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h1 className="font-display text-3xl font-bold tracking-tight text-balance break-words">{title}</h1>
          {children && <div className="max-w-2xl text-muted-foreground">{children}</div>}
        </div>
        {action}
      </div>
    </div>
  );
}

export function Section({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("space-y-3", className)}>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-xl font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export const cardClass = "rounded-2xl border bg-card p-5";
export const rowLinkClass =
  "transition-colors hover:border-foreground/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export function ActionLink({
  href,
  className,
  variant,
  children,
}: {
  href: string;
  className?: string;
  variant?: "default" | "outline";
  children: React.ReactNode;
}) {
  return (
    <Button
      render={<Link href={href} />}
      nativeButton={false}
      variant={variant}
      className={cn("h-11 rounded-xl px-5 font-semibold", className)}
    >
      {children}
    </Button>
  );
}

export function Empty({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon: LucideIcon;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-12 text-center">
      <Icon className="size-8 text-brand-ink" aria-hidden />
      <p className="font-display text-lg font-semibold">{title}</p>
      {children && <p className="max-w-md text-muted-foreground">{children}</p>}
      {action}
    </div>
  );
}

function Loading({ rows }: { rows: number }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Loading</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-20 rounded-2xl bg-muted motion-safe:animate-pulse" />
      ))}
    </div>
  );
}

/** Loading, error and ready states for one request. Old data stays up if a refresh fails. */
export function Async<T>({
  of,
  rows = 3,
  notFound,
  children,
}: {
  of: Query<T>;
  rows?: number;
  /** Said instead of the server's message when the thing doesn't exist or isn't theirs. */
  notFound?: string;
  children: (data: T) => React.ReactNode;
}) {
  if (of.data !== undefined) return children(of.data);
  if (of.error) {
    const missing = of.status === 404 || of.status === 403;
    return (
      <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl border p-5">
        <p>{missing && notFound ? notFound : of.error}</p>
        {!missing && (
          <Button variant="outline" className="h-10 rounded-xl px-4" onClick={of.reload}>
            Try again
          </Button>
        )}
      </div>
    );
  }
  return <Loading rows={rows} />;
}

/** A labelled proportion. The number is always written out, so the bar is never the only cue. */
export function Meter({ value, label, className }: { value: number; label: string; className?: string }) {
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-2 overflow-hidden rounded-full bg-muted", className)}
    >
      <div className="h-full rounded-full bg-panel dark:bg-primary" style={{ width: `${value}%` }} />
    </div>
  );
}

export function SearchField({ label, ...props }: Omit<React.ComponentProps<"input">, "type"> & { label: string }) {
  return (
    <div className="relative w-full sm:max-w-sm">
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input type="search" aria-label={label} placeholder={label} className="h-11 rounded-full bg-background pr-4 pl-10 text-base md:text-base" {...props} />
    </div>
  );
}

/** Links that switch the view on one page, so each view has its own address. */
export function Tabs({ label, items }: { label: string; items: { label: string; href: string; current: boolean; count?: number }[] }) {
  return (
    <nav aria-label={label} className="-mx-4 flex gap-1 overflow-x-auto border-b px-4 sm:mx-0 sm:px-0 print:hidden">
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          scroll={false}
          aria-current={t.current ? "page" : undefined}
          className={cn(
            "flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
            t.current ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {t.label}
          {!!t.count && <span className="rounded-full bg-muted px-2 text-xs tabular-nums">{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

export const selectClass =
  "h-11 rounded-full border border-input bg-background px-4 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";
