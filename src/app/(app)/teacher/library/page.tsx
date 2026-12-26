import { Subjects } from "@/components/app/library/subjects";
import { PageHeader } from "@/components/app/page";

export default function LibraryPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Curriculum notes">Notes, key words and revision questions for each topic, to teach from or plan with.</PageHeader>
      <Subjects area="teacher" />
    </div>
  );
}
