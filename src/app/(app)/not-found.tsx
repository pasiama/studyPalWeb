import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md space-y-3 px-6 py-24 text-center">
      <h1 className="font-display text-2xl font-bold">There&apos;s no page here</h1>
      <p className="text-muted-foreground">The link may be old or mistyped.</p>
      <Link href="/login" className="inline-block font-semibold text-brand-ink underline underline-offset-4">
        Go to your home page
      </Link>
    </div>
  );
}
