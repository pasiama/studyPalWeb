import { cn } from "@/lib/utils";

/** Images uploaded by teachers and students. Their hosts vary, so they load as they are. */
export function Picture({ src, alt, className, style }: { src: string; alt: string; className?: string; style?: React.CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" className={cn("max-w-full", className)} style={style} />;
}

export function Avatar({ name, src, className }: { name?: string | null; src?: string | null; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary font-display font-bold",
        className,
      )}
    >
      {src ? <Picture src={src} alt="" className="size-full object-cover" /> : (name?.trim()[0]?.toUpperCase() ?? "?")}
    </span>
  );
}
