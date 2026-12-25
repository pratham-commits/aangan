"use client";

import { useEffect, useRef } from "react";

type OrbPhase = "idle" | "speaking" | "listening" | "thinking" | "ended";

export function TalkOrb({
  phase,
  stream,
  voice,
  disabled,
  label,
  onTap,
}: {
  phase: OrbPhase;
  stream: MediaStream | null;
  voice: HTMLAudioElement | null;
  disabled?: boolean;
  label: string;
  onTap: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const ctx = node.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const low = (navigator.hardwareConcurrency || 8) <= 4;
    const frameMs = low ? 1000 / 30 : 1000 / 60;
    let raf = 0;
    let last = 0;
    let audioCtx: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    let source: MediaStreamAudioSourceNode | MediaElementAudioSourceNode | null = null;

    try {
      audioCtx = new AudioContext();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      if (phase === "listening" && stream) {
        source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);
      } else if (phase === "speaking" && voice) {
        source = audioCtx.createMediaElementSource(voice);
        source.connect(analyser);
        analyser.connect(audioCtx.destination);
      }
      void audioCtx.resume();
    } catch {
      analyser = null;
    }

    const data = new Uint8Array(analyser?.frequencyBinCount ?? 0);

    const draw = (now: number) => {
      if (now - last < frameMs) {
        raf = requestAnimationFrame(draw);
        return;
      }
      last = now;
      const size = node.width;
      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;
      let level = 0;
      if (analyser && data.length) {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (const value of data) sum += value;
        level = sum / data.length / 255;
      }

      if (phase === "listening") {
        const bars = 48;
        for (let i = 0; i < bars; i += 1) {
          const sample = data.length ? data[Math.floor((i / bars) * data.length)] / 255 : 0;
          const mag = reduce ? 10 + sample * 16 : 8 + sample * 28;
          const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;
          const inner = 98;
          ctx.strokeStyle = sample > 0.08 ? "#084F48" : "#12201B";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
          ctx.lineTo(cx + Math.cos(angle) * (inner + mag), cy + Math.sin(angle) * (inner + mag));
          ctx.stroke();
        }
      } else if (phase === "speaking" && !reduce) {
        for (let ring = 0; ring < 3; ring += 1) {
          const radius = 96 + ring * 10 + level * 18;
          ctx.strokeStyle = `rgba(8, 79, 72, ${0.55 - ring * 0.12})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (phase === "thinking") {
        const spin = reduce ? 0 : now / 700;
        ctx.strokeStyle = "#084F48";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, 104, spin, spin + Math.PI * 1.45);
        ctx.stroke();
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      source?.disconnect();
      analyser?.disconnect();
      void audioCtx?.close();
    };
  }, [phase, stream, voice]);

  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onTap}
      className="relative h-[220px] w-[220px] disabled:opacity-100"
    >
      <canvas ref={canvas} width={220} height={220} className="pointer-events-none absolute inset-0" />
      <span
        className={`absolute left-1/2 top-1/2 flex h-[180px] w-[180px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full ${
          phase === "ended" ? "bg-wash-deep" : "bg-peacock"
        }`}
      >
        {phase === "speaking" ? null : (
          <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
            <rect x="16" y="6" width="12" height="20" rx="6" fill="#F3F6F1" />
            <path d="M12 20a10 10 0 0 0 20 0" fill="none" stroke="#F3F6F1" strokeWidth="2.4" />
            <path d="M22 30v6M16 36h12" fill="none" stroke="#F3F6F1" strokeWidth="2.4" />
          </svg>
        )}
      </span>
    </button>
  );
}
