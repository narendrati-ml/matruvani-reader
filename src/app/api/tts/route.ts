import { NextRequest, NextResponse } from "next/server";
import { synthesizeWithBulbul } from "@/lib/sarvam";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      text?: string;
      targetLanguage?: string;
      speaker?: string;
      pace?: number;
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

    const result = await synthesizeWithBulbul({
      text: body.text.trim(),
      targetLanguage: body.targetLanguage,
      speaker: body.speaker,
      pace: body.pace,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Audio synthesis failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
