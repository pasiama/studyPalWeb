"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/app/logo";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  { name: "Why switch", href: "/#why" },
  { name: "Features", href: "/features" },
  { name: "Pricing", href: "/pricing" },
  { name: "About", href: "/about" },
  { name: "Contact", href: "/contact" },
];
// These pages open on the yellow band, so the bar starts out see-through over it.
const YELLOW = ["/", "/features", "/pricing", "/about", "/contact"];

export const Navbar = () => {
  const pathname = usePathname();
  const { scrollY, scrollYProgress } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const solid = scrolled || open;
  const onYellow = !solid && YELLOW.includes(pathname);

  return (
    <nav
      aria-label="Main"
      className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid ? "bg-background text-foreground shadow-[0_1px_0_var(--border)]" : onYellow ? "text-[#020617]" : "text-foreground")}
    >
      <div className="wrap flex h-18 items-center justify-between gap-6">
        <Link href="/" aria-label="StudyPal home" className="focus rounded-xl">
          <Logo className={onYellow ? "[&>span:first-child]:bg-[#020617] [&_svg]:text-[#facc15]" : ""} />
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={pathname === l.href ? "page" : undefined}
              className="focus rounded-full px-4 py-2.5 font-medium underline-offset-8 hover:underline aria-[current=page]:underline"
            >
              {l.name}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login" className="focus hidden rounded-full px-4 py-2.5 font-medium underline-offset-8 hover:underline sm:block">Log in</Link>
          <Link href="/register" className={cn("btn hidden min-h-11! px-5! py-2! sm:inline-flex", onYellow ? "btn-ink" : "btn-sun")}>Sign up</Link>
          <button type="button" aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)} className="focus flex size-11 items-center justify-center rounded-full lg:hidden">
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {solid && <motion.div aria-hidden style={{ scaleX: scrollYProgress }} className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-primary" />}

      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.2 }} className="absolute inset-x-0 top-full h-[calc(100dvh-4.5rem)] overflow-y-auto bg-background lg:hidden">
            <div className="wrap flex flex-col py-6">
              {LINKS.map((l) => (
                <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="border-b py-4 font-display text-3xl font-semibold tracking-tight">{l.name}</Link>
              ))}
              <div className="mt-8 grid grid-cols-2 gap-3">
                <Link href="/login" className="btn btn-line">Log in</Link>
                <Link href="/register" className="btn btn-sun">Sign up</Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};
