import { Subjects } from "@/components/app/library/subjects";
import { LessonSubjects } from "@/components/app/notes/subjects";
import { PageHeader, Section } from "@/components/app/page";

export default function LibraryPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Lesson notes">Notes, key words and revision questions for each topic, to teach from or plan with.</PageHeader>
      <LessonSubjects area="teacher" />
      <Section title="Topic notes">
        <Subjects area="teacher" />
      </Section>
    </div>
  );
}
