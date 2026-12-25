"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import { SiteHeader } from "@/components/SiteHeader";

type Hit = { storyId: string; title: string; clip: string; native: string; en: string };

export default function AskPage() {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [hits, setHits] = useState<Hit[]>([]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setEmpty(false);
    setHits([]);
    const res = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q }),
    });
    const data = await res.json();
    setBusy(false);
    if (data.status === "found") setHits(data.results);
    else setEmpty(true);
  }

  return (
    <div className="mx-auto max-w-[880px] px-5 py-6 md:px-8">
      <SiteHeader />
      <h1 className="mt-10 font-display text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">Ask</h1>
      <form onSubmit={onSubmit} className="mt-8">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ask about a recorded story"
          className="h-14 w-full border-b border-rule bg-transparent font-display text-[28px] italic outline-none placeholder:text-ink-3"
        />
        <button
          type="submit"
          disabled={busy || !q.trim()}
          className="mt-6 inline-flex h-12 items-center rounded-full bg-peacock px-5 text-[15px] text-foam disabled:opacity-40"
        >
          {busy ? "Looking" : "Ask"}
        </button>
      </form>
      {empty ? (
        <EmptyState
          line="Nobody in the family has talked about this yet."
          sentence="A story appears here only after a real recording."
          actionHref="/interview"
          actionLabel="Ask them next time you talk"
        />
      ) : null}
      {hits.length ? (
        <ul className="mt-10">
          {hits.map((hit) => (
            <li key={`${hit.storyId}-${hit.clip}`} className="border-t border-rule py-5">
              <h2 className="font-display text-[22px] leading-7">{hit.title}</h2>
              <p className="mt-2 text-ink-2">From a real recording.</p>
              <audio className="mt-4 w-full" controls src={`/api/audio?path=${encodeURIComponent(hit.clip)}`} />
              <p className="mt-4 text-[22px] leading-[1.7]">{hit.native}</p>
              <p className="mt-2 text-ink-2">{hit.en}</p>
              <Link href={`/stories/${hit.storyId}`} className="mt-4 inline-flex min-h-12 items-center text-ink">
                Open the recording
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
