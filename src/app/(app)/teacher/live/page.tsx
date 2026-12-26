"use client";

import { Video } from "lucide-react";
import { ActionLink, Empty, PageHeader } from "@/components/app/page";

export default function LivePage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Live classes">Teach your class by video, share your screen and take questions.</PageHeader>
      <Empty icon={Video} title="Live classes aren't open yet" action={<ActionLink href="/teacher/classrooms">Go to your classes</ActionLink>}>
        Until they are, you can hold a live written discussion with a class. Open the class and choose Discussions.
      </Empty>
    </div>
  );
}
