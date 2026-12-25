"use client";

import { useEffect, useRef, useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import { SiteHeader } from "@/components/SiteHeader";
import type { NoteRecord } from "@/lib/archive/types";
import { LANGS, type Lang } from "@/lib/sarvam/languages";

export default function NotesPage() {
  const [notes, setNotes] = useState<NoteRecord[] | null>(null);
  const [fromLang, setFromLang] = useState<Lang>("en-IN");
  const [toLang, setToLang] = useState<Lang>("gu-IN");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  async function refresh() {
    const res = await fetch("/api/notes");
    const data = await res.json();
    setNotes(data.notes ?? []);
  }

  useEffect(() => {
    refresh().catch(() => setNotes([]));
  }, []);

  async function send(audio?: Blob) {
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.set("fromLang", fromLang);
    form.set("toLang", toLang);
    if (audio) form.set("audio", audio, audio.type.includes("mp4") ? "note.mp4" : "note.webm");
    else form.set("text", text);
    const res = await fetch("/api/notes", { method: "POST", body: form });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.status === 402 || res.status === 402 ? "Aangan cannot speak just now." : data.error || "The note was not sent.");
      return;
    }
    setText("");
    await refresh();
  }

  async function toggleRecord() {
    if (recording) {
      const rec = recorder.current;
      if (!rec) return;
      const blob = await new Promise<Blob>((resolve) => {
        rec.onstop = () => resolve(new Blob(chunks.current, { type: rec.mimeType }));
        rec.stop();
      });
      rec.stream.getTracks().forEach((t) => t.stop());
      setRecording(false);
      await send(blob);
      return;
    }
    const media = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
    const rec = new MediaRecorder(media, { mimeType: mime });
    chunks.current = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.current.push(e.data);
    };
    recorder.current = rec;
    rec.start();
    setRecording(true);
  }

  return (
    <div className="mx-auto max-w-[880px] px-5 py-6 md:px-8">
      <SiteHeader />
      <h1 className="mt-10 font-display text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">Notes</h1>
      <p className="mt-4 max-w-[60ch] text-ink-2">
        The listener can hear the real recording. A translation is read by Aangan.
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="text-[15px] leading-[22px] text-ink-2">You speak</span>
          <select className="mt-2 h-12 w-full border-b border-rule bg-transparent" value={fromLang} onChange={(e) => setFromLang(e.target.value as Lang)}>
            {(Object.keys(LANGS) as Lang[]).map((code) => (
              <option key={code} value={code}>{LANGS[code].english}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-[15px] leading-[22px] text-ink-2">They hear</span>
          <select className="mt-2 h-12 w-full border-b border-rule bg-transparent" value={toLang} onChange={(e) => setToLang(e.target.value as Lang)}>
            {(Object.keys(LANGS) as Lang[]).map((code) => (
              <option key={code} value={code}>{LANGS[code].english}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-6">
        <button
          id="record-note"
          type="button"
          onClick={() => toggleRecord().catch(() => setError("The microphone could not start."))}
          className="inline-flex h-12 items-center bg-ink px-5 text-[15px] text-foam"
        >
          {recording ? "Stop and send" : "Record a note"}
        </button>
      </div>
      <div className="mt-6">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Or type a note"
          className="h-12 w-full border-b border-rule bg-transparent"
        />
        <button type="button" disabled={busy || !text.trim()} onClick={() => send()} className="mt-4 inline-flex h-12 items-center border border-ink px-5 disabled:opacity-40">
          Send typed note
        </button>
      </div>
      {busy ? <p className="mt-4 text-ink-2">Translating the note.</p> : null}
      {error ? <p className="mt-4 text-ink">{error}</p> : null}

      {notes === null ? <div className="mt-10 h-16 animate-pulse bg-wash-deep" /> : null}
      {notes && notes.length === 0 ? (
        <EmptyState
          line="No voice note yet. The first one has to be a real recording."
          sentence="A note appears here only after a real recording."
          actionHref="#record-note"
          actionLabel="Record a note"
        />
      ) : null}
      <ol className="mt-10 border-l border-rule pl-6">
        {notes?.map((note) => (
          <li key={note.id} className="relative pb-8">
            <span className="absolute -left-[29px] top-2 h-2 w-2 rounded-full bg-brass" aria-hidden="true" />
            <p className="meta">
              {LANGS[note.fromLang].english} to {LANGS[note.toLang].english}
            </p>
            <p className="mt-2 text-[22px] leading-[1.7]">{note.translatedText}</p>
            {note.translatedClip ? (
              <div className="mt-3">
                <p className="text-[15px] leading-[22px] text-ink-2">Read by Aangan.</p>
                <audio className="mt-2 w-full" controls src={`/api/audio?path=${encodeURIComponent(note.translatedClip)}`} />
              </div>
            ) : null}
            <div className="mt-3">
              <p className="text-[15px] leading-[22px] text-ink-2">The real recording.</p>
              <audio className="mt-2 w-full" controls src={`/api/audio?path=${encodeURIComponent(note.originalClip)}`} />
            </div>
            <p className="mt-3 text-ink-2">{note.originalText}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
