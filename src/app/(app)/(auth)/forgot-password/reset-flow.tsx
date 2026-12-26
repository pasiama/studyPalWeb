"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthHeading, BackButton, linkClass } from "@/components/app/auth-heading";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { OtpInput } from "@/components/app/otp-input";
import { PasswordRules, isStrongPassword } from "@/components/app/password-rules";
import { clock, useCountdown } from "@/components/app/use-countdown";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/app/client";

const RESEND_WAIT = 60_000;
const NO_MATCH = "That code didn't work. Check the code, or that the phone number or email is the one on your account.";

/** All steps live on one page so the reset token never appears in a URL. */
export function ResetFlow() {
  const [step, setStep] = useState<"find" | "code" | "password" | "done">("find");
  const [identifier, setIdentifier] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wait = useCountdown(resendAt);

  // The backend stores codes against the exact phone or lowercase email.
  const trimmed = identifier.trim();
  const target = trimmed.includes("@") ? trimmed.toLowerCase() : trimmed;

  async function run(action: () => Promise<void>) {
    setPending(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setPending(false);
    }
  }

  const sendCode = () =>
    run(async () => {
      const res = await api<{ userId?: string; maskedTarget?: string }>("/auth/forgot-password", {
        method: "POST",
        auth: false,
        body: { identifier: target },
      });
      setUserId(res.userId ?? null);
      setSentTo(res.maskedTarget ?? target);
      setResendAt(Date.now() + RESEND_WAIT);
      setCode("");
      setStep("code");
    });

  const resend = () =>
    run(async () => {
      setCode("");
      if (userId) {
        await api("/auth/send-verification-code", {
          method: "POST",
          auth: false,
          body: { userId, type: "PASSWORD_RESET", target },
        });
      }
      setResendAt(Date.now() + RESEND_WAIT);
    });

  const verify = (submitted: string) =>
    run(async () => {
      if (!userId) {
        setCode("");
        setError(NO_MATCH);
        return;
      }
      try {
        const res = await api<{ resetToken: string }>("/auth/verify-reset-code", {
          method: "POST",
          auth: false,
          body: { userId, target, code: submitted },
        });
        setResetToken(res.resetToken);
        setStep("password");
      } catch (e) {
        setCode("");
        throw e;
      }
    });

  const save = () =>
    run(async () => {
      await api("/auth/reset-password", {
        method: "POST",
        auth: false,
        body: { userId, resetToken, newPassword: password },
      });
      setStep("done");
    });

  if (step === "done") {
    return (
      <div className="space-y-6">
        <AuthHeading title="Password changed">
          You&apos;ve been logged out on every device. Log in with your new password.
        </AuthHeading>
        <Button render={<Link href="/login" />} nativeButton={false} className="h-11 w-full rounded-xl text-base font-semibold">
          Log in
        </Button>
      </div>
    );
  }

  if (step === "password") {
    return (
      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!isStrongPassword(password)) return setError("Choose a password that meets every rule below it.");
          if (password !== confirm) return setError("The two passwords don't match.");
          void save();
        }}
      >
        <AuthHeading title="Choose a new password" />
        <div className="space-y-4">
          <TextField
            label="New password"
            type="password"
            autoComplete="new-password"
            autoFocus
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <PasswordRules password={password} />
          <TextField
            label="Repeat new password"
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            error={confirm && confirm !== password ? "This doesn't match the password above." : undefined}
          />
        </div>
        {error && <Notice>{error}</Notice>}
        <SubmitButton pending={pending}>Change password</SubmitButton>
      </form>
    );
  }

  if (step === "code") {
    return (
      <div className="space-y-6">
        <BackButton
          onClick={() => {
            setStep("find");
            setError(null);
          }}
        />
        <AuthHeading title="Enter your code">
          If there&apos;s an account for{" "}
          <span className="font-semibold whitespace-nowrap text-foreground">{sentTo}</span>, we&apos;ve sent it a 6-digit
          code. {target.includes("@") ? "Check your email." : "Check your texts and your email."} It lasts 5 minutes.
        </AuthHeading>
        <OtpInput value={code} onChange={setCode} onComplete={verify} disabled={pending} invalid={!!error} />
        {error && <Notice>{error}</Notice>}
        <p className="text-sm text-muted-foreground">
          {wait > 0 ? (
            <>
              You can ask for a new code in <span className="tabular-nums">{clock(wait)}</span>
            </>
          ) : (
            <button type="button" onClick={resend} disabled={pending} className={linkClass}>
              Send a new code
            </button>
          )}
        </p>
      </div>
    );
  }

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        void sendCode();
      }}
    >
      <AuthHeading title="Reset your password">Enter the phone number or email on your account.</AuthHeading>
      <TextField
        label="Phone number or email"
        autoComplete="username"
        autoCapitalize="none"
        required
        value={identifier}
        onChange={(e) => setIdentifier(e.target.value)}
      />
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending}>Send code</SubmitButton>
      <p className="text-center text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link href="/login" className={linkClass}>
          Log in
        </Link>
      </p>
    </form>
  );
}
