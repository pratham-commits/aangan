// Sarvam product: Document AI / Sarvam Vision — https://docs.sarvam.ai/doc-ai/getting-started/quickstart-api.md
import "server-only";
import { SarvamAIClient } from "sarvamai";

function client() {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY missing");
  return new SarvamAIClient({ apiSubscriptionKey: key });
}

export const TERMINAL = new Set(["completed", "partially_completed", "failed", "rejected"]);

function asFiles(files: { name: string; data: Buffer; mime: string }[]) {
  return files.map((f) => new File([new Uint8Array(f.data)], f.name, { type: f.mime }));
}

export async function startParse(
  files: { name: string; data: Buffer; mime: string }[],
  language: string,
) {
  const job = await client().docAi.parse({
    file: asFiles(files),
    language,
    output_format: "md",
  });
  return job.job_id;
}

const LETTER_SCHEMA = {
  type: "object",
  properties: {
    letter_date: {
      type: "string",
      description: "Date written on the letter, as YYYY-MM-DD if possible, else as written",
    },
    sender_name: {
      type: "string",
      description: "Name or relation of the person who wrote the letter, as written",
    },
    recipient_name: {
      type: "string",
      description: "Name or relation of the person the letter is addressed to, as written",
    },
    place_written: { type: "string", description: "City or village where the letter was written" },
    places_mentioned: { type: "array", items: { type: "string" }, description: "Every place named in the letter" },
    people_mentioned: {
      type: "array",
      items: { type: "string" },
      description: "Every person named or referred to by relation (Ba, Bapuji, Motabhai)",
    },
    events_mentioned: {
      type: "array",
      items: { type: "string" },
      description: "Short phrases for events described: weddings, births, travel, illness",
    },
  },
};

export async function startExtract(
  files: { name: string; data: Buffer; mime: string }[],
  language: string,
) {
  const job = await client().docAi.extract({
    file: asFiles(files),
    schema: JSON.stringify(LETTER_SCHEMA),
    language,
    output_format: "json",
  });
  return job.job_id;
}

export const docStatus = (id: string) => client().docAi.getStatus(id);
export const docResults = (id: string) => client().docAi.getResults(id);
export const docDownloadUrl = (id: string) => client().docAi.getDownloadUrl(id);
