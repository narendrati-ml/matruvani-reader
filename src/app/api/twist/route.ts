import { NextRequest, NextResponse } from "next/server";
import { generateWithSarvam105B } from "@/lib/sarvam";
import { SUPPORTED_LANGUAGES, type TwistMode } from "@/lib/constants";

const TWIST_INSTRUCTIONS: Record<TwistMode, string> = {
  perspective:
    "Rewrite this book passage through a vivid first-person Perspective Lens—as if the reader is stepping right inside the scene or idea—keeping all core facts accurate.",
  analogy:
    "Explain the core insight of this passage using an Analogy Shift grounded in everyday Indian life (e.g., chai stall, cricket, monsoon, train journey, kitchen) so it sticks effortlessly.",
  eli12:
    "Distill this passage into a Crisp 60-Second Breakdown: 1 hook sentence + 3 punchy bullet takeaways that lock in the main mental model.",
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      text?: string;
      targetLanguage?: string;
      mode?: TwistMode;
    };

    if (!body.text?.trim()) {
      return NextResponse.json({ error: "Text is required." }, { status: 400 });
    }

    const langObj = SUPPORTED_LANGUAGES.find(
      (l) => l.code === body.targetLanguage
    );
    const langName = langObj ? `${langObj.label} (${langObj.nativeName})` : "Hindi";
    const mode: TwistMode = body.mode || "analogy";

    const twistText = await generateWithSarvam105B({
      systemPrompt: `You are MatruVani, a warm, engaging native-language reading companion. Always respond naturally in ${langName}. Keep your response concise (under 180 words) and easy to listen to aloud.`,
      userPrompt: `${TWIST_INSTRUCTIONS[mode]}\n\nPassage:\n"""\n${body.text.trim()}\n"""`,
      temperature: 0.7,
    });

    return NextResponse.json({ twistText, mode });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate twist.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
