"use client";

import { useState } from "react";
import Link from "next/link";

export function JoinForm({ code, alreadyIn }: { code: string; alreadyIn?: string }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function join() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/family", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "join", code }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Could not join this family.");
      return;
    }
    window.location.href = `/f/${data.familyId}`;
  }

  if (alreadyIn) {
    return (
      <p className="mt-8">
        <Link href={`/f/${alreadyIn}`} className="inline-flex min-h-12 items-center text-ink">
          Open your courtyard
        </Link>
      </p>
    );
  }

  return (
    <div className="mt-8">
      <button
        type="button"
        disabled={busy}
        onClick={() => join().catch(() => setError("Could not join this family."))}
        className="inline-flex h-12 items-center bg-ink px-5 text-[15px] text-foam disabled:opacity-40"
      >
        Join this family
      </button>
      {error ? <p className="mt-4 text-ink">{error}</p> : null}
    </div>
  );
}
