"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AppSettings } from "@/lib/types";
import { getSettings, saveSettings, DEFAULT_SETTINGS, formatJPY } from "@/lib/settings";
import { renameLocalUser, getLocalReceipts } from "@/lib/local-store";

export default function SettingsPage() {
  const [form, setForm] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);
  const [receiptCount, setReceiptCount] = useState(0);

  useEffect(() => {
    setForm(getSettings());
    setReceiptCount(getLocalReceipts().length);
  }, []);

  function update(key: keyof AppSettings, value: string | number) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleSave() {
    saveSettings(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function handleRenameUser(oldName: string, newName: string) {
    if (!oldName || !newName || oldName === newName) return;
    const count = renameLocalUser(oldName, newName);
    alert(`已將「${oldName}」更新為「${newName}」，共更新 ${count} 筆記錄`);
    setReceiptCount(getLocalReceipts().length);
  }

  const dailyBudget = form.budget > 0 && form.tripDays > 0
    ? Math.floor(form.budget / form.tripDays)
    : 0;

  return (
    <>
      <div className="header">
        <Link href="/" style={{ color: "var(--muted)", fontSize: 20 }}>←</Link>
        <div style={{ fontWeight: 700 }}>設定</div>
        <button
          className="btn btn-primary"
          onClick={handleSave}
          style={{ width: "auto", padding: "6px 16px", fontSize: 14 }}
        >
          {saved ? "✅ 已儲存" : "儲存"}
        </button>
      </div>

      <div className="page" style={{ paddingTop: 20 }}>
        {/* Budget */}
        <div className="section-title">💴 預算設定</div>
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="field">
            <label>總預算（日幣）</label>
            <input
              type="number"
              value={form.budget}
              onChange={(e) => update("budget", Number(e.target.value))}
            />
            {dailyBudget > 0 && (
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                每日預算：{formatJPY(dailyBudget)}
              </div>
            )}
          </div>
          <div className="field">
            <label>預算備註</label>
            <textarea
              value={form.budgetNote}
              onChange={(e) => update("budgetNote", e.target.value)}
              placeholder="例：287,000 現鈔 + 5,000 Suica + 8,000 信用卡 = ¥300,000"
              rows={2}
            />
          </div>
        </div>

        {/* Exchange Rate */}
        <div className="section-title">💱 匯率</div>
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="field">
            <label>日幣 → 台幣匯率（每 1 日幣 = ? 台幣）</label>
            <input
              type="number"
              step="0.001"
              value={form.exchangeRate}
              onChange={(e) => update("exchangeRate", Number(e.target.value))}
            />
            <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
              目前：¥1,000 ≈ NT${Math.round(1000 * form.exchangeRate)}
            </div>
          </div>
        </div>

        {/* Trip */}
        <div className="section-title">🗓️ 旅程設定</div>
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="field">
            <label>旅行天數</label>
            <input
              type="number"
              value={form.tripDays}
              onChange={(e) => update("tripDays", Number(e.target.value))}
            />
          </div>
          <div className="field">
            <label>行程表（格式：地區名 M/D-M/D，每行一個地區）</label>
            <textarea
              value={form.tripSchedule}
              onChange={(e) => update("tripSchedule", e.target.value)}
              rows={6}
              placeholder={"名古屋 2/23-2/28\n靜岡 3/1-3/5\n松本 3/6-3/10"}
              style={{ fontFamily: "monospace", fontSize: 14 }}
            />
          </div>
        </div>

        {/* Users */}
        <div className="section-title">👤 旅伴設定</div>
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="field">
            <label>旅伴 1</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                value={form.user1}
                onChange={(e) => update("user1", e.target.value)}
              />
              <button
                onClick={() => {
                  const oldName = prompt("輸入要更新的舊名稱");
                  if (oldName) handleRenameUser(oldName, form.user1);
                }}
                style={{
                  flexShrink: 0,
                  background: "var(--card2)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  padding: "0 12px",
                  color: "var(--muted)",
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                更名
              </button>
            </div>
          </div>
          <div className="field">
            <label>旅伴 2</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                value={form.user2}
                onChange={(e) => update("user2", e.target.value)}
              />
              <button
                onClick={() => {
                  const oldName = prompt("輸入要更新的舊名稱");
                  if (oldName) handleRenameUser(oldName, form.user2);
                }}
                style={{
                  flexShrink: 0,
                  background: "var(--card2)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  padding: "0 12px",
                  color: "var(--muted)",
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                更名
              </button>
            </div>
          </div>
        </div>

        {/* System Info */}
        <div className="section-title">🔧 系統狀態</div>
        <div className="card" style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 13 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--muted)" }}>資料儲存</span>
              <span style={{ color: "var(--success)", fontWeight: 600 }}>✅ 本機儲存</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--muted)" }}>收據筆數</span>
              <span style={{ fontWeight: 600 }}>{receiptCount} 筆</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--muted)" }}>AI 辨識</span>
              <span style={{ color: "var(--success)" }}>✅ Gemini 2.0 Flash</span>
            </div>
          </div>
        </div>

        <button className="btn btn-primary" onClick={handleSave} style={{ fontSize: 16 }}>
          {saved ? "✅ 已儲存" : "💾 儲存設定"}
        </button>
      </div>
    </>
  );
}
