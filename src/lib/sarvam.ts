import JSZip from "jszip";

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

function detectScriptLanguage(text: string): string {
  if (/[\u0900-\u097F]/.test(text)) return "hi-IN";
  if (/[\u0980-\u09FF]/.test(text)) return "bn-IN";
  if (/[\u0A00-\u0A7F]/.test(text)) return "pa-IN";
  if (/[\u0A80-\u0AFF]/.test(text)) return "gu-IN";
  if (/[\u0B00-\u0B7F]/.test(text)) return "od-IN";
  if (/[\u0B80-\u0BFF]/.test(text)) return "ta-IN";
  if (/[\u0C00-\u0C7F]/.test(text)) return "te-IN";
  if (/[\u0C80-\u0CFF]/.test(text)) return "kn-IN";
  if (/[\u0D00-\u0D7F]/.test(text)) return "ml-IN";
  return "en-IN";
}

export async function translateWithSarvam(params: {
  text: string;
  sourceLanguage?: string;
  targetLanguage: string;
}): Promise<{ translatedText: string; detectedSourceLanguage?: string }> {
  const resolvedSource =
    !params.sourceLanguage || params.sourceLanguage === "auto"
      ? detectScriptLanguage(params.text)
      : params.sourceLanguage;

  if (resolvedSource === params.targetLanguage) {
    return {
      translatedText: params.text,
      detectedSourceLanguage: resolvedSource,
    };
  }

  const chunks = splitTextIntoChunks(params.text, 1800);
  const results: string[] = [];
  let detectedSourceLanguage: string | undefined = resolvedSource;

  for (const chunk of chunks) {
    const data = await sarvamFetch<{
      translated_text: string;
      source_language_code?: string;
    }>("/translate", {
      input: chunk,
      source_language_code: resolvedSource,
      target_language_code: params.targetLanguage,
      model: "sarvam-translate:v1",
    });

    results.push(data.translated_text);
    if (data.source_language_code) {
      detectedSourceLanguage = data.source_language_code;
    }
  }

  return {
    translatedText: results.join(" "),
    detectedSourceLanguage,
  };
}

function stripVisionCaptions(raw: string): string {
  // Remove Sarvam Vision italic image-analysis blocks regardless of opening phrase
  return raw
    .replace(
      /(?:^|\n)\*+[^\n]*(?:Script\*\*|The image|This image|Detailed (?:Description|Breakdown)|Chain of Thought|Contextual Information|Cultural Context|Word Analysis)[\s\S]*?Conclusion:[\s\S]*?\*\s*(?=\n|$)/gi,
      "\n"
    )
    .replace(
      /(?:^|\n)\*+(?:The|This) image (?:displays|shows|depicts)[\s\S]*?\*\s*(?=\n|$)/gi,
      "\n"
    );
}

function trimToFirstChapter(raw: string): string {
  const match = raw.match(
    /(?:^|\n)((?:भाग|अध्याय|chapter|part)\s*[0-9१-९]+[^\n]*)/i
  );
  if (match && typeof match.index === "number" && match.index < 1500) {
    return raw.slice(match.index).trim();
  }
  return raw;
}

