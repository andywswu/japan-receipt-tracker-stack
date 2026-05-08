import { NextRequest, NextResponse } from "next/server";
import { getAllReceipts, addReceipt } from "@/lib/notion";
import { isDemoMode } from "@/lib/demo-mode";
import { MOCK_RECEIPTS } from "@/lib/mock-data";
import { notionCache } from "@/lib/cache";

const CACHE_KEY = "all_receipts";

export async function GET() {
  try {
    if (isDemoMode()) {
      return NextResponse.json(MOCK_RECEIPTS);
    }

    const cached = notionCache.get(CACHE_KEY);
    if (cached) return NextResponse.json(cached);

    const receipts = await getAllReceipts();
    notionCache.set(CACHE_KEY, receipts);
    return NextResponse.json(receipts);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (isDemoMode()) {
      return NextResponse.json({ id: `demo-${Date.now()}` });
    }

    const body = await req.json();
    const id = await addReceipt(body);
    notionCache.invalidate(CACHE_KEY);
    return NextResponse.json({ id });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
