import { AppSettings } from "./types";

const STORAGE_KEY = "japan-receipt-settings";

export const DEFAULT_SETTINGS: AppSettings = {
  budget: 300000,
  budgetNote: "",
  exchangeRate: 0.21,
  tripDays: 25,
  tripSchedule: "名古屋 2/23-2/28\n靜岡 3/1-3/5\n松本 3/6-3/10\n高山 3/11-3/15\n金澤 3/16-3/25",
  user1: "Andy",
  user2: "旅伴",
};

export function getSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function detectRegion(date: string, tripSchedule: string): string {
  const lines = tripSchedule.split("\n").filter(Boolean);
  const d = new Date(date);
  if (isNaN(d.getTime())) return "其他";

  for (const line of lines) {
    const match = line.match(/^(.+?)\s+(\d{1,2})\/(\d{1,2})[-~](\d{1,2})\/(\d{1,2})/);
    if (!match) continue;
    const [, region, sm, sd, em, ed] = match;
    const year = d.getFullYear();
    const start = new Date(year, parseInt(sm) - 1, parseInt(sd));
    const end = new Date(year, parseInt(em) - 1, parseInt(ed));
    if (d >= start && d <= end) return region.trim();
  }
  return "其他";
}

export function formatJPY(amount: number): string {
  return `¥${amount.toLocaleString()}`;
}

export function formatTWD(amount: number): string {
  return `NT$${Math.round(amount).toLocaleString()}`;
}

export function toTWD(amountJPY: number, exchangeRate: number): number {
  return amountJPY * exchangeRate;
}
