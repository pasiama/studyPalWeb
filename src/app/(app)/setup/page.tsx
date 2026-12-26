import type { Metadata } from "next";
import { Setup } from "./setup";

export const metadata: Metadata = { title: "Set up your account" };

export default function Page() {
  return <Setup />;
}
