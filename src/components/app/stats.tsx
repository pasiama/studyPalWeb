export function Stats({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border bg-card lg:grid-cols-4">
      {items.map(({ label, value }) => (
        <div key={label} className="-mt-px -ml-px border-t border-l p-5">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="mt-1 font-display text-xl font-semibold text-balance">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export const firstName = (name?: string | null) => name?.trim().split(/\s+/)[0] ?? "";
