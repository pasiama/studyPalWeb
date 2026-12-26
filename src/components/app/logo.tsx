import { Rocket } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary">
        <Rocket className="size-5 text-primary-foreground" aria-hidden />
      </span>
      <span className="font-display text-lg font-bold tracking-tight">StudyPal</span>
    </span>
  );
}
