"use client";

import { useState } from "react";
import { SelectField } from "@/components/app/fields";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { api } from "@/lib/app/client";
import { useSend } from "@/lib/app/use-send";

type Choice = { id: string; name: string };

/** Sets a quiz for a class. Whichever side the teacher started from is fixed, and the other is chosen here. */
export function AssignQuiz({
  quizId,
  classId,
  choices,
  dueDate,
  onDone,
}: {
  quizId?: string;
  classId?: string;
  choices?: Choice[];
  dueDate?: string | null;
  onDone: () => void;
}) {
  const [picked, setPicked] = useState(choices?.length === 1 ? choices[0].id : "");
  // End of the chosen day, in the teacher's own time.
  const [due, setDue] = useState(dueDate ? new Date(dueDate).toLocaleDateString("en-CA") : "");
  const [today] = useState(() => new Date().toLocaleDateString("en-CA"));
  const { pending, error, send } = useSend();
  const quiz = quizId ?? picked;
  const classroomId = classId ?? picked;
  return (
    <form
      className="space-y-5"
      onSubmit={send(
        () => api(`/quizzes/${quiz}/assign`, { method: "POST", body: { classroomId, dueDate: due ? new Date(`${due}T23:59:00`).toISOString() : null } }),
        onDone,
      )}
    >
      {choices && (
        <SelectField
          label={quizId ? "Class" : "Quiz"}
          required
          placeholder={quizId ? "Choose a class" : "Choose a quiz"}
          options={choices.map((c) => ({ value: c.id, label: c.name }))}
          value={picked}
          onChange={(e) => setPicked(e.target.value)}
        />
      )}
      <TextField label="Due date (optional)" type="date" min={today} value={due} onChange={(e) => setDue(e.target.value)} />
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!quiz || !classroomId}>{choices ? "Set quiz" : "Save due date"}</SubmitButton>
    </form>
  );
}
