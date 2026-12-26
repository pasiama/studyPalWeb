"use client";

import { Button } from "@/components/ui/button";
import { plural } from "@/lib/app/format";

/** Ticks for choosing people from a list, everyone or only some. */
export function StudentPicker({
  people,
  value,
  onChange,
  label = "Who it's for",
}: {
  people: { id: string; name: string | null; detail?: string }[];
  value: string[];
  onChange: (ids: string[]) => void;
  label?: string;
}) {
  const everyone = value.length === people.length;
  return (
    <fieldset className="space-y-2">
      <legend className="sr-only">{label}</legend>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">
          {label}: <span className="font-normal text-muted-foreground">{everyone ? `all ${plural(people.length, "student")}` : `${value.length} of ${plural(people.length, "student")}`}</span>
        </p>
        <Button type="button" variant="ghost" className="h-9" onClick={() => onChange(everyone ? [] : people.map((p) => p.id))}>
          {everyone ? "Clear all" : "Choose all"}
        </Button>
      </div>
      <div className="grid max-h-56 gap-x-4 overflow-y-auto rounded-xl border bg-background px-3 py-1 sm:grid-cols-2">
        {people.map((p) => (
          <label key={p.id} className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              className="size-4.5 shrink-0 accent-primary"
              checked={value.includes(p.id)}
              onChange={(e) => onChange(e.target.checked ? [...value, p.id] : value.filter((id) => id !== p.id))}
            />
            <span className="min-w-0">
              <span className="block truncate">{p.name ?? "Student"}</span>
              {p.detail && <span className="block truncate text-sm text-muted-foreground">{p.detail}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
