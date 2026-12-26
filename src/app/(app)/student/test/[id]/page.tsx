import type { Metadata } from "next";
import { Suspense } from "react";
import { Exam } from "@/components/app/student/exam";

export const metadata: Metadata = { title: "Test" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <Exam key={id} testId={id} />
    </Suspense>
  );
}
