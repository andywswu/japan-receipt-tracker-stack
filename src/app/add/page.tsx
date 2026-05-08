"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CATEGORIES, PAYMENT_METHODS, TAX_TYPES } from "@/lib/types";
import { getSettings, detectRegion } from "@/lib/settings";

export default function AddPage() {
  const router = useRouter();
  const settings = typeof window !== "undefined" ? getSettings() : null;
  const users = [settings?.user1 ?? "Andy", settings?.user2 ?? "旅伴"];
  const today = new Date().toISOString().split("T")[0];

  const [form, setForm] = useState({
    storeName: "", storeNameJa: "", items: "", itemsJa: "",
    amountJPY: "", taxType: "内税", category: "餐飲",
    paymentMethod: "現金", date: today,
    region: detectRegion(today, settings?.tripSchedule ?? ""),
    user: settings?.user1 ?? "Andy", notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function update(key: string, value: string) {
    setForm((prev) => {
      const updated = { ...prev, [key]: value };
      if (key === "date") updated.region = detectRegion(value, settings?.tripSchedule ?? "");
      return updated;
    });
  }

  async function save() {
    if (!form.storeName || !form.amountJPY) {
      setError("請填寫店名和金額");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const exchangeRate = settings?.exchangeRate ?? 0.21;
      const payload = {
        ...form,
        amountJPY: Number(form.amountJPY),
        amountTWD: Math.round(Number(form.amountJPY) * exchangeRate),
      };

      const res = await fetch("/api/notion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("儲存失敗");
      router.push("/history");
    } catch (err) {
      setError(err instanceof Error ? err.message : "儲存失敗");
      setSaving(false);
    }
  }

  return (
    <>
      <div className="header">
        <Link href="/" style={{ color: "var(--muted)", fontSize: 20 }}>←</Link>
        <div style={{ fontWeight: 700 }}>手動新增</div>
        <div style={{ width: 24 }} />
      </div>

      <div className="page" style={{ paddingTop: 20 }}>
        <div className="field">
          <label>店名（繁中）*</label>
          <input
            placeholder="例：全家便利商店"
            value={form.storeName}
            onChange={(e) => update("storeName", e.target.value)}
          />
        </div>

        <div className="field">
          <label>店名（日文）</label>
          <input
            placeholder="例：ファミリーマート"
            value={form.storeNameJa}
            onChange={(e) => update("storeNameJa", e.target.value)}
          />
        </div>

        <div className="field">
          <label>商品描述</label>
          <input
            placeholder="例：飯糰, 綠茶"
            value={form.items}
            onChange={(e) => update("items", e.target.value)}
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div className="field">
            <label>金額（日幣）*</label>
            <input
              type="number"
              placeholder="0"
              value={form.amountJPY}
              onChange={(e) => update("amountJPY", e.target.value)}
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
            placeholder="稅制說明、折扣等"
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
          {saving ? <><span className="spin">⏳</span> 儲存中...</> : "💾 儲存"}
        </button>
      </div>
    </>
  );
}
