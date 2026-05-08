import { Client } from "@notionhq/client";
import { Receipt } from "./types";

const notion = new Client({ auth: process.env.NOTION_API_KEY });
const DB = process.env.NOTION_DATABASE_ID!;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function pageToReceipt(page: any): Receipt {
  const p = page.properties;
  const title = (prop: any) => prop?.title?.[0]?.plain_text ?? "";
  const richText = (prop: any) => prop?.rich_text?.[0]?.plain_text ?? "";
  const num = (prop: any) => prop?.number ?? 0;
  const select = (prop: any) => prop?.select?.name ?? "";
  const date = (prop: any) => prop?.date?.start ?? "";
  const formula = (prop: any) => prop?.formula?.number ?? 0;

  const notes = richText(p["備註"]);
  const taxType = notes.includes("外税")
    ? "外税"
    : notes.includes("免税")
    ? "免税"
    : "内税";

  return {
    id: page.id,
    storeName: richText(p["商店名稱"]),
    storeNameJa: richText(p["商店日文"]),
    items: title(p["項目"]),
    itemsJa: richText(p["商品日文"]),
    amountJPY: num(p["金額 (JPY)"]),
    amountTWD: formula(p["金額 (TWD)"]),
    taxType: taxType as Receipt["taxType"],
    category: select(p["類別"]) as Receipt["category"],
    paymentMethod: select(p["支付方式"]) as Receipt["paymentMethod"],
    date: date(p["日期"]),
    region: select(p["地區"]),
    user: richText(p["用戶"]),
    notes,
  };
}

export async function getAllReceipts(): Promise<Receipt[]> {
  const receipts: Receipt[] = [];
  let cursor: string | undefined;

  do {
    const res = await notion.databases.query({
      database_id: DB,
      start_cursor: cursor,
      page_size: 100,
      sorts: [{ property: "日期", direction: "descending" }],
    });
    receipts.push(...res.results.map(pageToReceipt));
    cursor = res.has_more && res.next_cursor ? res.next_cursor : undefined;
  } while (cursor);

  return receipts;
}

export async function addReceipt(
  receipt: Omit<Receipt, "id" | "amountTWD">
): Promise<string> {
  const page = await notion.pages.create({
    parent: { database_id: DB },
    properties: {
      項目: { title: [{ text: { content: receipt.items } }] },
      商店名稱: { rich_text: [{ text: { content: receipt.storeName } }] },
      商店日文: { rich_text: [{ text: { content: receipt.storeNameJa } }] },
      商品日文: { rich_text: [{ text: { content: receipt.itemsJa } }] },
      日期: { date: { start: receipt.date } },
      "金額 (JPY)": { number: receipt.amountJPY },
      類別: { select: { name: receipt.category } },
      支付方式: { select: { name: receipt.paymentMethod } },
      地區: { select: { name: receipt.region } },
      用戶: { rich_text: [{ text: { content: receipt.user } }] },
      備註: { rich_text: [{ text: { content: receipt.notes } }] },
    },
  });
  return page.id;
}

export async function updateReceipt(
  id: string,
  receipt: Partial<Omit<Receipt, "id" | "amountTWD">>
): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const properties: any = {};
  if (receipt.items !== undefined)
    properties["項目"] = { title: [{ text: { content: receipt.items } }] };
  if (receipt.storeName !== undefined)
    properties["商店名稱"] = { rich_text: [{ text: { content: receipt.storeName } }] };
  if (receipt.storeNameJa !== undefined)
    properties["商店日文"] = { rich_text: [{ text: { content: receipt.storeNameJa } }] };
  if (receipt.itemsJa !== undefined)
    properties["商品日文"] = { rich_text: [{ text: { content: receipt.itemsJa } }] };
  if (receipt.date !== undefined)
    properties["日期"] = { date: { start: receipt.date } };
  if (receipt.amountJPY !== undefined)
    properties["金額 (JPY)"] = { number: receipt.amountJPY };
  if (receipt.category !== undefined)
    properties["類別"] = { select: { name: receipt.category } };
  if (receipt.paymentMethod !== undefined)
    properties["支付方式"] = { select: { name: receipt.paymentMethod } };
  if (receipt.region !== undefined)
    properties["地區"] = { select: { name: receipt.region } };
  if (receipt.user !== undefined)
    properties["用戶"] = { rich_text: [{ text: { content: receipt.user } }] };
  if (receipt.notes !== undefined)
    properties["備註"] = { rich_text: [{ text: { content: receipt.notes } }] };

  await notion.pages.update({ page_id: id, properties });
}

export async function deleteReceipt(id: string): Promise<void> {
  await notion.pages.update({ page_id: id, archived: true });
}

export async function renameUser(
  oldName: string,
  newName: string
): Promise<number> {
  const all = await getAllReceipts();
  const targets = all.filter((r) => r.user === oldName);
  await Promise.all(targets.map((r) => updateReceipt(r.id, { user: newName })));
  return targets.length;
}
