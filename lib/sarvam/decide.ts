// Sarvam product: Sarvam Prism (Decisions API) — https://docs.sarvam.ai/api/token-factory/decisions-api.md
import "server-only";
import { sarvamJSON } from "./client";

type Noul = { type: "noul"; instructions: string; criteria?: { true: string; false: string } };
// NOTE(spec-drift): live Decisions API uses `criteria` for choice options and score levels, not `options` / `levels`.
type Choice = { type: "choice"; instructions?: string; criteria: Record<string, string> };
type Score = { type: "score"; instructions?: string; criteria: string[] };

export type Question = Noul | Choice | Score;

export type Answer =
  | { type: "noul"; noul: number }
  | { type: "choice"; choice: string; confidence: number; probabilities: Record<string, number> }
  | {
      type: "score";
      score: number;
      confidence: number;
      legend: Record<string, string>;
      probabilities: Record<string, number>;
    };

export async function decide<Q extends Record<string, Question>>(
  state: string | object,
  questions: Q,
) {
  const r = await sarvamJSON<{ answers: Record<keyof Q, Answer> }>("/v2/systemone", {
    product: "sarvam-prism",
    model: "sarvam-prism",
    timeoutMs: 8_000,
    json: { model: "sarvam-prism", state, questions },
  });
  return r.answers;
}

export const yes = (a: Answer, t = 0.5) => a.type === "noul" && a.noul >= t;
export const top = (a: Answer) =>
  a.type === "choice" ? { id: a.choice, p: a.probabilities[a.choice] } : null;
