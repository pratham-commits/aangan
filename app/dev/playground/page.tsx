"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const PRODUCTS = [
  ["bulbul", "Bulbul v4 Flash"],
  ["saaras", "Saaras v4 REST"],
  ["sarvam-105b", "Sarvam 105B"],
  ["prism", "Sarvam Prism"],
  ["mayura", "Mayura"],
  ["translate", "Sarvam Translate"],
  ["transliterate", "Transliterate"],
  ["text-lid", "Language ID"],
  ["embeddings", "Embeddings"],
] as const;

export default function PlaygroundPage() {
  const [ready, setReady] = useState<boolean | null>(null);
  const [keyPresent, setKeyPresent] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [output, setOutput] = useState<string>("");
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dev/playground")
      .then(async (res) => {
        if (!res.ok) {
          setReady(false);
          return;
        }
        const data = (await res.json()) as { sarvamKeyPresent?: boolean };
        setKeyPresent(Boolean(data.sarvamKeyPresent));
        setReady(true);
      })
      .catch(() => setReady(false));
  }, []);

  async function run(product: string) {
    setBusy(product);
    setOutput("");
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    const res = await fetch("/api/dev/playground", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product }),
    });
    const data = (await res.json()) as {
      ms?: number;
      result?: { audioBase64?: string; mime?: string };
      error?: unknown;
      status?: number;
    };
    if (data.result?.audioBase64) {
      const bytes = Uint8Array.from(atob(data.result.audioBase64), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: data.result.mime ?? "audio/mpeg" });
      setAudioUrl(URL.createObjectURL(blob));
      const copy = { ...data, result: { ...data.result, audioBase64: `[${bytes.length} bytes]` } };
      setOutput(JSON.stringify(copy, null, 2));
    } else {
      setOutput(JSON.stringify(data, null, 2));
    }
    setBusy(null);
  }

  if (ready === false) {
    return (
      <div className="mx-auto max-w-[720px] px-6 py-16">
        <h1 className="font-display text-[36px]">Playground is closed.</h1>
        <p className="mt-4 text-ink-2">Set DEV_PLAYGROUND=1 to open it.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[880px] px-6 py-12">
      <p className="label-strip">Dev · Sarvam playground</p>
      <h1 className="mt-3 font-display text-[40px]">One real call per product.</h1>
      <p className="mt-4 max-w-[60ch] text-ink-2">
        Each button spends credits. Speech checks use a short labelled Aangan
        voice clip, not a family recording. Stop if a call returns 402.
      </p>
      <p className="mt-2 text-sm text-ink-2">
        {keyPresent ? "Sarvam key is present on the server." : "Sarvam key is not set on the server."}
      </p>
      <ul className="mt-8 divide-y divide-rule border-y border-rule">
        {PRODUCTS.map(([id, label]) => (
          <li key={id} className="flex items-center justify-between py-3">
            <span>{label}</span>
            <button
              type="button"
              disabled={!keyPresent || busy !== null}
              onClick={() => run(id)}
              className="h-10 border border-ink px-4 text-sm disabled:opacity-40"
            >
              {busy === id ? "Calling" : "Call"}
            </button>
          </li>
        ))}
      </ul>
      {audioUrl ? (
        <audio className="mt-6 w-full" controls src={audioUrl}>
          Playground audio
        </audio>
      ) : null}
      {output ? (
        <pre className="mt-6 overflow-auto border border-rule bg-card p-4 text-sm">{output}</pre>
      ) : null}
      <p className="mt-8">
        <Link href="/" className="text-indigo underline-offset-4 hover:underline">
          Back to Aangan
        </Link>
      </p>
    </div>
  );
}
