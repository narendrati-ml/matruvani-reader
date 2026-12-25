import { NextRequest, NextResponse } from "next/server";
import { generateWithSarvam105B } from "@/lib/sarvam";
import { SUPPORTED_LANGUAGES } from "@/lib/constants";

interface RecallQuestion {
  question: string;
  hint: string;
  idealAnswer: string;
}

function extractJsonArray(raw: string): RecallQuestion[] {
  const match = raw.match(/\[[\s\S]*\]/);
  if (!match) {
    throw new Error("Could not parse recall questions from model output.");
  }
  const parsed = JSON.parse(match[0]) as RecallQuestion[];
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error("No recall questions generated.");
  }
  return parsed.slice(0, 3);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action?: "generate" | "evaluate";
      text?: string;
      targetLanguage?: string;
      question?: string;
      idealAnswer?: string;
      userAnswer?: string;
    };

    const langObj = SUPPORTED_LANGUAGES.find(
      (l) => l.code === body.targetLanguage
    );
    const langName = langObj ? `${langObj.label} (${langObj.nativeName})` : "Hindi";

    if (body.action === "evaluate") {
      if (!body.question || !body.userAnswer?.trim()) {
        return NextResponse.json(
          { error: "Question and userAnswer are required." },
          { status: 400 }
        );
      }

      const feedback = await generateWithSarvam105B({
        systemPrompt: `You are a supportive reading tutor. Respond in ${langName} in 2-3 short sentences. Praise what the reader got right and gently fill in anything missed.`,
        userPrompt: `Question: ${body.question}\nReference answer: ${body.idealAnswer || ""}\nReader's answer: ${body.userAnswer.trim()}`,
        temperature: 0.4,
      });

      return NextResponse.json({ feedback });
    }

    if (!body.text?.trim()) {
      return NextResponse.json({ error: "Text is required." }, { status: 400 });
    }

    const raw = await generateWithSarvam105B({
      systemPrompt: `You are MatruVani's memory coach. Generate exactly 3 short recall questions in ${langName} based strictly on the passage. Return ONLY a valid JSON array of objects with keys "question", "hint", and "idealAnswer" (all written in ${langName}).`,
      userPrompt: `Passage:\n"""\n${body.text.trim()}\n"""`,
      temperature: 0.4,
    });

    const questions = extractJsonArray(raw);
    return NextResponse.json({ questions });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Recall check failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
