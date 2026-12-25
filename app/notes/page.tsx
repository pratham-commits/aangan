"use client";

import { useEffect, useRef, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import type { NoteRecord } from "@/lib/archive/types";
import { LANGS, type Lang } from "@/lib/sarvam/languages";

export default function NotesPage() {
  const [notes, setNotes] = useState<NoteRecord[]>([]);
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
    refresh().catch(() => undefined);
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
      setError(data.error || "The note was not sent.");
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
    <div className="mx-auto max-w-[880px] px-6 py-8">
      <SiteHeader />
      <p className="label-strip mt-10">Voice notes</p>
      <h1 className="mt-3 font-display text-[40px]">Say it in your language.</h1>
      <p className="mt-4 max-w-[60ch] text-ink-2">
        The listener hears a translation read by Aangan&apos;s labelled voice, and can still play the real recording.
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="label-strip">You speak</span>
          <select className="mt-2 h-12 w-full border-b border-rule-2 bg-transparent" value={fromLang} onChange={(e) => setFromLang(e.target.value as Lang)}>
            {(Object.keys(LANGS) as Lang[]).map((code) => (
              <option key={code} value={code}>{LANGS[code].english}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label-strip">They hear</span>
          <select className="mt-2 h-12 w-full border-b border-rule-2 bg-transparent" value={toLang} onChange={(e) => setToLang(e.target.value as Lang)}>
            {(Object.keys(LANGS) as Lang[]).map((code) => (
              <option key={code} value={code}>{LANGS[code].english}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={() => toggleRecord().catch(() => setError("The microphone could not start."))} className="h-12 bg-sindoor px-5 text-[#fff8f0]">
          {recording ? "Stop and send" : "Record a note"}
        </button>
      </div>
      <div className="mt-6">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Or type a note"
          className="h-12 w-full border-b border-rule-2 bg-transparent"
        />
        <button type="button" disabled={busy || !text.trim()} onClick={() => send()} className="mt-4 h-12 border border-ink px-5 disabled:opacity-40">
          Send typed note
        </button>
      </div>
      {busy ? <p className="mt-4 text-ink-2">Translating the note.</p> : null}
      {error ? <p className="mt-4 text-sindoor-ink">{error}</p> : null}

      <ol className="mt-12 space-y-4 border-l border-rule pl-6">
        {notes.length === 0 ? (
          <li className="text-ink-2">No voice notes yet. The first one has to be a real recording or a typed message.</li>
        ) : null}
        {notes.map((note) => (
          <li key={note.id} className="border border-rule bg-card p-5">
            <p className="label-strip">
              {LANGS[note.fromLang].english} to {LANGS[note.toLang].english}
            </p>
            <p className="mt-3 font-display text-[24px]">{note.translatedText}</p>
            {note.translatedClip ? (
              <div className="mt-3">
                <p className="text-sm text-ink-2">Translation, read by Aangan&apos;s voice.</p>
                <audio className="mt-2 w-full" controls src={`/api/audio?path=${encodeURIComponent(note.translatedClip)}`} />
              </div>
            ) : null}
            <div className="mt-3">
              <p className="text-sm text-ink-2">The real recording.</p>
              <audio className="mt-2 w-full" controls src={`/api/audio?path=${encodeURIComponent(note.originalClip)}`} />
            </div>
            <p className="mt-3 text-sm text-ink-2">{note.originalText}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
