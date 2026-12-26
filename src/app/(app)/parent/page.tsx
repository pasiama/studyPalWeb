"use client";

import { useState } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { firstName } from "@/components/app/stats";
import { api, errorMessage } from "@/lib/app/client";

export default function ParentHome() {
  const { user, reload } = useAuth();
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linked, setLinked] = useState(false);
  if (!user) return null;
  const children = user.studentLinks?.map((l) => l.student) ?? [];

  async function link(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    setLinked(false);
    try {
      await api("/auth/link-child", { method: "POST", body: { inviteCode: code.trim().toUpperCase() } });
      setCode("");
      setLinked(true);
      await reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-bold tracking-tight">Hello, {firstName(user.name)}</h1>
        <p className="text-muted-foreground">
          {children.length ? "Here's how your children are doing." : "Link your child's account to follow their progress."}
        </p>
      </div>

      {children.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2">
          {children.map((c) => (
            <li key={c.id} className="rounded-2xl border bg-card p-5">
              <h2 className="font-display text-xl font-semibold">{c.name ?? "Your child"}</h2>
              <p className="text-sm text-muted-foreground">
                {[c.class ?? c.level, c.school].filter(Boolean).join(", ") || "Class not set"}
              </p>
              <p className="mt-4">
                {c.totalTests > 0 ? (
                  <>
                    <span className="font-display text-2xl font-semibold">{c.avgScore}%</span>{" "}
                    <span className="text-muted-foreground">
                      average over {c.totalTests} {c.totalTests === 1 ? "test" : "tests"}
                    </span>
                  </>
                ) : (
                  <span className="text-muted-foreground">No tests taken yet</span>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={link} className="max-w-md space-y-4">
        <h2 className="font-display text-xl font-semibold">{children.length ? "Link another child" : "Link your child"}</h2>
        <TextField
          label="Invite code"
          placeholder="PARENT-A1B2C3"
          hint="It's in the SMS you got when your child added you. If you can't find it, ask them to resend it from their profile."
          autoCapitalize="characters"
          autoComplete="off"
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        {error && <Notice>{error}</Notice>}
        {linked && <Notice tone="success">Child linked.</Notice>}
        <SubmitButton pending={pending} className="w-auto px-6">
          Link child
        </SubmitButton>
      </form>
    </div>
  );
}
