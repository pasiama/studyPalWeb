import type { Metadata } from "next";
import { SubjectList } from "@/components/app/student/paper-list";

export const metadata: Metadata = { title: "Practice" };

export default function Page() {
  return <SubjectList kind="practice" />;
}
