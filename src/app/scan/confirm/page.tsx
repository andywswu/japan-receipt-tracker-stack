"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { GeminiReceiptResult, CATEGORIES, PAYMENT_METHODS, TAX_TYPES } from "@/lib/types";
import { getSettings, detectRegion } from "@/lib/settings";

export default function ConfirmPage() {
  const router = useRouter();
  const [form, setForm] = useState<GeminiReceiptResult & { region: string; user: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const settings = typeof window !== "undefined" ? getSettings() : null;
  const users = [settings?.user1 ?? "Andy", settings?.user2 ?? "旅伴"];

  useEffect(() => {
    const raw = sessionStorage.getItem("scan-result");
    if (!raw) { router.push("/scan"); return; }
    const data: GeminiReceiptResult = JSON.parse(raw);
    const region = detectRegion(
      data.date || new Date().toISOString().split("T")[0],
      settings?.tripSchedule ?? ""
    );
    setForm({ ...data, region, user: settings?.user1 ?? "Andy" });
  }, []);

  function update(key: string, value: string | number) {
    setForm((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, [key]: value };
      if (key === "date") updated.region = detectRegion(value as string, settings?.tripSchedule ?? "");
      return updated;
    });
  }

  async function save() {
    if (!form) return;
    setSaving(true);
    setError("");
    try {
      const exchangeRate = settings?.exchangeRate ?? 0.21;
      const payload = {
        storeName: form.storeName,
        storeNameJa: form.storeNameJa,
        items: form.items,
        itemsJa: form.itemsJa,
        amountJPY: Number(form.amountJPY),
        amountTWD: Math.round(Number(form.amountJPY) * exchangeRate),
        taxType: form.taxType,
        category: form.category,
        paymentMethod: form.paymentMethod,
        date: form.date,
        region: form.region,
        user: form.user,
        notes: form.notes,
      };

      const res = await fetch("/api/notion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("儲存失敗");
      sessionStorage.removeItem("scan-result");
      router.push("/history");
    } catch (err) {
      setError(err instanceof Error ? err.message : "儲存失敗");
      setSaving(false);
    }
  }

  if (!form) return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100dvh" }}>
      <span className="spin" style={{ fontSize: 32 }}>⏳</span>
    </div>
  );

  return (
    <>
      <div className="header">
        <Link href="/scan" style={{ color: "var(--muted)", fontSize: 20 }}>←</Link>
        <div style={{ fontWeight: 700 }}>確認辨識結果</div>
        <div style={{ width: 24 }} />
      </div>

      <div className="page" style={{ paddingTop: 20 }}>
        <div
          className="card"
          style={{ marginBottom: 16, background: "linear-gradient(135deg, #1e3a5f, #1e293b)", border: "1px solid #3b82f6" }}
        >
          <div style={{ fontSize: 12, color: "#93c5fd", marginBottom: 4 }}>✨ AI 辨識完成，請確認並修正</div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{form.storeName}</div>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>{form.storeNameJa}</div>
        </div>

        <div className="field">
          <label>店名（繁中）</label>
          <input value={form.storeName} onChange={(e) => update("storeName", e.target.value)} />
        </div>

        <div className="field">
          <label>店名（日文）</label>
          <input value={form.storeNameJa} onChange={(e) => update("storeNameJa", e.target.value)} />
        </div>

        <div className="field">
          <label>商品（繁中）</label>
          <input value={form.items} onChange={(e) => update("items", e.target.value)} />
        </div>

        <div className="field">
          <label>商品（日文）</label>
          <input value={form.itemsJa} onChange={(e) => update("itemsJa", e.target.value)} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div className="field">
            <label>金額（日幣）</label>
            <input
              type="number"
              value={form.amountJPY}
              onChange={(e) => update("amountJPY", Number(e.target.value))}
            />
          </div>
          <div className="field">
            <label>稅制</label>
            <select value={form.taxType} onChange={(e) => update("taxType", e.target.value)}>
              {TAX_TYPES.map((t) => <option key={t} value={t}>{t || "未知"}</option>)}
            </select>
          </div>
        </div>

        <div className="field">
          <label>日期</label>
          <input type="date" value={form.date} onChange={(e) => update("date", e.target.value)} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div className="field">
            <label>類別</label>
            <select value={form.category} onChange={(e) => update("category", e.target.value)}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="field">
            <label>支付方式</label>
            <select value={form.paymentMethod} onChange={(e) => update("paymentMethod", e.target.value)}>
              {PAYMENT_METHODS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div className="field">
            <label>地區</label>
            <input value={form.region} onChange={(e) => update("region", e.target.value)} />
          </div>
          <div className="field">
            <label>記帳人</label>
            <select value={form.user} onChange={(e) => update("user", e.target.value)}>
              {users.map((u) => <option key={u}>{u}</option>)}
            </select>
          </div>
        </div>

        <div className="field">
          <label>備註</label>
          <textarea
            value={form.notes}
            onChange={(e) => update("notes", e.target.value)}
            rows={2}
          />
        </div>

        {error && (
          <div style={{ color: "var(--danger)", fontSize: 14, marginBottom: 12, textAlign: "center" }}>
            {error}
          </div>
        )}

        <button
          className="btn btn-primary"
          onClick={save}
          disabled={saving}
          style={{ fontSize: 16, opacity: saving ? 0.6 : 1 }}
        >
          {saving ? <><span className="spin">⏳</span> 儲存中...</> : "💾 確認儲存"}
        </button>
      </div>
    </>
  );
}
