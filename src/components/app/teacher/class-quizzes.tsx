"use client";

import { ClipboardList } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Notice } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { ActionLink, Async, Empty, cardClass } from "@/components/app/page";
import { AssignQuiz } from "@/components/app/teacher/assign-quiz";
import { Button } from "@/components/ui/button";
import { plural, shortDate } from "@/lib/app/format";
import { type Classroom, type Quiz, quizStatus } from "@/lib/app/teacher";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";

export function ClassQuizzes({ c, onChanged }: { c: Classroom; onChanged: () => void }) {
  const mine = useApi<Quiz[]>("/quizzes");
  const [dialog, setDialog] = useState<"add" | { quizId: string; title: string; dueDate: string | null } | null>(null);
  const [notice, setNotice] = useState("");
  const [now] = useState(() => Date.now());
  const done = (text: string) => {
    setDialog(null);
    setNotice(text);
    onChanged();
  };
  const free = mine.data?.filter((q) => !c.assignedTests.some((a) => a.test.id === q.id)) ?? [];
  const actions = (
    <div className="flex flex-wrap gap-2">
      {free.length > 0 && <Button className="h-11 rounded-xl px-5 font-semibold" onClick={() => setDialog("add")}>Set a quiz</Button>}
      <ActionLink href={`/teacher/quizzes/new?class=${c.id}`} variant={free.length ? "outline" : "default"}>Create a quiz</ActionLink>
    </div>
  );
  return (
    <Async of={mine}>
      {(all) => (
        <div className="space-y-5">
          {notice && <Notice tone="success">{notice}</Notice>}
          {c.assignedTests.length ? (
            <>
              {actions}
              <ul className="space-y-3">
                {c.assignedTests.map((a) => {
                  const quiz = all.find((q) => q.id === a.test.id);
                  const late = !!a.dueDate && new Date(a.dueDate).getTime() < now;
                  return (
                    <li key={a.id} className={cn(cardClass, "flex flex-wrap items-center justify-between gap-4")}>
                      <div className="min-w-0">
                        <p className="font-medium break-words">{a.test.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {quiz ? `${quizStatus(quiz.status)}. ` : "Official paper. "}
                          {a.dueDate ? `${late ? "Was due" : "Due"} ${shortDate(a.dueDate)}` : "No due date"}
                          {quiz && `. ${plural(quiz.submissionCount, "paper")} handed in`}
                        </p>
                        {quiz?.status === "DRAFT" && <p className="text-sm font-medium">Students can&apos;t see this until you open it.</p>}
                      </div>
                      {quiz && (
                        <div className="flex flex-wrap gap-2">
                          <Button variant="ghost" className="h-11 rounded-xl px-4" onClick={() => setDialog({ quizId: quiz.id, title: quiz.title, dueDate: a.dueDate })}>
                            {a.dueDate ? "Change due date" : "Add due date"}
                          </Button>
                          <Button render={<Link href={`/teacher/quizzes/${quiz.id}`} />} nativeButton={false} variant="outline" className="h-11 rounded-xl px-4">Open quiz</Button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <Empty icon={ClipboardList} title="No quizzes set for this class" action={actions}>Set one you already have, or create a new one.</Empty>
          )}
          <Modal open={dialog === "add"} onClose={() => setDialog(null)} title="Set a quiz" description={`For ${c.name}.`}>
            <AssignQuiz
              classId={c.id}
              choices={free.map((q) => ({ id: q.id, name: q.status === "PUBLISHED" ? q.title : `${q.title} (${quizStatus(q.status).toLowerCase()})` }))}
              onDone={() => done("Quiz set. Students can take it while it's open.")}
            />
          </Modal>
          <Modal open={!!dialog && dialog !== "add"} onClose={() => setDialog(null)} title="Due date" description={dialog && dialog !== "add" ? dialog.title : undefined}>
            {dialog && dialog !== "add" && <AssignQuiz classId={c.id} quizId={dialog.quizId} dueDate={dialog.dueDate} onDone={() => done("Due date saved.")} />}
          </Modal>
        </div>
      )}
    </Async>
  );
}
