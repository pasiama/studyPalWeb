import { cn } from "@/lib/utils";

// Mirrors CREDIT_PACKAGES and CREDIT_COSTS in the backend's creditService.js. Change both together.
export const COSTS = { explanation: 10, essay: 30, quiz: 25 };
export const PACKS = [
  { name: "Starter", credits: 100, price: 5 },
  { name: "Boost", credits: 300, price: 12 },
  { name: "Pro", credits: 600, price: 20 },
  { name: "Mega", credits: 1500, price: 40 },
];

export function Bundles({ pick }: { pick?: string }) {
  return (
    <ul className="grid gap-px overflow-hidden rounded-3xl border bg-border sm:grid-cols-2 lg:grid-cols-4">
      {PACKS.map((p) => (
        <li key={p.name} className={cn("p-7 transition-colors duration-300", p.name === pick ? "bg-[#facc15] text-[#020617]" : "bg-background")}>
          <p className="font-semibold">{p.name}{p.name === pick && <span className="font-normal"> is enough</span>}</p>
          <p className="mt-3 font-display text-5xl font-bold tracking-tighter">GH₵{p.price}</p>
          <p className="mt-4">{p.credits.toLocaleString("en")} credits</p>
          <p className={p.name === pick ? "" : "text-muted-foreground"}>
            {p.credits / COSTS.explanation} explanations or {Math.floor(p.credits / COSTS.essay)} marked essays
          </p>
        </li>
      ))}
    </ul>
  );
}
