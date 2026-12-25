"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const LINKS = [
  ["/interview", "Interview"],
  ["/stories", "Stories"],
  ["/ask", "Ask"],
  ["/notes", "Notes"],
  ["/demo", "Demo family"],
] as const;

export function SiteHeader() {
  const [courtyard, setCourtyard] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((data) => {
        setSignedIn(Boolean(data.signedIn));
        setCourtyard(data.familyId ? `/f/${data.familyId}` : data.signedIn ? "/new" : null);
      })
      .catch(() => undefined);
  }, []);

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
        <Link href={courtyard ?? "/login"} className="text-indigo underline-offset-4 hover:underline">
          {signedIn ? "Courtyard" : "Sign in"}
        </Link>
      </nav>
    </header>
  );
}
