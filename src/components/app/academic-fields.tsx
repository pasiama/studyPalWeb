"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/app/client";
import type { Level } from "@/lib/app/types";
import { Choices, TextField } from "./form";

export type Academic = { school: string; level: Level | null; class: string | null; course: string | null };
export const emptyAcademic: Academic = { school: "", level: null, class: null, course: null };

export const academicComplete = (a: Academic) =>
  Boolean(a.school.trim() && a.level && a.class && (a.level === "JHS" || a.course));

// Shown straight away, then replaced by whatever the backend currently offers.
const DEFAULT_CLASSES: Record<Level, string[]> = {
  JHS: ["JHS 1", "JHS 2", "JHS 3"],
  SHS: ["SHS 1", "SHS 2", "SHS 3"],
};
const DEFAULT_COURSES = ["General Arts", "General Science", "Business", "Home Economics", "Visual Arts", "Technical"];

export function AcademicFields({ value, onChange }: { value: Academic; onChange: (a: Academic) => void }) {
  const [classes, setClasses] = useState(DEFAULT_CLASSES);
  const [courses, setCourses] = useState(DEFAULT_COURSES);

  useEffect(() => {
    api<{ data: typeof DEFAULT_CLASSES }>("/schools/classes", { auth: false }).then((r) => setClasses(r.data), () => {});
    api<{ data: string[] }>("/schools/courses", { auth: false }).then((r) => setCourses(r.data), () => {});
  }, []);

  return (
    <div className="space-y-5">
      <TextField
        label="School name"
        placeholder="Achimota School"
        required
        value={value.school}
        onChange={(e) => onChange({ ...value, school: e.target.value })}
      />
      <Choices
        label="Level"
        options={["JHS", "SHS"] as const}
        value={value.level}
        onToggle={(level) => onChange({ ...value, level, class: null, course: null })}
      />
      {value.level && (
        <Choices
          label="Class"
          options={classes[value.level]}
          value={value.class}
          onToggle={(c) => onChange({ ...value, class: c })}
        />
      )}
      {value.level === "SHS" && (
        <Choices label="Course" options={courses} value={value.course} onToggle={(course) => onChange({ ...value, course })} />
      )}
    </div>
  );
}
