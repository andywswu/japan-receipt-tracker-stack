export interface Receipt {
  id: string;
  storeName: string;
  storeNameJa: string;
  items: string;
  itemsJa: string;
  amountJPY: number;
  amountTWD: number;
  taxType: "外税" | "内税" | "免税" | "";
  category: "餐飲" | "交通" | "購物" | "門票" | "住宿" | "藥品" | "其他";
  paymentMethod: "現金" | "信用卡" | "Suica" | "PayPay" | "其他";
  date: string;
  region: string;
  user: string;
  notes: string;
}

export interface AppSettings {
  budget: number;
  budgetNote: string;
  exchangeRate: number;
  tripDays: number;
  tripSchedule: string;
  user1: string;
  user2: string;
}

export interface GeminiReceiptResult {
  storeName: string;
  storeNameJa: string;
  items: string;
  itemsJa: string;
  amountJPY: number;
  taxType: string;
  category: string;
  paymentMethod: string;
  date: string;
  notes: string;
}

export const CATEGORIES: Receipt["category"][] = [
  "餐飲", "交通", "購物", "門票", "住宿", "藥品", "其他",
];

export const PAYMENT_METHODS: Receipt["paymentMethod"][] = [
  "現金", "信用卡", "Suica", "PayPay", "其他",
];

export const TAX_TYPES: Receipt["taxType"][] = ["内税", "外税", "免税", ""];
