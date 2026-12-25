"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const LINKS = [
  ["/stories", "Stories"],
  ["/ask", "Ask"],
  ["/notes", "Notes"],
] as const;

export function SiteHeader() {
  const [accountHref, setAccountHref] = useState("/login");
  const [accountLabel, setAccountLabel] = useState("Sign in");

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((data) => {
        if (data.familyId) {
          setAccountHref(`/f/${data.familyId}`);
          setAccountLabel("Courtyard");
        } else if (data.signedIn) {
          setAccountHref("/new");
          setAccountLabel("Courtyard");
        }
      })
      .catch(() => undefined);
  }, []);

  return (
    <header className="flex flex-wrap items-baseline justify-between gap-4 border-b border-rule pb-4">
      <Link href="/" className="font-display text-[22px] italic text-ink">
        Aangan
      </Link>
      <nav className="flex flex-wrap gap-x-5 gap-y-2 text-[15px] leading-[22px] text-ink-2">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className="min-h-12 inline-flex items-center text-ink-2">
            {label}
          </Link>
        ))}
        <Link href={accountHref} className="min-h-12 inline-flex items-center text-ink">
          {accountLabel}
        </Link>
      </nav>
    </header>
  );
}
