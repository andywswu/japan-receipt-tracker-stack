import { Receipt } from "./types";

const KEY = "japan-receipts";

export function getLocalReceipts(): Receipt[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function saveLocalReceipt(receipt: Omit<Receipt, "id">): Receipt {
  const saved: Receipt = {
    ...receipt,
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  };
  const all = [saved, ...getLocalReceipts()];
  localStorage.setItem(KEY, JSON.stringify(all));
  return saved;
}

export function updateLocalReceipt(id: string, updates: Partial<Omit<Receipt, "id">>): void {
  const all = getLocalReceipts().map((r) => (r.id === id ? { ...r, ...updates } : r));
  localStorage.setItem(KEY, JSON.stringify(all));
}

export function deleteLocalReceipt(id: string): void {
  const all = getLocalReceipts().filter((r) => r.id !== id);
  localStorage.setItem(KEY, JSON.stringify(all));
}

export function renameLocalUser(oldName: string, newName: string): number {
  const all = getLocalReceipts();
  let count = 0;
  const updated = all.map((r) => {
    if (r.user === oldName) { count++; return { ...r, user: newName }; }
    return r;
  });
  localStorage.setItem(KEY, JSON.stringify(updated));
  return count;
}
