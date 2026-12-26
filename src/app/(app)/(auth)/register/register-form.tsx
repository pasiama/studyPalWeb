"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AcademicFields, type Academic, academicComplete, emptyAcademic } from "@/components/app/academic-fields";
import { AuthHeading, BackButton, linkClass } from "@/components/app/auth-heading";
import { useAuth } from "@/components/app/auth-provider";
import { Bubble, StepBubbles } from "@/components/app/bubble";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { PasswordRules, isStrongPassword } from "@/components/app/password-rules";
import { api, errorMessage } from "@/lib/app/client";
import { destinationFor } from "@/lib/app/routes";
import type { AuthResult } from "@/lib/app/types";
import { cn } from "@/lib/utils";

const ROLES = [
  { id: "student", letter: "A", title: "I'm a student", text: "Practise past questions and see what to work on." },
  { id: "parent", letter: "B", title: "I'm a parent", text: "Follow your child's scores and progress." },
  { id: "teacher", letter: "C", title: "I'm a teacher", text: "Set quizzes and track your classes." },
] as const;
type RoleId = (typeof ROLES)[number]["id"];

type Response =
  | (AuthResult & { step: "registered" })
  | { success: true; step: "payment_required"; data: { authorization_url: string } };

export function RegisterForm() {
  const router = useRouter();
  const { status, user, signIn } = useAuth();

  // Invite links carry the friend's code.
  const ref = useSearchParams().get("ref") ?? "";

  const [step, setStep] = useState(1);
  const [role, setRole] = useState<RoleId | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", email: "", password: "", confirm: "", referralCode: ref });
  const [academic, setAcademic] = useState<Academic>(emptyAcademic);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "signed-in" && user) router.replace(destinationFor(user));
  }, [status, user, router]);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));
  const total = role && role !== "student" ? 2 : 3;
  const mismatch = form.confirm.length > 0 && form.confirm !== form.password;

  function goTo(next: number) {
    setError(null);
    setStep(next);
  }

  async function createAccount() {
    setPending(true);
    setError(null);
    try {
      const isStudent = role === "student";
      const res = await api<Response>("/auth/initiate-registration", {
        method: "POST",
        auth: false,
        body: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          password: form.password,
          role,
          referralCode: form.referralCode.trim().toUpperCase() || null,
          school: isStudent ? academic.school.trim() : null,
          level: isStudent ? academic.level : null,
          class: isStudent ? academic.class : null,
          course: isStudent ? academic.course : null,
          // Paystack sends them back here when registration payments are switched on.
          callbackRedirectUrl: `${window.location.origin}/login`,
        },
      });
      if (res.step === "payment_required") {
        window.location.assign(res.data.authorization_url);
        return;
      }
      await signIn(res.data);
    } catch (e) {
      setError(errorMessage(e));
      setPending(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (step === 1) return goTo(2);
    if (step === 2) {
      if (!isStrongPassword(form.password)) return setError("Choose a password that meets every rule below it.");
      if (form.password !== form.confirm) return setError("The two passwords don't match.");
      if (role === "student") return goTo(3);
    }
    void createAccount();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <StepBubbles step={step} total={total} />
        {step > 1 && <BackButton onClick={() => goTo(step - 1)} />}
      </div>

      <form onSubmit={submit} className="space-y-6">
        {step === 1 && (
          <>
            <AuthHeading title="How will you use StudyPal?" />
            <fieldset className="space-y-3">
              <legend className="sr-only">Choose one</legend>
              {ROLES.map((r) => (
                <label
                  key={r.id}
                  className={cn(
                    "flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/60",
                    role === r.id ? "border-primary bg-primary/10" : "hover:border-foreground/40",
                  )}
                >
                  <input
                    type="radio"
                    name="role"
                    required
                    className="sr-only"
                    checked={role === r.id}
                    onChange={() => setRole(r.id)}
                  />
                  <Bubble shaded={role === r.id} className="h-8 w-13 text-sm">
                    {r.letter}
                  </Bubble>
                  <span>
                    <span className="block font-semibold">{r.title}</span>
                    <span className="block text-sm text-muted-foreground">{r.text}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <SubmitButton disabled={!role}>Continue</SubmitButton>
          </>
        )}

        {step === 2 && (
          <>
            <AuthHeading title="Your details" />
            <div className="space-y-4">
              <TextField label="Full name" autoComplete="name" required value={form.name} onChange={set("name")} />
              <TextField
                label="Phone number"
                type="tel"
                autoComplete="tel"
                placeholder="0244123456"
                hint="We text a code to this number each time you log in."
                minLength={10}
                required
                value={form.phone}
                onChange={set("phone")}
              />
              <TextField
                label="Email"
                type="email"
                autoComplete="username"
                autoCapitalize="none"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value.toLowerCase() }))}
              />
              <TextField
                label="Password"
                type="password"
                autoComplete="new-password"
                required
                value={form.password}
                onChange={set("password")}
              />
              <PasswordRules password={form.password} />
              <TextField
                label="Repeat password"
                type="password"
                autoComplete="new-password"
                required
                value={form.confirm}
                onChange={set("confirm")}
                error={mismatch ? "This doesn't match the password above." : undefined}
              />
              <TextField
                label="Referral code (optional)"
                autoCapitalize="characters"
                autoComplete="off"
                value={form.referralCode}
                onChange={set("referralCode")}
              />
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <AuthHeading title="Your school">So we show you the right subjects and papers.</AuthHeading>
            <AcademicFields value={academic} onChange={setAcademic} />
          </>
        )}

        {step > 1 && (
          <>
            {error && <Notice>{error}</Notice>}
            <SubmitButton pending={pending} disabled={step === 3 && !academicComplete(academic)}>
              {step < total ? "Continue" : "Create account"}
            </SubmitButton>
          </>
        )}
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className={linkClass}>
          Log in
        </Link>
      </p>
    </div>
  );
}
