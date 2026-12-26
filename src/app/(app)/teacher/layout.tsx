import { Suspense } from "react";
import { Shell } from "@/components/app/shell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Shell area="teacher">
      <Suspense>{children}</Suspense>
    </Shell>
  );
}
