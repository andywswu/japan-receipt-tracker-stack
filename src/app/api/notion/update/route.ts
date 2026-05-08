import { NextRequest, NextResponse } from "next/server";
import { updateReceipt, deleteReceipt } from "@/lib/notion";
import { isDemoMode } from "@/lib/demo-mode";
import { notionCache } from "@/lib/cache";

export async function POST(req: NextRequest) {
  try {
    if (isDemoMode()) {
      return NextResponse.json({ ok: true, demo: true });
    }

    const { id, action, ...data } = await req.json();
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    if (action === "delete") {
      await deleteReceipt(id);
    } else {
      await updateReceipt(id, data);
    }

    notionCache.invalidate("all_receipts");
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
