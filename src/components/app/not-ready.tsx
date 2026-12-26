"use client";

import Link from "next/link";
import { notFound, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { isActive, navItems } from "@/lib/app/nav";
import type { Area } from "@/lib/app/routes";

/** Stands in for pages in the menu that haven't been built yet. */
export function NotReady({ area }: { area: Area }) {
  const pathname = usePathname();
  const item = navItems(area).find((i) => !i.ready && isActive(i, area, pathname));
  if (!item) notFound();
  return (
    <div className="mx-auto max-w-md space-y-4 py-16 text-center">
      <item.icon className="mx-auto size-10 text-brand-ink" aria-hidden />
      <h1 className="font-display text-2xl font-bold">{item.label} isn&apos;t on the web yet</h1>
      <p className="text-muted-foreground">We&apos;re still building this page. It will open here as soon as it&apos;s ready.</p>
      <Button render={<Link href={`/${area}`} />} nativeButton={false} variant="outline" className="h-11 rounded-xl px-6">
        Back to home
      </Button>
    </div>
  );
}
