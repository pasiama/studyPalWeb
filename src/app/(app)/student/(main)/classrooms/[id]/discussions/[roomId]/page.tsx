"use client";

import { useParams } from "next/navigation";
import { Discussion, type Room } from "@/components/app/discussion";
import { Async } from "@/components/app/page";
import { useApi } from "@/lib/app/use-api";

export default function DiscussionPage() {
  const { id, roomId } = useParams<{ id: string; roomId: string }>();
  const room = useApi<Room>(`/discussions/rooms/${roomId}`);
  return (
    <Async of={room} notFound="This discussion isn't open to you.">
      {(r) => <Discussion room={r} back={{ href: `/student/classrooms/${id}?tab=discussions`, label: "Discussions" }} />}
    </Async>
  );
}
