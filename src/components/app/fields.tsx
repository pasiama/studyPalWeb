"use client";

import { Paperclip, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-lg border border-input bg-background px-3.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60";

export function TextArea({ label, hint, className, ...props }: React.ComponentProps<"textarea"> & { label: string; hint?: string }) {
  const id = useId();
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <textarea id={id} rows={3} aria-describedby={hint ? `${id}-hint` : undefined} className={cn(control, "field-sizing-content min-h-20 py-2.5")} {...props} />
      {hint && <p id={`${id}-hint`} className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function SelectField({
  label,
  options,
  placeholder,
  className,
  ...props
}: Omit<React.ComponentProps<"select">, "children"> & {
  label: string;
  options: readonly (string | { value: string; label: string })[];
  /** Shown as an empty first choice. */
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <select id={id} className={cn(control, "h-11")} {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const { value, label: text } = typeof o === "string" ? { value: o, label: o } : o;
          return <option key={value} value={value}>{text}</option>;
        })}
      </select>
    </div>
  );
}

export function Check({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-4.5 shrink-0 accent-primary" />
      <span>
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-sm text-muted-foreground">{hint}</span>}
      </span>
    </label>
  );
}

const size = (bytes: number) => (bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1e3))} KB` : `${(bytes / 1e6).toFixed(1)} MB`);

/** Picks files and lists what was picked. Files over `maxMb` or past `max` are refused with a reason. */
export function FileField({
  label,
  hint,
  accept,
  files,
  onChange,
  max = 1,
  maxMb,
}: {
  label: string;
  hint?: string;
  accept?: string;
  files: File[];
  onChange: (files: File[]) => void;
  max?: number;
  maxMb: number;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const add = (picked: File[]) => {
    const fits = picked.filter((f) => f.size <= maxMb * 1024 * 1024);
    const next = max === 1 ? fits.slice(0, 1) : [...files, ...fits].slice(0, max);
    setError(
      fits.length < picked.length ? `Choose a file smaller than ${maxMb} MB.` : max > 1 && files.length + fits.length > max ? `You can add up to ${max} files.` : "",
    );
    if (fits.length) onChange(next);
  };
  return (
    <div className="space-y-2">
      <p id={`${id}-label`} className="text-sm font-medium">{label}</p>
      {files.length > 0 && (
        <ul className="space-y-2">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-lg border bg-card py-1 pr-1 pl-3 text-sm">
              <Paperclip className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <span className="shrink-0 text-muted-foreground tabular-nums">{size(f.size)}</span>
              <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${f.name}`} onClick={() => onChange(files.filter((x) => x !== f))}>
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {files.length < max && (
        <Button type="button" variant="outline" className="h-11 rounded-xl px-4" onClick={() => input.current?.click()}>
          <Paperclip aria-hidden /> {files.length ? "Add another file" : "Choose a file"}
        </Button>
      )}
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={max > 1}
        className="hidden"
        aria-labelledby={`${id}-label`}
        onChange={(e) => {
          add([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      {(error || hint) && <p role={error ? "alert" : undefined} className={cn("text-sm", error ? "text-destructive" : "text-muted-foreground")}>{error || hint}</p>}
    </div>
  );
}
