import { NextRequest, NextResponse } from "next/server";
import { analyzeReceipt } from "@/lib/gemini";
import { hasGeminiKey } from "@/lib/demo-mode";
import { GeminiReceiptResult } from "@/lib/types";

const DEMO_RESULT: GeminiReceiptResult = {
  storeName: "全家便利商店",
  storeNameJa: "ファミリーマート",
  items: "飯糰（鮭魚）, 綠茶 500ml",
  itemsJa: "おにぎり（鮭）, 緑茶 500ml",
  amountJPY: 432,
  taxType: "内税",
  category: "餐飲",
  paymentMethod: "現金",
  date: new Date().toISOString().split("T")[0],
  notes: "内税 8%",
};

export async function POST(req: NextRequest) {
  try {
    if (!hasGeminiKey()) {
      await new Promise((r) => setTimeout(r, 1200));
      return NextResponse.json(DEMO_RESULT);
    }

    const { imageBase64, mimeType } = await req.json();
    if (!imageBase64 || !mimeType) {
      return NextResponse.json({ error: "Missing imageBase64 or mimeType" }, { status: 400 });
    }

    const result = await analyzeReceipt(imageBase64, mimeType);
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
