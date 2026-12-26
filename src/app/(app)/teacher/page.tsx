"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { Notice } from "@/components/app/form";
import { Stats, firstName } from "@/components/app/stats";
import { api, errorMessage } from "@/lib/app/client";

type Profile = { school?: string | null; levelsTaught?: string | null; subjects: string[]; qualification?: string | null };

export default function TeacherHome() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ data: Profile }>("/teacher/profile").then(
      (r) => setProfile(r.data),
      (e) => setError(errorMessage(e)),
    );
  }, []);

  if (!user) return null;
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-bold tracking-tight">Hello, {firstName(user.name)}</h1>
        <p className="text-muted-foreground">Your teaching profile, as students see it.</p>
      </div>
      {error && <Notice>{error}</Notice>}
      {profile && (
        <Stats
          items={[
            { label: "School", value: profile.school || "Not set" },
            { label: "Subjects", value: profile.subjects.join(", ") || "Not set" },
            { label: "Levels", value: profile.levelsTaught?.split(",").join(" and ") || "Not set" },
            { label: "Qualification", value: profile.qualification || "Not set" },
          ]}
        />
      )}
    </div>
  );
}
