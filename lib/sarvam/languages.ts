export type Lang =
  | "en-IN"
  | "hi-IN"
  | "bn-IN"
  | "gu-IN"
  | "kn-IN"
  | "ml-IN"
  | "mr-IN"
  | "od-IN"
  | "pa-IN"
  | "ta-IN"
  | "te-IN";

export const LANGS: Record<
  Lang,
  {
    english: string;
    native: string;
    script: string;
    font: string;
    mayura: boolean;
    bulbul: boolean;
  }
> = {
  "en-IN": { english: "English", native: "English", script: "Latn", font: "var(--font-body)", mayura: true, bulbul: true },
  "hi-IN": { english: "Hindi", native: "हिन्दी", script: "Deva", font: "var(--font-deva)", mayura: true, bulbul: true },
  "mr-IN": { english: "Marathi", native: "मराठी", script: "Deva", font: "var(--font-deva)", mayura: true, bulbul: true },
  "gu-IN": { english: "Gujarati", native: "ગુજરાતી", script: "Gujr", font: "var(--font-gujr)", mayura: true, bulbul: true },
  "bn-IN": { english: "Bengali", native: "বাংলা", script: "Beng", font: "var(--font-beng)", mayura: true, bulbul: true },
  "pa-IN": { english: "Punjabi", native: "ਪੰਜਾਬੀ", script: "Guru", font: "var(--font-guru)", mayura: true, bulbul: true },
  "od-IN": { english: "Odia", native: "ଓଡ଼ିଆ", script: "Orya", font: "var(--font-orya)", mayura: true, bulbul: true },
  "ta-IN": { english: "Tamil", native: "தமிழ்", script: "Taml", font: "var(--font-taml)", mayura: true, bulbul: true },
  "te-IN": { english: "Telugu", native: "తెలుగు", script: "Telu", font: "var(--font-telu)", mayura: true, bulbul: true },
  "kn-IN": { english: "Kannada", native: "ಕನ್ನಡ", script: "Knda", font: "var(--font-knda)", mayura: true, bulbul: true },
  "ml-IN": { english: "Malayalam", native: "മലയാളം", script: "Mlym", font: "var(--font-mlym)", mayura: true, bulbul: true },
};

/** HTML lang attribute uses `or` for Odia. Speech and text APIs use `od-IN`. */
export const htmlLang = (l: Lang) => (l.split("-")[0] === "od" ? "or" : l.split("-")[0]);

export function isLang(value: string): value is Lang {
  return value in LANGS;
}
