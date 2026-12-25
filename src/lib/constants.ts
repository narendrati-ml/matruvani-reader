export interface SupportedLanguage {
  code: string;
  label: string;
  nativeName: string;
  defaultSpeaker: string;
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  { code: "hi-IN", label: "Hindi", nativeName: "हिन्दी", defaultSpeaker: "shubh" },
  { code: "bn-IN", label: "Bengali", nativeName: "বাংলা", defaultSpeaker: "shubh" },
  { code: "ta-IN", label: "Tamil", nativeName: "தமிழ்", defaultSpeaker: "shubh" },
  { code: "te-IN", label: "Telugu", nativeName: "తెలుగు", defaultSpeaker: "shubh" },
  { code: "mr-IN", label: "Marathi", nativeName: "मराठी", defaultSpeaker: "shubh" },
  { code: "gu-IN", label: "Gujarati", nativeName: "ગુજરાતી", defaultSpeaker: "shubh" },
  { code: "kn-IN", label: "Kannada", nativeName: "ಕನ್ನಡ", defaultSpeaker: "shubh" },
  { code: "ml-IN", label: "Malayalam", nativeName: "മലയാളം", defaultSpeaker: "shubh" },
  { code: "pa-IN", label: "Punjabi", nativeName: "ਪੰਜਾਬੀ", defaultSpeaker: "shubh" },
  { code: "od-IN", label: "Odia", nativeName: "ଓଡ଼ିଆ", defaultSpeaker: "shubh" },
  { code: "en-IN", label: "English (India)", nativeName: "English", defaultSpeaker: "shubh" },
];

export type TwistMode = "perspective" | "analogy" | "eli12";

export const TWIST_MODES: {
  id: TwistMode;
  label: string;
  description: string;
}[] = [
  {
    id: "perspective",
    label: "Perspective Lens",
    description: "Re-read the passage from a fresh first-person or historical viewpoint.",
  },
  {
    id: "analogy",
    label: "Analogy Shift",
    description: "Map the core concept to an everyday Indian life analogy.",
  },
  {
    id: "eli12",
    label: "Crisp 60s Breakdown",
    description: "Distill the dense prose into a vivid, memorable mental model.",
  },
];

export const SAMPLE_EXCERPT = `In "Atomic Habits", James Clear argues that real change comes from the compound effect of hundreds of small decisions—doing two pushups a day, waking up five minutes earlier, or reading a single page before bed. People often expect progress to be linear, but the most powerful outcomes are delayed. You might work for weeks without seeing a visible shift, until one day you cross the "Plateau of Latent Potential" and the accumulated effort suddenly becomes obvious to everyone.`;
