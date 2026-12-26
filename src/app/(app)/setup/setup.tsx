"use client";

import { useAuth } from "@/components/app/auth-provider";
import { Guard } from "@/components/app/guard";
import { Logo } from "@/components/app/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { StudentSetup } from "./student-setup";
import { TeacherSetup } from "./teacher-setup";

export function Setup() {
  const { signOut } = useAuth();
  return (
    <Guard area="setup">
      {(user) => (
        <div className="mx-auto min-h-dvh max-w-2xl px-5 py-5 sm:px-8">
          <header className="flex items-center justify-between">
            <Logo />
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => void signOut().catch(() => {})}
                className="min-h-10 rounded-lg px-2 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                Log out
              </button>
              <ThemeToggle />
            </div>
          </header>
          <main className="py-10">{user.role === "teacher" ? <TeacherSetup user={user} /> : <StudentSetup user={user} />}</main>
        </div>
      )}
    </Guard>
  );
}
