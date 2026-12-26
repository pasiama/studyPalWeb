import { Bubble } from "./bubble";
import { cn } from "@/lib/utils";

/** Mirrors `passwordSchema` in the backend's authController. */
const RULES = [
  { label: "8 or more characters", test: (p: string) => p.length >= 8 },
  { label: "An uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { label: "A lowercase letter", test: (p: string) => /[a-z]/.test(p) },
  { label: "A number", test: (p: string) => /[0-9]/.test(p) },
  { label: "One of @ # $ % & * !", test: (p: string) => /[@#$%&*!]/.test(p) },
];

export const isStrongPassword = (p: string) => RULES.every((r) => r.test(p));

export function PasswordRules({ password }: { password: string }) {
  return (
    <ul className="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-2" aria-label="Your password needs">
      {RULES.map(({ label, test }) => {
        const met = test(password);
        return (
          <li key={label} className={cn("flex items-center gap-2", met ? "text-foreground" : "text-muted-foreground")}>
            <Bubble shaded={met} className="h-3.5 w-6" />
            {label}
            <span className="sr-only">{met ? "(done)" : "(missing)"}</span>
          </li>
        );
      })}
    </ul>
  );
}
