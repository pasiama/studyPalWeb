"use client";

import { LogOut, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { NAV, isActive, navItems } from "@/lib/app/nav";
import type { Area } from "@/lib/app/routes";
import type { User } from "@/lib/app/types";
import { cn } from "@/lib/utils";
import { useAuth } from "./auth-provider";
import { Guard } from "./guard";
import { Logo } from "./logo";
import { Avatar } from "./picture";

export function Shell({ area, children }: { area: Area; children: React.ReactNode }) {
  return (
    <Guard area={area}>
      {(user) => (
        <Frame area={area} user={user}>
          {children}
        </Frame>
      )}
    </Guard>
  );
}

function describe(user: User) {
  if (user.role === "student") return [user.class ?? user.level, user.course].filter(Boolean).join(", ") || "Student";
  return user.role[0].toUpperCase() + user.role.slice(1);
}

function Frame({ area, user, children }: { area: Area; user: User; children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const items = navItems(area);
  const current = items.find((i) => isActive(i, area, pathname));

  return (
    <div className="min-h-dvh lg:pl-64 print:pl-0">
      <a
        href="#content"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block print:hidden">
        <Sidebar area={area} user={user} />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/90 px-4 backdrop-blur sm:px-8 print:hidden">
        <p className="font-display text-lg font-semibold">{current?.label ?? "StudyPal"}</p>
        <ThemeToggle />
      </header>

      <main id="content" tabIndex={-1} className="mx-auto w-full max-w-6xl has-data-wide:max-w-[84rem] px-4 pt-6 pb-28 outline-none sm:px-8 lg:py-8">
        {children}
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
      >
        {items
          .filter((i) => i.tab)
          .map((item) => {
            const active = item === current;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(tabClass, active && "font-semibold text-foreground")}
              >
                <span className={cn("rounded-full px-3.5 py-1", active && "bg-primary text-primary-foreground")}>
                  <item.icon className="size-5" aria-hidden />
                </span>
                {item.label}
              </Link>
            );
          })}
        <button type="button" onClick={() => setMenuOpen(true)} className={tabClass}>
          <span className="px-3.5 py-1">
            <Menu className="size-5" aria-hidden />
          </span>
          More
        </button>
      </nav>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-72 border-none p-0" showCloseButton={false}>
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <Sidebar area={area} user={user} onNavigate={() => setMenuOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  );
}

const tabClass =
  "flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs text-muted-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

/** The menu is longer than some screens, so the current page is scrolled to. */
const keepInView = (link: HTMLElement | null) => link?.scrollIntoView({ block: "nearest" });

function Sidebar({ area, user, onNavigate }: { area: Area; user: User; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { signOut } = useAuth();
  const [leaving, setLeaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const name = user.name || user.email;

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <Link
        href={`/${area}`}
        onClick={onNavigate}
        className="mx-5 mt-4 mb-2 w-fit rounded-xl text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      >
        <Logo />
      </Link>

      <nav aria-label={onNavigate ? "Menu" : "Sidebar"} className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV[area].map((group, i) => (
          <div key={group.title ?? i}>
            {group.title && <p className="px-3 pb-1.5 text-xs text-slate-400">{group.title}</p>}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(item, area, pathname);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      ref={active ? keepInView : undefined}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-10 items-center gap-3 rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                        active
                          ? "bg-sidebar-primary text-sidebar-primary-foreground"
                          : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      )}
                    >
                      <item.icon className="size-4.5 shrink-0" aria-hidden />
                      {item.label}
                      {!item.ready && !active && <span className="ml-auto text-xs font-normal text-slate-400">Soon</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-3 px-2">
          <Avatar name={name} src={user.avatarUrl} className="bg-sidebar-accent text-white" />
          <div className="min-w-0 flex-1 text-sm">
            <p className="truncate font-semibold text-white">{name}</p>
            <p className="truncate text-xs">{describe(user)}</p>
          </div>
          <button
            type="button"
            aria-label="Log out"
            title="Log out"
            disabled={leaving}
            onClick={async () => {
              setLeaving(true);
              setFailed(false);
              try {
                await signOut();
              } catch {
                setFailed(true);
                setLeaving(false);
              }
            }}
            className="flex size-10 items-center justify-center rounded-full hover:bg-sidebar-accent hover:text-white focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
          >
            <LogOut className="size-4.5" aria-hidden />
          </button>
        </div>
        {failed && (
          <p role="alert" className="px-2 pt-2 text-xs text-white">
            Couldn&apos;t log you out. Check your connection and try again.
          </p>
        )}
      </div>
    </div>
  );
}
