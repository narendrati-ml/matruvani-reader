import { NextRequest, NextResponse } from "next/server";
import { translateWithSarvam } from "@/lib/sarvam";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      text?: string;
      sourceLanguage?: string;
      targetLanguage?: string;
    };

    if (!body.text?.trim()) {
      return NextResponse.json({ error: "Text is required." }, { status: 400 });
    }
    if (!body.targetLanguage) {
      return NextResponse.json(
        { error: "targetLanguage is required." },
        { status: 400 }
      );
    }

    const result = await translateWithSarvam({
      text: body.text.trim(),
      sourceLanguage: body.sourceLanguage || "auto",
      targetLanguage: body.targetLanguage,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Translation failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
