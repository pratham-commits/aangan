"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

export function NewFamilyForm({ email }: { email: string | null }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/family", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create", name }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Could not create this family.");
      return;
    }
    window.location.href = `/f/${data.familyId}`;
  }

  return (
    <div className="mx-auto max-w-[520px] px-5 py-16">
      <Link href="/" className="font-display text-[22px] italic text-ink">
        Aangan
      </Link>
      <h1 className="mt-8 font-display text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">Name this family.</h1>
      <p className="mt-4 text-ink-2">
        {email ? `Signed in as ${email}.` : "Signed in."} The courtyard stays empty until someone records a real story.
      </p>
      <form onSubmit={onSubmit} className="mt-10">
        <label className="text-[15px] leading-[22px] text-ink-2" htmlFor="family-name">
          Family name
        </label>
        <input
          id="family-name"
          required
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-2 h-12 w-full border-0 border-b border-rule bg-transparent text-ink outline-none"
        />
        <button
          type="submit"
          disabled={busy}
          className="mt-8 inline-flex h-12 items-center bg-ink px-5 text-[15px] text-foam disabled:opacity-40"
        >
          Open the courtyard
        </button>
      </form>
      {error ? <p className="mt-6 text-ink">{error}</p> : null}
      <p className="mt-10">
        <Link href="/" className="inline-flex min-h-12 items-center text-ink">
          Back to Aangan
        </Link>
      </p>
    </div>
  );
}
