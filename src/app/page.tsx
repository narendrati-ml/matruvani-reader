"use client";

import React, { useEffect, useState } from "react";
import {
  BookOpen,
  Sparkles,
  Volume2,
  Brain,
  Upload,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Languages,
  FileImage,
} from "lucide-react";
import {
  SUPPORTED_LANGUAGES,
  TWIST_MODES,
  SAMPLE_EXCERPT,
  type TwistMode,
} from "@/lib/constants";

interface RecallQuestion {
  question: string;
  hint: string;
  idealAnswer: string;
}

export default function HomePage() {
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);
  const [sourceText, setSourceText] = useState<string>(SAMPLE_EXCERPT);
  const [targetLang, setTargetLang] = useState<string>("hi-IN");
  const [translatedText, setTranslatedText] = useState<string>("");
  const [detectedLang, setDetectedLang] = useState<string>("");

  const [audioUrl, setAudioUrl] = useState<string>("");
  const [pace, setPace] = useState<number>(1.0);

  const [twistMode, setTwistMode] = useState<TwistMode>("analogy");
  const [twistText, setTwistText] = useState<string>("");
  const [twistAudioUrl, setTwistAudioUrl] = useState<string>("");

  const [questions, setQuestions] = useState<RecallQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [feedbacks, setFeedbacks] = useState<Record<number, string>>({});
  const [showHints, setShowHints] = useState<Record<number, boolean>>({});

  const [loadingTranslate, setLoadingTranslate] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [loadingTwist, setLoadingTwist] = useState(false);
  const [loadingTwistAudio, setLoadingTwistAudio] = useState(false);
  const [loadingRecall, setLoadingRecall] = useState(false);
  const [loadingOcr, setLoadingOcr] = useState(false);
  const [ocrStatus, setOcrStatus] = useState<string>("");
  const [evaluatingIdx, setEvaluatingIdx] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d: { configured?: boolean }) => setApiConfigured(Boolean(d.configured)))
      .catch(() => setApiConfigured(false));
  }, []);

  const selectedLangObj =
    SUPPORTED_LANGUAGES.find((l) => l.code === targetLang) ||
    SUPPORTED_LANGUAGES[0];

  function handleTxtUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSourceText(reader.result);
      }
    };
    reader.readAsText(file);
  }

  async function handleDocumentUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg("");
    setLoadingOcr(true);
    setOcrStatus(`Extracting text from ${file.name} via Sarvam Vision...`);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("language", "en-IN");

      const res = await fetch("/api/ocr", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        text?: string;
        fileName?: string;
        error?: string;
      };
      if (!res.ok || !data.text) {
        throw new Error(data.error || "Document OCR failed.");
      }
      setSourceText(data.text);
      setOcrStatus(`Extracted text from ${data.fileName || file.name}`);
    } catch (err) {
      setOcrStatus("");
      setErrorMsg(err instanceof Error ? err.message : "Document OCR failed.");
    } finally {
      setLoadingOcr(false);
      e.target.value = "";
    }
  }

  async function handleTranslate() {
    setErrorMsg("");
    setLoadingTranslate(true);
    setAudioUrl("");
    setTwistText("");
    setTwistAudioUrl("");
    setQuestions([]);
    setAnswers({});
    setFeedbacks({});

    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: sourceText,
          targetLanguage: targetLang,
        }),
      });
      const data = (await res.json()) as {
        translatedText?: string;
        detectedSourceLanguage?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Translation failed");
      setTranslatedText(data.translatedText || "");
      setDetectedLang(data.detectedSourceLanguage || "");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Translation failed.");
    } finally {
      setLoadingTranslate(false);
    }
  }

  async function handleGenerateAudio(forTwist = false) {
    const textToSpeak = forTwist ? twistText : translatedText || sourceText;
    if (!textToSpeak.trim()) return;

    setErrorMsg("");
    if (forTwist) setLoadingTwistAudio(true);
    else setLoadingAudio(true);

    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToSpeak,
          targetLanguage: targetLang,
          speaker: selectedLangObj.defaultSpeaker,
          pace,
        }),
      });
      const data = (await res.json()) as {
        audioBase64?: string;
        error?: string;
      };
      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || "Audio synthesis failed");
      }
      const src = `data:audio/wav;base64,${data.audioBase64}`;
      if (forTwist) setTwistAudioUrl(src);
      else setAudioUrl(src);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Audio generation failed.");
    } finally {
      if (forTwist) setLoadingTwistAudio(false);
      else setLoadingAudio(false);
    }
  }

  async function handleTwist() {
    if (!sourceText.trim()) return;
    setErrorMsg("");
    setLoadingTwist(true);
    setTwistAudioUrl("");

    try {
      const res = await fetch("/api/twist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: translatedText || sourceText,
          targetLanguage: targetLang,
          mode: twistMode,
        }),
      });
      const data = (await res.json()) as {
        twistText?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Failed to generate twist");
      setTwistText(data.twistText || "");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Smart Twist failed.");
    } finally {
      setLoadingTwist(false);
    }
  }

  async function handleStartRecall() {
    if (!sourceText.trim()) return;
    setErrorMsg("");
    setLoadingRecall(true);
    setAnswers({});
    setFeedbacks({});
    setShowHints({});

    try {
      const res = await fetch("/api/recall", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          text: translatedText || sourceText,
          targetLanguage: targetLang,
        }),
      });
      const data = (await res.json()) as {
        questions?: RecallQuestion[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Recall generation failed");
      setQuestions(data.questions || []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Recall check failed.");
    } finally {
      setLoadingRecall(false);
    }
  }

  async function handleEvaluateAnswer(idx: number) {
    const q = questions[idx];
    const userAnswer = answers[idx];
    if (!q || !userAnswer?.trim()) return;

    setErrorMsg("");
    setEvaluatingIdx(idx);
    try {
      const res = await fetch("/api/recall", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "evaluate",
          targetLanguage: targetLang,
          question: q.question,
          idealAnswer: q.idealAnswer,
          userAnswer,
        }),
      });
      const data = (await res.json()) as { feedback?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Evaluation failed");
      setFeedbacks((prev) => ({ ...prev, [idx]: data.feedback || "" }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Evaluation failed.");
    } finally {
      setEvaluatingIdx(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1E1B18]">
      {/* Header */}
      <header className="border-b border-[#E7DFD3] bg-[#FFFDF9]/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C2592A] text-white shadow-sm">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                MatruVani Reader
              </h1>
              <p className="text-xs text-[#6B6257]">
                Resolution 01 · Read More Books in Your Native Language
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {apiConfigured === true && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-700 ring-1 ring-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Sarvam API Ready
              </span>
            )}
            {apiConfigured === false && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 font-medium text-amber-800 ring-1 ring-amber-200">
                <AlertCircle className="h-3.5 w-3.5" />
                Set SARVAM_API_KEY in .env.local
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        {errorMsg && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Step 1: Book Excerpt & Language */}
        <section className="rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#C2592A]">
                Step 1 · Input Passage
              </span>
              <h2 className="text-base font-semibold">
                Paste a book excerpt or upload a text snippet
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSourceText(SAMPLE_EXCERPT)}
                className="rounded-lg border border-[#E7DFD3] bg-white px-3 py-1.5 text-xs font-medium text-[#4B433B] hover:bg-[#F5EFE6]"
              >
                Load Sample Excerpt
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E7DFD3] bg-white px-3 py-1.5 text-xs font-medium text-[#4B433B] hover:bg-[#F5EFE6]">
                <Upload className="h-3.5 w-3.5" />
                Upload .txt
                <input
                  type="file"
                  accept=".txt,.md"
                  onChange={handleTxtUpload}
                  className="hidden"
                />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C2592A]/40 bg-[#FFF4EE] px-3 py-1.5 text-xs font-medium text-[#C2592A] hover:bg-[#FFE8DC]">
                {loadingOcr ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileImage className="h-3.5 w-3.5" />
                )}
                {loadingOcr ? "OCR running..." : "Upload PDF / Image (OCR)"}
                <input
                  type="file"
                  accept=".pdf,image/png,image/jpeg,image/webp"
                  onChange={handleDocumentUpload}
                  disabled={loadingOcr}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {ocrStatus && (
            <p className="mb-2 text-xs font-medium text-[#C2592A]">
              {ocrStatus}
            </p>
          )}

          <textarea
            rows={5}
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            placeholder="Paste a page or paragraph from any book you are reading..."
            className="w-full rounded-xl border border-[#E7DFD3] bg-[#FAF7F2] p-3.5 text-sm leading-relaxed text-[#1E1B18] focus:border-[#C2592A] focus:outline-none"
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Languages className="h-4 w-4 text-[#C2592A]" />
              <label
                htmlFor="lang-select"
                className="text-sm font-medium text-[#4B433B]"
              >
                Read & listen in:
              </label>
              <select
                id="lang-select"
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="rounded-lg border border-[#E7DFD3] bg-white px-3 py-1.5 text-sm font-medium text-[#1E1B18] focus:border-[#C2592A] focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label} — {lang.nativeName}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleTranslate}
              disabled={loadingTranslate || !sourceText.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#C2592A] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#A94A20] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loadingTranslate ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Languages className="h-4 w-4" />
              )}
              Translate to {selectedLangObj.label}
            </button>
          </div>
        </section>

        {/* Step 2: Native Reading + Bulbul Audio + Smart AI Twist */}
        <section className="grid gap-6 md:grid-cols-2">
          {/* Native Reading & Bulbul TTS */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] p-5 shadow-sm sm:p-6">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#C2592A]">
                  Step 2A · Read & Listen (Bulbul)
                </span>
                {detectedLang && (
                  <span className="rounded-full bg-[#F5EFE6] px-2.5 py-0.5 text-[11px] text-[#6B6257]">
                    From {detectedLang}
                  </span>
                )}
              </div>

              <div className="min-h-[140px] rounded-xl border border-[#EFE8DC] bg-[#FAF7F2] p-4 text-base leading-relaxed text-[#1E1B18]">
                {translatedText ? (
                  translatedText
                ) : (
                  <span className="text-sm text-[#8A7F72]">
                    Click &ldquo;Translate to {selectedLangObj.label}&rdquo; above to
                    read this passage in {selectedLangObj.nativeName}.
                  </span>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs text-[#6B6257]">
                  <span>Speed:</span>
                  {[0.85, 1.0, 1.15].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPace(p)}
                      className={`rounded-md px-2 py-1 font-medium ${
                        pace === p
                          ? "bg-[#1E1B18] text-white"
                          : "bg-[#F5EFE6] text-[#4B433B]"
                      }`}
                    >
                      {p}x
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleGenerateAudio(false)}
                  disabled={loadingAudio || (!translatedText && !sourceText.trim())}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#C2592A] bg-white px-3.5 py-2 text-sm font-medium text-[#C2592A] hover:bg-[#FFF4EE] disabled:opacity-50"
                >
                  {loadingAudio ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                  Listen with Bulbul
                </button>
              </div>

              {audioUrl && (
                <audio controls src={audioUrl} className="w-full" />
              )}
            </div>
          </div>

          {/* Smart AI Twist */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] p-5 shadow-sm sm:p-6">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#C2592A]">
                Step 2B · Smart AI Twist (Sarvam 105B)
              </span>
              <h3 className="mt-0.5 text-base font-semibold">
                Keep attention high with a fresh lens
              </h3>

              <div className="mt-3 grid grid-cols-3 gap-2">
                {TWIST_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTwistMode(m.id)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      twistMode === m.id
                        ? "border-[#C2592A] bg-[#FFF4EE] text-[#1E1B18]"
                        : "border-[#E7DFD3] bg-white text-[#6B6257] hover:bg-[#FAF7F2]"
                    }`}
                  >
                    <div className="text-xs font-semibold">{m.label}</div>
                  </button>
                ))}
              </div>

              <div className="mt-3 min-h-[120px] rounded-xl border border-[#EFE8DC] bg-[#FAF7F2] p-4 text-sm leading-relaxed whitespace-pre-wrap text-[#1E1B18]">
                {twistText ? (
                  twistText
                ) : (
                  <span className="text-[#8A7F72]">
                    {TWIST_MODES.find((m) => m.id === twistMode)?.description}
                  </span>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-end gap-2">
                {twistText && (
                  <button
                    type="button"
                    onClick={() => handleGenerateAudio(true)}
                    disabled={loadingTwistAudio}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7DFD3] bg-white px-3 py-2 text-xs font-medium text-[#4B433B] hover:bg-[#F5EFE6]"
                  >
                    {loadingTwistAudio ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                    Listen to Twist
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleTwist}
                  disabled={loadingTwist || !sourceText.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1E1B18] px-4 py-2 text-sm font-medium text-white hover:bg-[#332E29] disabled:opacity-50"
                >
                  {loadingTwist ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  Apply Smart Twist
                </button>
              </div>

              {twistAudioUrl && (
                <audio controls src={twistAudioUrl} className="w-full" />
              )}
            </div>
          </div>
        </section>

        {/* Step 3: Recall Check */}
        <section className="rounded-2xl border border-[#E7DFD3] bg-[#FFFDF9] p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#C2592A]">
                Step 3 · Lock In Memory
              </span>
              <h2 className="text-base font-semibold">
                Quick Recall Check in {selectedLangObj.label}
              </h2>
            </div>

            <button
              type="button"
              onClick={handleStartRecall}
              disabled={loadingRecall || !sourceText.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#C2592A] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#A94A20] disabled:opacity-50"
            >
              {loadingRecall ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Brain className="h-4 w-4" />
              )}
              {questions.length > 0 ? "Regenerate Recall Check" : "Start Recall Check"}
            </button>
          </div>

          {questions.length > 0 && (
            <div className="mt-5 space-y-4">
              {questions.map((q, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#E7DFD3] bg-[#FAF7F2] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-[#1E1B18]">
                      {idx + 1}. {q.question}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setShowHints((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      className="shrink-0 text-xs font-medium text-[#C2592A] hover:underline"
                    >
                      {showHints[idx] ? "Hide hint" : "Show hint"}
                    </button>
                  </div>

                  {showHints[idx] && (
                    <p className="mt-1.5 text-xs text-[#6B6257]">
                      Hint: {q.hint}
                    </p>
                  )}

                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={answers[idx] || ""}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [idx]: e.target.value }))
                      }
                      placeholder={`Answer in ${selectedLangObj.label} or English...`}
                      className="flex-1 rounded-lg border border-[#E7DFD3] bg-white px-3 py-2 text-sm focus:border-[#C2592A] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleEvaluateAnswer(idx)}
                      disabled={evaluatingIdx === idx || !answers[idx]?.trim()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1E1B18] px-4 py-2 text-xs font-medium text-white hover:bg-[#332E29] disabled:opacity-50"
                    >
                      {evaluatingIdx === idx ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : null}
                      Check Answer
                    </button>
                  </div>

                  {feedbacks[idx] && (
                    <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-900">
                      {feedbacks[idx]}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
