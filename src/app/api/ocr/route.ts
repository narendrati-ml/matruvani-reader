import { NextRequest, NextResponse } from "next/server";
import { extractDocumentWithSarvamVision } from "@/lib/sarvam";

const ALLOWED_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const language = (formData.get("language") as string) || "en-IN";

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload a PDF or image file." },
        { status: 400 }
      );
    }

    const lowerName = file.name.toLowerCase();
    const isAllowedExt =
      lowerName.endsWith(".pdf") ||
      lowerName.endsWith(".png") ||
      lowerName.endsWith(".jpg") ||
      lowerName.endsWith(".jpeg") ||
      lowerName.endsWith(".webp");

    if (!ALLOWED_TYPES.has(file.type) && !isAllowedExt) {
      return NextResponse.json(
        { error: "Unsupported file type. Upload a PDF, PNG, JPG, or WEBP." },
        { status: 400 }
      );
    }

    const buffer = await file.arrayBuffer();
    const result = await extractDocumentWithSarvamVision({
      fileBuffer: buffer,
      fileName: file.name,
      mimeType: file.type,
      language,
    });

    return NextResponse.json({
      text: result.text,
      jobId: result.jobId,
      fileName: file.name,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Document OCR failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
