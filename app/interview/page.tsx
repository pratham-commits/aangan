"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { TalkOrb } from "@/components/TalkOrb";
import { ELDER } from "@/lib/interview/elder";
import { htmlLang, type Lang } from "@/lib/sarvam/languages";

type Phase = "idle" | "speaking" | "listening" | "thinking" | "ended";

const LANG: Lang = "gu-IN";

export default function InterviewPage() {
  const copy = ELDER[LANG];
  const langAttr = htmlLang(LANG);
  const [phase, setPhase] = useState<Phase>("idle");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [revealed, setRevealed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [spokenOnce, setSpokenOnce] = useState(false);
  const [offline, setOffline] = useState(false);
  const [voice, setVoice] = useState<HTMLAudioElement | null>(null);
  const lastClip = useRef<{ audioBase64: string; mime: string } | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const stream = useRef<MediaStream | null>(null);
  const [mic, setMic] = useState<MediaStream | null>(null);

  const words = useMemo(() => question.split(/\s+/).filter(Boolean), [question]);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function ensureMic() {
    if (stream.current?.active) return stream.current;
    const media = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
    });
    stream.current = media;
    setMic(media);
    return media;
  }

  async function playSpoken(text: string, audioBase64: string | null, mime: string) {
    const parts = text.split(/\s+/).filter(Boolean);
    setQuestion(text);
    if (!audioBase64) {
      setRevealed(parts.length);
      return true;
    }
    lastClip.current = { audioBase64, mime };
    const el = new Audio(`data:${mime};base64,${audioBase64}`);
    setVoice(el);
    setPhase("speaking");
    setRevealed(0);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = () => {
      if (!el.duration || Number.isNaN(el.duration)) return;
      const count = Math.max(1, Math.ceil((el.currentTime / el.duration) * Math.max(parts.length, 1)));
      setRevealed(reduce ? parts.length : count);
    };
    el.ontimeupdate = tick;
    try {
      await el.play();
    } catch {
      setVoice(null);
      setRevealed(parts.length);
      return false;
    }
    await new Promise<void>((resolve) => {
      el.onended = () => resolve();
      el.onerror = () => resolve();
    });
    setRevealed(parts.length || 1);
    setSpokenOnce(true);
    setVoice(null);
    return true;
  }

  async function readJson(res: Response) {
    return res.json().catch(() => ({ error: copy.stopped }));
  }

  function stopOnCredits(status: number) {
    if (status === 402) {
      setError(copy.stopped);
      setPhase("ended");
      return true;
    }
    setError(copy.stopped);
    return false;
  }

  async function start() {
    setError(null);
    setSpokenOnce(false);
    try {
      await ensureMic();
    } catch {
      setError(copy.mic);
      return;
    }
    setPhase("thinking");
    const res = await fetch("/api/interview/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang: LANG }),
    });
    const data = await readJson(res);
    if (!res.ok) {
      stopOnCredits(res.status);
      if (res.status !== 402) setPhase("idle");
      return;
    }
    setSessionId(data.sessionId);
    const heardIt = await playSpoken(data.text, data.audioBase64, data.mime);
    if (heardIt) await listen();
  }

  async function listen() {
    setPhase("listening");
    const media = await ensureMic();
    const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
      ? "audio/webm;codecs=opus"
      : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/mp4";
    const rec = new MediaRecorder(media, { mimeType: mime });
    chunks.current = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.current.push(e.data);
    };
    recorder.current = rec;
    rec.start(250);
  }

  async function sendAnswer() {
    const rec = recorder.current;
    if (!rec || !sessionId || rec.state !== "recording") return;
    setPhase("thinking");
    const blob = await new Promise<Blob>((resolve) => {
      rec.onstop = () => resolve(new Blob(chunks.current, { type: rec.mimeType || "audio/webm" }));
      rec.stop();
    });
    if (blob.size < 200) {
      setError(copy.short);
      await listen();
      return;
    }
    const form = new FormData();
    form.set("sessionId", sessionId);
    form.set("audio", blob, blob.type.includes("mp4") ? "answer.mp4" : "answer.webm");
    const res = await fetch("/api/interview/turn", { method: "POST", body: form });
    const data = await readJson(res);
    if (!res.ok) {
      if (stopOnCredits(res.status)) return;
      await listen().catch(() => setError(copy.mic));
      return;
    }
    if (data.phase === "ended") {
      setQuestion(data.text);
      setRevealed(String(data.text || "").split(/\s+/).filter(Boolean).length);
      setPhase("ended");
      return;
    }
    const heardIt = await playSpoken(data.text, data.audioBase64, data.mime);
    if (heardIt) await listen();
  }

  async function hearAgain() {
    const clip = lastClip.current;
    if (!clip) return;
    const heardIt = await playSpoken(question, clip.audioBase64, clip.mime);
    if (heardIt && phase !== "ended") await listen();
  }

  async function enough() {
    if (!sessionId) return;
    if (recorder.current?.state === "recording") recorder.current.stop();
    setPhase("thinking");
    const res = await fetch("/api/interview/end", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    });
    const data = await readJson(res);
    if (!res.ok) {
      stopOnCredits(res.status);
      if (res.status !== 402) setPhase("listening");
      return;
    }
    await playSpoken(data.text, data.audioBase64, data.mime);
    setPhase("ended");
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setMic(null);
  }

  function onOrb() {
    if (phase === "idle") {
      start().catch(() => setError(copy.mic));
      return;
    }
    if (phase === "listening") {
      sendAnswer().catch(() => setError(copy.stopped));
    }
  }

  const stateLine =
    phase === "idle"
      ? copy.tap
      : phase === "listening"
        ? copy.listening
        : phase === "speaking"
          ? copy.speaking
          : phase === "thinking"
            ? copy.thinking
            : copy.ended;

  return (
    <div className="relative mx-auto flex min-h-dvh max-w-[720px] flex-col px-5 pb-10 pt-6">
      <div className="flex items-start justify-between">
        <span className="h-14 w-14 rounded-full bg-wash-deep" aria-hidden="true" />
        {sessionId && phase !== "ended" ? (
          <button
            type="button"
            lang={langAttr}
            onClick={() => enough().catch(() => setError(copy.stopped))}
            className="elder-action inline-flex min-h-16 min-w-16 items-center justify-end text-ink"
          >
            {copy.enough}
          </button>
        ) : (
          <span className="min-h-16" />
        )}
      </div>

      <p lang={langAttr} className="elder-question mt-[12vh] min-h-[8rem] text-center text-ink">
        {words.slice(0, revealed || (phase === "speaking" ? 0 : words.length)).map((word, i) => (
          <span key={`${word}-${i}`}>{word} </span>
        ))}
      </p>

      <div className="mt-[6vh] flex flex-col items-center">
        <TalkOrb
          phase={phase}
          stream={phase === "listening" ? mic : null}
          voice={phase === "speaking" ? voice : null}
          disabled={phase === "thinking" || phase === "speaking"}
          label={stateLine}
          onTap={onOrb}
        />
        <p lang={langAttr} className="elder-action mt-4 text-center text-ink">
          {stateLine}
        </p>
        {offline ? (
          <p lang={langAttr} className="mt-3 flex items-center gap-2 text-ink">
            <span className="inline-block h-2 w-2 bg-ink" aria-hidden="true" />
            {copy.offline}
          </p>
        ) : null}
        {spokenOnce && phase !== "thinking" ? (
          <button
            type="button"
            lang={langAttr}
            onClick={() => hearAgain().catch(() => setError(copy.stopped))}
            className="elder-action mt-6 inline-flex min-h-16 items-center bg-raised px-6 text-ink"
          >
            {copy.hear}
          </button>
        ) : null}
        {error ? (
          <p lang={langAttr} className="elder-action mt-4 text-center text-ink">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
