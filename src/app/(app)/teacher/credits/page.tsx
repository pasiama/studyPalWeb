"use client";

import { Credits } from "@/components/app/credits";

export default function CreditsPage() {
  return (
    <Credits
      path="/teacher/credits"
      intro="Credits pay for lesson notes and quiz drafts from the AI assistant. Creating quizzes with AI doesn't use any."
      unit={{ cost: "lesson_content_note", name: "lesson note" }}
      spending={(c) => `A lesson note costs ${c.lesson_content_note} and a quiz draft costs ${c.lesson_content_quiz}. Asking for the same one again is free.`}
    />
  );
}
