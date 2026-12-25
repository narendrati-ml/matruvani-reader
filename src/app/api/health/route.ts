import { NextResponse } from "next/server";

export async function GET() {
  const key = process.env.SARVAM_API_KEY;
  const configured = Boolean(key && key !== "your_sarvam_api_key_here");
  return NextResponse.json({ configured });
}
