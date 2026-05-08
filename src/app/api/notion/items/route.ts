import { NextRequest, NextResponse } from "next/server";
import { addReceipt } from "@/lib/notion";
import { isDemoMode } from "@/lib/demo-mode";
import { notionCache } from "@/lib/cache";
import { Receipt } from "@/lib/types";

interface ItemEntry {
  name: string;
  nameJa: string;
  amountJPY: number;
  taxRate: number;
}

export async function POST(req: NextRequest) {
  try {
    if (isDemoMode()) {
      return NextResponse.json({ ids: [], demo: true });
    }

    const { items, base, exchangeRate } = await req.json() as {
      items: ItemEntry[];
      base: Omit<Receipt, "id" | "amountTWD" | "items" | "itemsJa" | "amountJPY">;
      exchangeRate: number;
    };

    if (!items?.length || !base) {
      return NextResponse.json({ error: "Missing items or base" }, { status: 400 });
    }

    const ids = await Promise.all(
      items.map((item) =>
        addReceipt({
          ...base,
          items: item.name,
          itemsJa: item.nameJa,
          amountJPY: item.amountJPY,
          amountTWD: Math.round(item.amountJPY * exchangeRate),
          notes: `${base.notes} 税率:${item.taxRate}%`.trim(),
        } as Omit<Receipt, "id">)
      )
    );

    notionCache.invalidate("all_receipts");
    return NextResponse.json({ ids });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
