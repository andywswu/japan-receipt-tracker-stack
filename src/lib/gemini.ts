import { GoogleGenerativeAI } from "@google/generative-ai";
import { GeminiReceiptResult } from "./types";

const MODELS = [
  "gemini-2.0-flash-001",
  "gemini-2.0-flash",
  "gemini-1.5-flash",
];

const PROMPT = `You are analyzing a Japanese receipt image. Extract all information and return ONLY a valid JSON object (no markdown, no code fences).

## Japanese Tax Types
- 外税 (sotogei): Price EXCLUDES tax. Total shown = price + 消費税
- 内税 (uchizei): Price INCLUDES tax. Tax is embedded in the total
- 免税 (menzei): Tax-free purchase (tourist refund)

## Tax Rates
- 10%: Standard (clothing, electronics, alcohol, dining-in, non-food)
- 8%: Reduced (food & beverages for takeout/convenience store, newspapers)
- Same receipt may show both 8% and 10% items

## Parsing Rules
1. Look for: 小計 (subtotal), 合計 (total), 消費税 (tax), 内税/外税 labels
2. Discounts: 割引, 値引, 引 = negative amounts — subtract from total
3. Validate: subtotal + tax ≈ total. Note any discrepancy in notes field
4. amountJPY = the final 合計 (tax-inclusive total the customer pays)
5. If multiple items, list all separated by commas
6. If date not visible, use today's date in YYYY-MM-DD format

## Category Rules
- 餐飲: restaurants, cafes, convenience store food/drinks, supermarkets, food halls
- 交通: trains, buses, taxis, Shinkansen, ferries, parking, IC card charge
- 購物: clothing, electronics, souvenirs, cosmetics, department stores, non-food retail
- 門票: museums, theme parks, temples, shrines (entry fee), onsen/sento
- 住宿: hotels, ryokan, guesthouses, airbnb
- 藥品: pharmacies (マツキヨ, ツルハ, ウエルシア, サンドラッグ), drugstores
- 其他: anything else

## Payment Detection
- クレジットカード / VISA / Master → 信用卡
- Suica / PASMO / ICカード → Suica
- PayPay / LINE Pay / QR決済 → PayPay
- No payment noted → 現金

Return this JSON structure exactly:
{
  "storeName": "店名 in Traditional Chinese (translate if needed)",
  "storeNameJa": "店名 in original Japanese",
  "items": "all items in Traditional Chinese, comma-separated",
  "itemsJa": "all items in original Japanese, comma-separated",
  "amountJPY": 1234,
  "taxType": "内税 or 外税 or 免税",
  "category": "餐飲 or 交通 or 購物 or 門票 or 住宿 or 藥品 or 其他",
  "paymentMethod": "現金 or 信用卡 or Suica or PayPay or 其他",
  "date": "YYYY-MM-DD",
  "notes": "tax details, discounts, any anomalies noted"
}`;

export async function analyzeReceipt(
  imageBase64: string,
  mimeType: string
): Promise<GeminiReceiptResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    throw new Error("GEMINI_API_KEY not configured");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  let lastError: Error | null = null;

  for (const modelName of MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent([
        PROMPT,
        { inlineData: { data: imageBase64, mimeType } },
      ]);
      const text = result.response.text().trim();
      const cleaned = text.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
      return JSON.parse(cleaned) as GeminiReceiptResult;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      continue;
    }
  }

  throw lastError ?? new Error("All Gemini models failed");
}