function sanitizeTextForSpeech(raw: string): string {
  return stripVisionCaptions(raw)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+|www\.\S+/gi, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^[-*_]{3,}\s*$/gm, "")
    .replace(/[*_`~]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function synthesizeWithBulbul(params: {
  text: string;
  targetLanguage: string;
  speaker?: string;
  pace?: number;
}): Promise<{ audioBase64: string }> {
  // Bulbul accepts up to ~2500 characters; strip markdown/URLs so only story prose is spoken
  const cleaned = sanitizeTextForSpeech(params.text);
  const clipped = cleaned.slice(0, 2400);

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

function cleanExtractedMarkdown(raw: string): string {
  const cleaned = stripVisionCaptions(raw)
    .replace(/!\[[^\]]*\]\(data:image\/[^)]+\)/gi, "")
    .replace(/<img[^>]+src=["']data:image\/[^"']+["'][^>]*>/gi, "")
    .replace(/^\d*\s*(?:https?:\/\/|www\.)\S+\s*$/gim, "")
    .replace(/^[-*_]{3,}\s*$/gm, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return trimToFirstChapter(cleaned);
}

function extractTextFromResultsPayload(payload: unknown): string {
  const texts: string[] = [];
  function walk(node: unknown) {
    if (!node) return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    if (typeof node === "object") {
      const obj = node as Record<string, unknown>;
      if (
        typeof obj.text === "string" &&
        obj.text.trim() &&
        !obj.text.trim().startsWith("data:image/")
      ) {
        texts.push(obj.text.trim());
      } else if (
        typeof obj.content === "string" &&
        obj.content.trim() &&
        !obj.content.trim().startsWith("data:image/")
      ) {
        texts.push(obj.content.trim());
      }
      for (const [k, v] of Object.entries(obj)) {
        if (k !== "text" && k !== "content") walk(v);
      }
    }
  }
  walk(payload);
  return cleanExtractedMarkdown(texts.join("\n\n"));
}

export async function extractDocumentWithSarvamVision(params: {
  fileBuffer: ArrayBuffer;
  fileName: string;
  mimeType: string;
  language?: string;
}): Promise<{ text: string; jobId: string }> {
  const apiKey = getApiKey();
  const formData = new FormData();
  const blob = new Blob([params.fileBuffer], {
    type: params.mimeType || "application/octet-stream",
  });
  formData.append("file", blob, params.fileName);
  formData.append("language", params.language || "en-IN");
  formData.append("output_format", "md");

  const startRes = await fetch(`${SARVAM_BASE_URL}/doc-ai/v1/job/parse`, {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey,
    },
    body: formData,
  });

  if (!startRes.ok) {
    const errText = await startRes.text();
    throw new Error(
      `Sarvam Document AI (/doc-ai/v1/job/parse) failed [${startRes.status}]: ${errText}`
    );
  }

  const startData = (await startRes.json()) as { job_id?: string };
  const jobId = startData.job_id;
  if (!jobId) {
    throw new Error("Sarvam Document AI did not return a job_id.");
  }

  const maxAttempts = 30;
  let finalStatus = "";
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const statusRes = await fetch(
      `${SARVAM_BASE_URL}/doc-ai/v1/job/${jobId}/status`,
      {
        headers: { "api-subscription-key": apiKey },
      }
    );
    if (!statusRes.ok) continue;
    const statusData = (await statusRes.json()) as {
      status?: string;
      error?: string;
    };
    finalStatus = statusData.status || "";
    if (finalStatus === "completed" || finalStatus === "partially_completed") {
      break;
    }
    if (finalStatus === "failed" || finalStatus === "rejected") {
      throw new Error(
        `Document AI job ${finalStatus}: ${statusData.error || "Unknown error"}`
      );
    }
  }

  if (finalStatus !== "completed" && finalStatus !== "partially_completed") {
    throw new Error("Document AI job timed out. Please try a smaller file.");
  }

  // Try downloading the Markdown from the output ZIP first
  const dlRes = await fetch(
    `${SARVAM_BASE_URL}/doc-ai/v1/job/${jobId}/download-url`,
    {
      headers: { "api-subscription-key": apiKey },
    }
  );

  if (dlRes.ok) {
    const dlData = (await dlRes.json()) as {
      url?: string;
      download_url?: string;
    };
    const signedUrl = dlData.download_url || dlData.url;
    if (signedUrl) {
      const zipRes = await fetch(signedUrl);
      if (zipRes.ok) {
        const zipBuf = await zipRes.arrayBuffer();
        const zip = await JSZip.loadAsync(zipBuf);
        const mdFiles = Object.keys(zip.files)
          .filter((name) => name.endsWith(".md") && !name.startsWith("__MACOSX"))
          .sort();
        if (mdFiles.length > 0) {
          const parts: string[] = [];
          for (const mdFile of mdFiles) {
            const rawMd = await zip.files[mdFile].async("string");
            const cleaned = cleanExtractedMarkdown(rawMd);
            if (cleaned) parts.push(cleaned);
          }
          const combined = parts.join("\n\n").trim();
          if (combined) {
            return { text: combined, jobId };
          }
        }
      }
    }
  }

  // Fallback to structured /results endpoint
  const resultsRes = await fetch(
    `${SARVAM_BASE_URL}/doc-ai/v1/job/${jobId}/results`,
    {
      headers: { "api-subscription-key": apiKey },
    }
  );
  if (resultsRes.ok) {
    const resultsJson = (await resultsRes.json()) as unknown;
    const extracted = extractTextFromResultsPayload(resultsJson);
    if (extracted.trim()) {
      return { text: extracted.trim(), jobId };
    }
  }

  throw new Error("Document AI completed but returned no readable text.");
}
