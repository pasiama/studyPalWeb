"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthHeading, BackButton, linkClass } from "@/components/app/auth-heading";
import { useAuth } from "@/components/app/auth-provider";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { OtpInput } from "@/components/app/otp-input";
import { clock, useCountdown } from "@/components/app/use-countdown";
import { ApiError, api, errorMessage } from "@/lib/app/client";
import { destinationFor } from "@/lib/app/routes";
import type { AuthResult } from "@/lib/app/types";

type Challenge = { userId: string; maskedTarget: string; via: "sms" | "email" };
const CODE_LIFETIME = 60_000; // the backend expires login codes after a minute

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { status, user, signIn } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [code, setCode] = useState("");
  const [codeDeadline, setCodeDeadline] = useState<number | null>(null);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const codeSeconds = useCountdown(codeDeadline);
  const lockSeconds = useCountdown(lockedUntil);

  // Covers both a fresh login and someone who is already signed in.
  useEffect(() => {
    if (status === "signed-in" && user) router.replace(destinationFor(user, params.get("next")));
  }, [status, user, router, params]);

  async function requestCode() {
    setPending(true);
    setError(null);
    try {
      const res = await api<Challenge>("/auth/login", {
        method: "POST",
        auth: false,
        body: { email: email.trim(), password },
      });
      setChallenge(res);
      setCode("");
      setCodeDeadline(Date.now() + CODE_LIFETIME);
    } catch (e) {
      const until = e instanceof ApiError && e.data.lockedUntil;
      if (until) {
        setLockedUntil(new Date(until).getTime());
        setChallenge(null);
      } else {
        setError(errorMessage(e));
      }
    } finally {
      setPending(false);
    }
  }

  async function verify(otp: string) {
    if (!challenge) return;
    setPending(true);
    setError(null);
    try {
      const { data } = await api<AuthResult>("/auth/verify-login-otp", {
        method: "POST",
        auth: false,
        body: { userId: challenge.userId, otp },
      });
      await signIn(data); // the effect above then moves them on
    } catch (e) {
      setCode("");
      setError(errorMessage(e));
      setPending(false);
    }
  }

  if (challenge) {
    const expired = codeSeconds === 0;
    return (
      <div className="space-y-6">
        <BackButton
          onClick={() => {
            setChallenge(null);
            setError(null);
          }}
        >
          Use a different account
        </BackButton>
        <AuthHeading title="Enter your code">
          We sent a 6-digit code by {challenge.via === "sms" ? "SMS" : "email"} to{" "}
          <span className="font-semibold whitespace-nowrap text-foreground">{challenge.maskedTarget}</span>.
        </AuthHeading>
        <OtpInput value={code} onChange={setCode} onComplete={verify} disabled={pending || expired} invalid={!!error} />
        {error && <Notice>{error}</Notice>}
        <div className="flex min-h-11 items-center justify-between gap-4 text-sm text-muted-foreground">
          <p>
            {expired ? (
              "That code has expired."
            ) : (
              <>
                Code expires in <span className="tabular-nums">{clock(codeSeconds)}</span>
              </>
            )}
          </p>
          {expired && (
            <button type="button" onClick={requestCode} disabled={pending} className={linkClass}>
              Send a new code
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AuthHeading title="Log in">Pick up where you left off.</AuthHeading>
      {params.get("status") === "payment_success" && (
        <Notice tone="success">Payment received. Log in with the password you chose to open your account.</Notice>
      )}
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void requestCode();
        }}
      >
        <TextField
          label="Email"
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Link href="/forgot-password" className={`${linkClass} inline-block text-sm`}>
          Forgot your password?
        </Link>
        {lockSeconds > 0 ? (
          <Notice>
            Too many wrong passwords. You can try again in{" "}
            <span className="font-semibold tabular-nums">{clock(lockSeconds)}</span>.
          </Notice>
        ) : (
          error && <Notice>{error}</Notice>
        )}
        <SubmitButton pending={pending} disabled={lockSeconds > 0}>
          Log in
        </SubmitButton>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        New to StudyPal?{" "}
        <Link href="/register" className={linkClass}>
          Create an account
        </Link>
      </p>
    </div>
  );
}
