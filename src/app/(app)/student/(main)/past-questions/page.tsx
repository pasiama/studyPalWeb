import type { Metadata } from "next";
import { SubjectList } from "@/components/app/student/paper-list";

export const metadata: Metadata = { title: "Past questions" };

export default function Page() {
  return <SubjectList kind="past" />;
}
