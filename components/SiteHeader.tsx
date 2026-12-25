import Link from "next/link";

const LINKS = [
  ["/interview", "Interview"],
  ["/stories", "Stories"],
  ["/ask", "Ask"],
  ["/notes", "Notes"],
  ["/demo", "Demo family"],
  ["/login", "Sign in"],
] as const;

export function SiteHeader() {
  return (
    <header className="flex flex-wrap items-baseline justify-between gap-4 border-b border-rule pb-4">
      <Link href="/" className="font-display text-[22px] italic">
        Aangan
      </Link>
      <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-2">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className="text-indigo underline-offset-4 hover:underline">
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
