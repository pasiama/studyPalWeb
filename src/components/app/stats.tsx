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

const TITLE = /^(mr|mrs|ms|miss|madam|dr|prof|rev|sir)\.?$/i;

/** What to call someone. Keeps the whole name when it starts with a title, so "Mrs Owusu" isn't greeted as "Mrs". */
export function firstName(name?: string | null) {
  const first = name?.trim().split(/\s+/)[0] ?? "";
  return TITLE.test(first) ? name!.trim() : first;
}
