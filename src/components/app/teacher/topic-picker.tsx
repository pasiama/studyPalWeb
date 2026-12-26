"use client";

import { useState } from "react";
import { Choices, TextField } from "@/components/app/form";
import { Button } from "@/components/ui/button";
import { useApi } from "@/lib/app/use-api";

/** Topics for a subject, plus any the teacher types in. */
export function TopicPicker({ subject, value, onChange, extra = [] }: { subject: string; value: string[]; onChange: (topics: string[]) => void; extra?: string[] }) {
  const known = useApi<string[]>(subject ? `/quizzes/subjects/topics?subject=${encodeURIComponent(subject)}` : null);
  const [own, setOwn] = useState("");
  const [all, setAll] = useState(false);
  const options = [...new Set([...extra, ...value, ...(known.data ?? [])])];
  const shown = all ? options : options.slice(0, Math.max(12, extra.length, value.length));
  const add = () => {
    const topic = own.trim();
    if (topic && !value.includes(topic)) onChange([...value, topic]);
    setOwn("");
  };
  return (
    <div className="space-y-3">
      {options.length > 0 && (
        <Choices label="Topics" options={shown} value={value} onToggle={(t) => onChange(value.includes(t) ? value.filter((x) => x !== t) : [...value, t])} />
      )}
      {options.length > shown.length && <Button type="button" variant="ghost" className="h-9" onClick={() => setAll(true)}>Show all {options.length} topics</Button>}
      <div className="flex items-end gap-2">
        <TextField
          label={options.length ? "Another topic" : "Topics"}
          className="flex-1"
          value={own}
          onChange={(e) => setOwn(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <Button type="button" variant="outline" className="h-11 rounded-xl px-4" disabled={!own.trim()} onClick={add}>Add</Button>
      </div>
    </div>
  );
}
