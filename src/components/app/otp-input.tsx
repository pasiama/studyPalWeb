"use client";

import { cn } from "@/lib/utils";

const LENGTH = 6;

/** Six boxes drawn over one real input, so paste, autofill and screen readers all work. */
export function OtpInput({
  value,
  onChange,
  onComplete,
  disabled,
  invalid,
}: {
  value: string;
  onChange: (code: string) => void;
  onComplete: (code: string) => void;
  disabled?: boolean;
  invalid?: boolean;
}) {
  return (
    <div className="group relative">
      <input
        autoFocus
        aria-label="6-digit code"
        aria-invalid={invalid || undefined}
        inputMode="numeric"
        autoComplete="one-time-code"
        value={value}
        disabled={disabled}
        onChange={(e) => {
          const code = e.target.value.replace(/\D/g, "").slice(0, LENGTH);
          onChange(code);
          if (code.length === LENGTH && code !== value) onComplete(code);
        }}
        className="absolute inset-0 z-10 size-full cursor-text opacity-0 disabled:cursor-not-allowed"
      />
      <div aria-hidden className="grid grid-cols-6 gap-2">
        {Array.from({ length: LENGTH }, (_, i) => (
          <span
            key={i}
            className={cn(
              "flex h-14 items-center justify-center rounded-xl border bg-background font-display text-2xl font-semibold tabular-nums transition-colors",
              value[i] && "border-foreground/40",
              i === Math.min(value.length, LENGTH - 1) &&
                "group-focus-within:border-primary group-focus-within:ring-3 group-focus-within:ring-ring/50",
              invalid && "border-destructive",
              disabled && "opacity-50",
            )}
          >
            {value[i]}
          </span>
        ))}
      </div>
    </div>
  );
}
