"use client";

import { Credits } from "@/components/app/credits";

export default function CreditsPage() {
  return (
    <Credits
      path="/student/credits"
      intro="Credits pay for help from the AI tutor. Tests and lesson notes don't use any."
      unit={{ cost: "question_insight", name: "explanation" }}
      spending={(c) => `An AI explanation costs ${c.question_insight} and going deeper costs ${c.think_carefully}. Opening the same question again is free.`}
    />
  );
}
