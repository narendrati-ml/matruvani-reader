const SARVAM_BASE_URL = "https://api.sarvam.ai";

function getApiKey(): string {
  const key = process.env.SARVAM_API_KEY;
  if (!key || key === "your_sarvam_api_key_here") {
    throw new Error(
      "SARVAM_API_KEY is not configured. Add it to .env.local from https://indus.sarvam.ai/key-management"
    );
  }
  return key;
}

async function sarvamFetch<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${SARVAM_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-subscription-key": getApiKey(),
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Sarvam API (${path}) failed [${res.status}]: ${errText}`);
  }

  return (await res.json()) as T;
}

function splitTextIntoChunks(text: string, maxLen = 1800): string[] {
  if (text.length <= maxLen) return [text];
  const sentences = text.split(/(?<=[.!?।])\s+/);
  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    if ((current + " " + sentence).trim().length > maxLen) {
      if (current) chunks.push(current.trim());
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }
  if (current) chunks.push(current.trim());
  return chunks;
}

export async function translateWithSarvam(params: {
  text: string;
  sourceLanguage?: string;
  targetLanguage: string;
}): Promise<{ translatedText: string; detectedSourceLanguage?: string }> {
  const chunks = splitTextIntoChunks(params.text, 1800);
  const results: string[] = [];
  let detectedSourceLanguage: string | undefined;

  for (const chunk of chunks) {
    const data = await sarvamFetch<{
      translated_text: string;
      source_language_code?: string;
    }>("/translate", {
      input: chunk,
      source_language_code: params.sourceLanguage || "auto",
      target_language_code: params.targetLanguage,
      model: "sarvam-translate:v1",
    });

    results.push(data.translated_text);
    if (!detectedSourceLanguage && data.source_language_code) {
      detectedSourceLanguage = data.source_language_code;
    }
  }

  return {
    translatedText: results.join(" "),
    detectedSourceLanguage,
  };
}

export async function synthesizeWithBulbul(params: {
  text: string;
  targetLanguage: string;
  speaker?: string;
  pace?: number;
}): Promise<{ audioBase64: string }> {
  // Bulbul accepts up to ~2500 characters; keep Day 1 audio crisp and reliable
  const clipped = params.text.slice(0, 2400);

  const data = await sarvamFetch<{ audios: string[] }>("/text-to-speech", {
    text: clipped,
    target_language_code: params.targetLanguage,
    model: "bulbul:v3",
    speaker: params.speaker || "shubh",
    pace: params.pace ?? 1.0,
    speech_sample_rate: 22050,
  });

  if (!data.audios?.[0]) {
    throw new Error("Bulbul TTS returned an empty audio array.");
  }

  return { audioBase64: data.audios[0] };
}

interface ChatCompletionResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

export async function generateWithSarvam105B(params: {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
}): Promise<string> {
  const data = await sarvamFetch<ChatCompletionResponse>("/v1/chat/completions", {
    model: "sarvam-105b",
    messages: [
      { role: "system", content: params.systemPrompt },
      { role: "user", content: params.userPrompt },
    ],
    temperature: params.temperature ?? 0.6,
  });

  return data.choices?.[0]?.message?.content?.trim() || "";
}
