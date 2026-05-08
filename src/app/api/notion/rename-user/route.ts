import { NextRequest, NextResponse } from "next/server";
import { renameUser } from "@/lib/notion";
import { isDemoMode } from "@/lib/demo-mode";
import { notionCache } from "@/lib/cache";

export async function POST(req: NextRequest) {
  try {
    if (isDemoMode()) {
      return NextResponse.json({ updated: 0, demo: true });
    }

    const { oldName, newName } = await req.json();
    if (!oldName || !newName) {
      return NextResponse.json({ error: "Missing oldName or newName" }, { status: 400 });
    }

    const updated = await renameUser(oldName, newName);
    notionCache.invalidate("all_receipts");
    return NextResponse.json({ updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
