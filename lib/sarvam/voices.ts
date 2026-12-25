import type { Lang } from "./languages";

type Role = "interviewer" | "translated_female" | "translated_male" | "ui";

/**
 * Bulbul v4 Flash persona IDs from the live voices catalog (25 Dec 2026).
 * Prefer conversational / narration / companion over ads, banking, or customer.
 * Odia speaker tags use `or`; language_code stays `od-IN`.
 * Malayalam catalog entries are companion personas.
 * A listen-pass is still needed before the interviewer ships.
 */
export const VOICES: Record<Lang, Record<Role, string>> = {
  "gu-IN": {
    interviewer: "pooja_gu_conversational",
    translated_female: "pooja_gu_conversational",
    translated_male: "bhavik_gu_conversation",
    ui: "pooja_gu_conversational",
  },
  "hi-IN": {
    interviewer: "roopa_hi_conversational",
    translated_female: "kavya_hi_conversational",
    translated_male: "rahul_hi_conversational",
    ui: "roopa_hi_narration",
  },
  "en-IN": {
    interviewer: "roopa_en_conversational",
    translated_female: "sophia_en_conversational",
    translated_male: "dev_en_conversational",
    ui: "simran_en_narration",
  },
  "mr-IN": {
    interviewer: "ishita_mr_conversational",
    translated_female: "neha_mr_narration",
    translated_male: "nilesh_mr_conversation",
    ui: "ritu_mr_narration",
  },
  "bn-IN": {
    interviewer: "roopa_bn_conversational",
    translated_female: "roopa_bn_conversational",
    translated_male: "arnab_bn_conversation",
    ui: "roopa_bn_conversational",
  },
  "pa-IN": {
    interviewer: "harpreet_pa_narration",
    translated_female: "harpreet_pa_narration",
    translated_male: "anand_pa_conversation",
    ui: "harpreet_pa_narration",
  },
  "od-IN": {
    interviewer: "barsha_or_stories",
    translated_female: "rashmita_or_companion",
    translated_male: "debasish_or_narration",
    ui: "soumya_or_stories",
  },
  "ta-IN": {
    interviewer: "meenakshi_ta_narration",
    translated_female: "meenakshi_ta_narration",
    translated_male: "gokul_ta_narration",
    ui: "vijay_ta_narration",
  },
  "te-IN": {
    interviewer: "lavanya_te_narration",
    translated_female: "kavitha_te_narration",
    translated_male: "kavitha_te_conversation",
    ui: "mounika_te_narration",
  },
  "kn-IN": {
    interviewer: "chaitra_kn_narration",
    translated_female: "chaitra_kn_conversation",
    translated_male: "chetan_kn_conversation",
    ui: "hamsa_kn_narration",
  },
  "ml-IN": {
    interviewer: "anagha_ml_companion",
    translated_female: "nimisha_ml_companion",
    translated_male: "midhun_ml_companion",
    ui: "anagha_ml_companion",
  },
};
