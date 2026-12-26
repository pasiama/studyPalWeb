import Link from "next/link";
import { AnswerSheet } from "@/components/app/answer-sheet";
import { Logo } from "@/components/app/logo";
import { WhenReady } from "@/components/app/when-ready";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <AnswerSheet />
      <div className="flex flex-col px-5 py-5 sm:px-10">
        <header className="flex items-center justify-between">
          <Link href="/" aria-label="StudyPal website" className="rounded-xl lg:invisible">
            <Logo />
          </Link>
          <ThemeToggle />
        </header>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <WhenReady>{children}</WhenReady>
        </main>
      </div>
    </div>
  );
}
