"use client";

import { Guard } from "@/components/app/guard";

/** Tests take over the whole screen: no menu to wander off into. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Guard area="student">{() => children}</Guard>;
}
