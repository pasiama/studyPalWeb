"use client";

import { Users } from "lucide-react";
import { useState } from "react";
import { ActionLink, Async, Empty, PageHeader, SearchField } from "@/components/app/page";
import { ClassCards } from "@/components/app/teacher/class-cards";
import type { ClassSummary } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";

export default function ClassroomsPage() {
  const classes = useApi<ClassSummary[]>("/classrooms/list");
  const [search, setSearch] = useState("");
  const create = <ActionLink href="/teacher/classrooms/new">Create a class</ActionLink>;
  return (
    <div className="space-y-6">
      <PageHeader title="Classrooms" action={!!classes.data?.length && create} />
      <Async of={classes}>
        {(all) => {
          if (!all.length) return <Empty icon={Users} title="No classes yet" action={create}>Create one, then share its code with your students.</Empty>;
          const term = search.trim().toLowerCase();
          const shown = all.filter((c) => `${c.name} ${c.subject}`.toLowerCase().includes(term));
          return (
            <div className="space-y-5">
              {all.length > 6 && <SearchField label="Search classes" value={search} onChange={(e) => setSearch(e.target.value)} />}
              {shown.length ? <ClassCards classes={shown} /> : <Empty icon={Users} title="No classes match" />}
            </div>
          );
        }}
      </Async>
    </div>
  );
}
