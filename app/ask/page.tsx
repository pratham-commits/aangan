"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

type Hit = { storyId: string; title: string; clip: string; native: string; en: string };

export default function AskPage() {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [empty, setEmpty] = useState<string | null>(null);
  const [hits, setHits] = useState<Hit[]>([]);
  const [framing, setFraming] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setEmpty(null);
    setHits([]);
    const res = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q }),
    });
    const data = await res.json();
    setBusy(false);
    if (data.status === "found") {
      setHits(data.results);
      setFraming(data.framing);
    } else {
      setFraming(null);
      setEmpty(data.message || "Nobody has told this story yet.");
    }
  }

  return (
    <div className="mx-auto max-w-[880px] px-6 py-8">
      <SiteHeader />
      <p className="label-strip mt-10">Ask</p>
      <h1 className="mt-3 font-display text-[40px]">Ask the family anything.</h1>
      <form onSubmit={onSubmit} className="mt-8">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ask the family anything…"
          className="h-14 w-full border-b border-rule-2 bg-transparent font-display text-[28px] italic outline-none placeholder:text-ink-3"
        />
        <button type="submit" disabled={busy || !q.trim()} className="mt-6 h-12 bg-sindoor px-5 text-[#fff8f0] disabled:opacity-40">
          {busy ? "Looking" : "Ask"}
        </button>
      </form>
      {empty ? (
        <div className="mt-10">
          <p className="font-display text-[32px] italic">{empty}</p>
          <p className="mt-4 max-w-[60ch] text-ink-2">
            Aangan does not invent an answer. A real recording has to exist first.
          </p>
          <p className="mt-6 flex gap-5">
            <Link href="/interview" className="text-indigo underline-offset-4 hover:underline">
              Start a conversation
            </Link>
            <Link href="/notes" className="text-indigo underline-offset-4 hover:underline">
              Send a voice note
            </Link>
          </p>
        </div>
      ) : null}
      {hits.length ? (
        <div className="mt-10 space-y-6">
          {framing ? <p className="text-[20px] text-ink-2">{framing}</p> : null}
          {hits.map((hit) => (
            <article key={`${hit.storyId}-${hit.clip}`} className="border border-rule bg-card p-5">
              <p className="label-strip">From a real recording</p>
              <h2 className="mt-2 font-display text-[28px]">{hit.title}</h2>
              <audio className="mt-4 w-full" controls src={`/api/audio?path=${encodeURIComponent(hit.clip)}`} />
              <p className="mt-4 text-[22px]">{hit.native}</p>
              <p className="mt-2 text-ink-2">{hit.en}</p>
              <Link href={`/stories/${hit.storyId}`} className="mt-4 inline-block text-indigo underline-offset-4 hover:underline">
                Open story
              </Link>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}
