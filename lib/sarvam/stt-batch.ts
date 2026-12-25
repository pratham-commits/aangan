// Sarvam product: Saaras v4 (speech-to-text, Batch + diarization) — https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/batch-api.md
import "server-only";
import { SarvamAIClient } from "sarvamai";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { Lang } from "./languages";

function client() {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY missing");
  return new SarvamAIClient({ apiSubscriptionKey: key });
}

export type DiarizedEntry = {
  speaker_id: string;
  transcript: string;
  start_time_seconds: number;
  end_time_seconds: number;
};

export type BatchOutput = {
  transcript: string;
  language_code: string;
  diarized_transcript?: { entries: DiarizedEntry[] };
  words?: { text: string; start: number; end: number }[];
};

export async function startSessionBatch(localAudioPath: string, language: Lang, keyterms: string[]) {
  const job = await client().speechToTextJob.createJob({
    model: "saaras:v4",
    mode: "transcribe",
    languageCode: language,
    withDiarization: true,
    numSpeakers: 2,
    keyterms: keyterms.slice(0, 50),
    timestampGranularity: "word",
  });
  await job.uploadFiles([localAudioPath]);
  await job.start();
  return job.jobId;
}

export async function getBatchStatus(jobId: string) {
  return client().speechToTextJob.getStatus(jobId);
}

export async function downloadBatchOutputs(jobId: string): Promise<BatchOutput[]> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "saaras-"));
  const job = client().speechToTextJob.getJob(jobId);
  await job.downloadOutputs(dir);
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith(".json"));
  return Promise.all(files.map(async (f) => JSON.parse(await fs.readFile(path.join(dir, f), "utf8"))));
}
