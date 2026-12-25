import Link from "next/link";

export function EmptyState({
  line,
  sentence,
  actionHref,
  actionLabel,
}: {
  line: string;
  sentence: string;
  actionHref: string;
  actionLabel: string;
}) {
  return (
    <div className="mt-10">
      <p className="empty-line">{line}</p>
      <p className="mt-4 max-w-[42ch] text-ink-2">{sentence}</p>
      <p className="mt-6">
        <Link href={actionHref} className="inline-flex min-h-12 items-center text-ink underline decoration-rule underline-offset-4">
          {actionLabel}
        </Link>
      </p>
    </div>
  );
}
