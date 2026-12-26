"use client";

import { useId, useState } from "react";
import { SelectField, TextArea } from "@/components/app/fields";
import { Choices, Notice, SubmitButton, TextField } from "@/components/app/form";
import { Input } from "@/components/ui/input";
import type { NewQuestion } from "@/lib/app/teacher";
import { useSend } from "@/lib/app/use-send";

const TYPES = [
  { value: "MCQ", label: "Multiple choice" },
  { value: "TRUE_FALSE", label: "True or false" },
  { value: "FILL_GAP", label: "Fill in the gap" },
  { value: "SHORT_ANSWER", label: "Short answer" },
  { value: "ESSAY", label: "Essay" },
];
const LETTERS = ["A", "B", "C", "D"];

/** One question. `save` keeps it; the form then empties for the next one, on the same kind and marks. */
export function QuestionEditor({ save, onSaved }: { save: (q: NewQuestion) => Promise<unknown>; onSaved: () => void }) {
  const id = useId();
  const [type, setType] = useState("MCQ");
  const [prompt, setPrompt] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correct, setCorrect] = useState("");
  const [answer, setAnswer] = useState("");
  const [explanation, setExplanation] = useState("");
  const [marks, setMarks] = useState("1");
  const [topic, setTopic] = useState("");
  const [round, setRound] = useState(0);
  const mcq = type === "MCQ";
  const filled = LETTERS.map((letter, i) => ({ letter, text: options[i].trim() })).filter((o) => o.text);
  const ready = prompt.trim() && (mcq ? filled.length >= 2 && filled.some((o) => o.letter === correct) : type === "TRUE_FALSE" ? correct : type === "ESSAY" || answer.trim());

  const change = (next: string) => {
    setType(next);
    setCorrect("");
  };
  const question = (): NewQuestion => ({
    type,
    prompt: prompt.trim(),
    marks: Number(marks) || 1,
    topic: topic.trim() || undefined,
    explanation: explanation.trim() || undefined,
    correctAnswer: (mcq || type === "TRUE_FALSE" ? correct : answer.trim()) || undefined,
    options: mcq ? filled : undefined,
  });

  return (
    <Form
      key={round}
      ready={!!ready}
      run={() => save(question())}
      onDone={() => {
        setPrompt("");
        setOptions(["", "", "", ""]);
        setCorrect("");
        setAnswer("");
        setExplanation("");
        setRound(round + 1);
        onSaved();
      }}
    >
      <SelectField label="Kind of question" options={TYPES} value={type} onChange={(e) => change(e.target.value)} />
      <TextArea label="Question" required hint={type === "FILL_GAP" ? "Type ____ where the gap is." : "For maths, put LaTeX between \\( and \\)."} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
      {mcq && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Options</legend>
          <p className="text-sm text-muted-foreground">Shade the letter of the correct one. Leave spare options empty.</p>
          {LETTERS.map((letter, i) => (
            <div key={letter} className="flex items-center gap-3">
              <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full has-focus-visible:ring-3 has-focus-visible:ring-ring/60">
                <input type="radio" name={`${id}-correct`} className="sr-only" checked={correct === letter} onChange={() => setCorrect(letter)} aria-label={`${letter} is correct`} />
                <span
                  aria-hidden
                  className={`flex h-7 w-10 items-center justify-center rounded-full border text-sm font-bold ${correct === letter ? "border-primary bg-primary text-primary-foreground" : "border-foreground/40"}`}
                >
                  {letter}
                </span>
              </label>
              <Input aria-label={`Option ${letter}`} className="h-11 bg-background text-base" value={options[i]} onChange={(e) => setOptions(options.map((o, n) => (n === i ? e.target.value : o)))} />
            </div>
          ))}
        </fieldset>
      )}
      {type === "TRUE_FALSE" && <Choices label="Correct answer" options={["True", "False"]} value={correct} onToggle={setCorrect} />}
      {!mcq && type !== "TRUE_FALSE" && (
        <TextArea label={type === "ESSAY" ? "Model answer (optional)" : "Correct answer"} hint={type === "ESSAY" ? "Used as the guide when marking." : undefined} value={answer} onChange={(e) => setAnswer(e.target.value)} />
      )}
      <TextArea label="Explanation (optional)" hint="Students see this with their result." rows={2} value={explanation} onChange={(e) => setExplanation(e.target.value)} />
      <div className="grid grid-cols-2 gap-4">
        <TextField label="Marks" type="number" inputMode="numeric" min={1} max={100} required value={marks} onChange={(e) => setMarks(e.target.value)} />
        <TextField label="Topic (optional)" value={topic} onChange={(e) => setTopic(e.target.value)} />
      </div>
    </Form>
  );
}

function Form({ ready, run, onDone, children }: { ready: boolean; run: () => Promise<unknown>; onDone: () => void; children: React.ReactNode }) {
  const { pending, error, send } = useSend();
  return (
    <form className="space-y-5" onSubmit={send(run, onDone)}>
      {children}
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!ready}>Add question</SubmitButton>
    </form>
  );
}
