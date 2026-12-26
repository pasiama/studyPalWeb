"use client";

import { Check } from "lucide-react";
import { PageHeader, cardClass } from "@/components/app/page";
import { cn } from "@/lib/utils";

/** The same plans the phone app lists. Nobody can pay for one yet, and no limits are applied. */
const PLANS = [
  { name: "Free", price: "GHS 0", per: "", features: ["Up to 2 classes and 30 students", "5 quizzes and assessments", "Basic analytics", "Class stream and messages"] },
  { name: "Pro", price: "GHS 30", per: "a month", features: ["As many classes, students and quizzes as you like", "Advanced analytics", "Discussions", "Quizzes drafted by AI", "File uploads", "Priority support"] },
  { name: "School", price: "GHS 199", per: "a month", features: ["Everything in Pro", "Several teacher accounts", "Analytics for the whole school", "Departments and year groups", "Access for parents", "Your school's branding"] },
];

export default function PlansPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Plans">These plans aren&apos;t on sale yet. For now every teacher can use everything in StudyPal, and only AI credits are paid for.</PageHeader>
      <ul className="grid gap-4 lg:grid-cols-3">
        {PLANS.map((p) => (
          <li key={p.name} className={cn(cardClass, "space-y-4")}>
            <div>
              <h2 className="font-display text-xl font-semibold">{p.name}</h2>
              <p><span className="font-display text-3xl font-bold">{p.price}</span> <span className="text-muted-foreground">{p.per}</span></p>
            </div>
            <ul className="space-y-2">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2.5"><Check className="mt-1 size-4 shrink-0 text-brand-ink" aria-hidden /> {f}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
