import { NextResponse } from "next/server";
import { isDemoMode } from "@/lib/demo-mode";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    demoMode: isDemoMode(),
    hasGeminiKey: !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "your_gemini_api_key_here",
    hasNotionKey: !!process.env.NOTION_API_KEY && process.env.NOTION_API_KEY !== "secret_your_notion_api_key_here",
    hasNotionDb: !!process.env.NOTION_DATABASE_ID && process.env.NOTION_DATABASE_ID !== "your_notion_database_id_here",
    timestamp: new Date().toISOString(),
  });
}
