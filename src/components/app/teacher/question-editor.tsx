"use client";

import { useId, useState } from "react";
import { SelectField, TextArea } from "@/components/app/fields";
import { Choices, Notice, SubmitButton, TextField } from "@/components/app/form";
import { Input } from "@/components/ui/input";
import { type NewQuestion, QUESTION_TYPES } from "@/lib/app/teacher";
import { useSend } from "@/lib/app/use-send";

const TYPES = [
  { value: "MCQ", label: "Multiple choice" },
  { value: "TRUE_FALSE", label: "True or false" },
  { value: "FILL_GAP", label: "Fill in the gap" },
  { value: "SHORT_ANSWER", label: "Short answer" },
  { value: "ESSAY", label: "Essay" },
];
const LETTERS = ["A", "B", "C", "D"];
/** Marked from a picture or stored labels, so their kind and answer stay as they are. */
const FIXED = ["DIAGRAM_LABEL", "DIAGRAM_DRAW", "MATH", "MATCHING"];

/**
 * One question. `save` keeps it; the form then empties for the next one, on the same kind and marks.
 * Pass `initial` to change a question that exists.
 */
export function QuestionEditor({ save, onSaved, initial }: { save: (q: NewQuestion) => Promise<unknown>; onSaved: () => void; initial?: NewQuestion }) {
  const id = useId();
  const [type, setType] = useState(initial?.type ?? "MCQ");
  const [prompt, setPrompt] = useState(initial?.prompt ?? "");
  // Papers can have a fifth option, so keep any letter the question already has.
  const [letters] = useState(() => [...new Set([...LETTERS, ...(initial?.options ?? []).map((o) => o.letter)])].sort());
  const [options, setOptions] = useState(() => letters.map((l) => initial?.options?.find((o) => o.letter === l)?.text ?? ""));
  const [correct, setCorrect] = useState(() => {
    const given = initial?.correctAnswer?.trim() ?? "";
    return initial?.type === "TRUE_FALSE" ? (["True", "False"].find((v) => v.toLowerCase() === given.toLowerCase()) ?? "") : given;
  });
  const [answer, setAnswer] = useState(initial?.correctAnswer ?? "");
  const [explanation, setExplanation] = useState(initial?.explanation ?? "");
  const [marks, setMarks] = useState(String(initial?.marks ?? 1));
  const [topic, setTopic] = useState(initial?.topic ?? "");
  const [round, setRound] = useState(0);
  const mcq = type === "MCQ";
  const fixed = FIXED.includes(type);
  const essay = type === "ESSAY" || type === "THEORY";
  // A kind that isn't offered for new questions still shows, so opening the form doesn't change it.
  const kinds = TYPES.some((t) => t.value === type) ? TYPES : [{ value: type, label: QUESTION_TYPES[type] ?? "Other" }, ...TYPES];
  const filled = letters.map((letter, i) => ({ letter, text: options[i].trim() })).filter((o) => o.text);
  const ready = prompt.trim() && (mcq ? filled.length >= 2 && filled.some((o) => o.letter === correct) : type === "TRUE_FALSE" ? correct : essay || fixed || answer.trim());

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
      label={initial ? "Save changes" : "Add question"}
      ready={!!ready}
      run={() => save(question())}
      onDone={() => {
        if (initial) return onSaved();
        setPrompt("");
        setOptions(letters.map(() => ""));
        setCorrect("");
        setAnswer("");
        setExplanation("");
        setRound(round + 1);
        onSaved();
      }}
    >
      {!fixed && <SelectField label="Kind of question" options={kinds} value={type} onChange={(e) => change(e.target.value)} />}
      <TextArea label="Question" required hint={type === "FILL_GAP" ? "Type ____ where the gap is." : "For maths, put LaTeX between \\( and \\)."} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
      {mcq && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Options</legend>
          <p className="text-sm text-muted-foreground">Shade the letter of the correct one. Leave spare options empty.</p>
          {letters.map((letter, i) => (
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
      {!mcq && !fixed && type !== "TRUE_FALSE" && (
        <TextArea label={essay ? "Model answer (optional)" : "Correct answer"} hint={essay ? "Used as the guide when marking." : undefined} value={answer} onChange={(e) => setAnswer(e.target.value)} />
      )}
      <TextArea label="Explanation (optional)" hint="Students see this with their result." rows={2} value={explanation} onChange={(e) => setExplanation(e.target.value)} />
      <div className="grid grid-cols-2 gap-4">
        <TextField label="Marks" type="number" inputMode="numeric" min={1} max={100} required value={marks} onChange={(e) => setMarks(e.target.value)} />
        <TextField label="Topic (optional)" value={topic} onChange={(e) => setTopic(e.target.value)} />
      </div>
    </Form>
  );
}

function Form({ label, ready, run, onDone, children }: { label: string; ready: boolean; run: () => Promise<unknown>; onDone: () => void; children: React.ReactNode }) {
  const { pending, error, send } = useSend();
  return (
    <form className="space-y-5" onSubmit={send(run, onDone)}>
      {children}
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!ready}>{label}</SubmitButton>
    </form>
  );
}
