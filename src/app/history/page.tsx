"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Receipt, CATEGORIES } from "@/lib/types";
import { getSettings, formatJPY, formatTWD, toTWD } from "@/lib/settings";

const CATEGORY_COLORS: Record<string, string> = {
  餐飲: "#f97316", 交通: "#3b82f6", 購物: "#a855f7",
  門票: "#22c55e", 住宿: "#f59e0b", 藥品: "#ec4899", 其他: "#94a3b8",
};

export default function HistoryPage() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("全部");
  const [filterUser, setFilterUser] = useState("全部");
  const [deleting, setDeleting] = useState<string | null>(null);

  const settings = typeof window !== "undefined" ? getSettings() : null;
  const exchangeRate = settings?.exchangeRate ?? 0.21;
  const users = ["全部", settings?.user1 ?? "Andy", settings?.user2 ?? "旅伴"];

  useEffect(() => {
    fetch("/api/notion")
      .then((r) => r.json())
      .then((data) => { setReceipts(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  async function handleDelete(id: string) {
    if (!confirm("確定刪除這筆記錄？")) return;
    setDeleting(id);
    await fetch("/api/notion/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "delete" }),
    });
    setReceipts((prev) => prev.filter((r) => r.id !== id));
    setDeleting(null);
  }

  const filtered = receipts.filter((r) => {
    const q = search.toLowerCase();
    const matchSearch = !q || r.storeName.includes(q) || r.items.includes(q) || r.region.includes(q);
    const matchCat = filterCategory === "全部" || r.category === filterCategory;
    const matchUser = filterUser === "全部" || r.user === filterUser;
    return matchSearch && matchCat && matchUser;
  });

  const total = filtered.reduce((s, r) => s + r.amountJPY, 0);

  // Group by date
  const grouped: Record<string, Receipt[]> = {};
  for (const r of filtered) {
    if (!grouped[r.date]) grouped[r.date] = [];
    grouped[r.date].push(r);
  }
  const dates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  return (
    <>
      <div className="header">
        <Link href="/" style={{ color: "var(--muted)", fontSize: 20 }}>←</Link>
        <div style={{ fontWeight: 700 }}>消費記錄</div>
        <Link href="/add" style={{ color: "var(--primary)", fontSize: 14, fontWeight: 600 }}>+ 新增</Link>
      </div>

      <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)" }}>
        <input
          placeholder="搜尋店名、商品、地區..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ marginBottom: 10 }}
        />
        <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
          {["全部", ...CATEGORIES].map((c) => (
            <button
              key={c}
              onClick={() => setFilterCategory(c)}
              style={{
                flexShrink: 0,
                padding: "4px 12px",
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 600,
                border: "1px solid var(--border)",
                background: filterCategory === c ? "var(--primary)" : "var(--card)",
                color: filterCategory === c ? "white" : "var(--muted)",
                cursor: "pointer",
              }}
            >
              {c}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          {users.map((u) => (
            <button
              key={u}
              onClick={() => setFilterUser(u)}
              style={{
                flexShrink: 0,
                padding: "4px 12px",
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 600,
                border: "1px solid var(--border)",
                background: filterUser === u ? "var(--accent)" : "var(--card)",
                color: filterUser === u ? "white" : "var(--muted)",
                cursor: "pointer",
              }}
            >
              {u}
            </button>
          ))}
        </div>
      </div>

      {/* Summary */}
      <div style={{ padding: "10px 16px", display: "flex", justifyContent: "space-between", fontSize: 13, color: "var(--muted)", borderBottom: "1px solid var(--border)" }}>
        <span>{filtered.length} 筆記錄</span>
        <span style={{ fontWeight: 700, color: "var(--text)" }}>
          {formatJPY(total)} · {formatTWD(toTWD(total, exchangeRate))}
        </span>
      </div>

      <div style={{ padding: "0 16px 100px" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: 48, color: "var(--muted)" }}>
            <div className="spin" style={{ fontSize: 28 }}>⏳</div>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: 48, color: "var(--muted)" }}>
            沒有符合的記錄
          </div>
        ) : (
          dates.map((date) => (
            <div key={date}>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", padding: "14px 0 6px", textTransform: "uppercase" }}>
                {date} · {formatJPY(grouped[date].reduce((s, r) => s + r.amountJPY, 0))}
              </div>
              <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                {grouped[date].map((r, i) => (
                  <div
                    key={r.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "14px 16px",
                      borderBottom: i < grouped[date].length - 1 ? "1px solid var(--border)" : "none",
                    }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 10,
                        background: `${CATEGORY_COLORS[r.category]}20`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 18,
                        flexShrink: 0,
                      }}
                    >
                      {r.category === "餐飲" ? "🍽️" : r.category === "交通" ? "🚃" : r.category === "購物" ? "🛍️" : r.category === "門票" ? "🎫" : r.category === "住宿" ? "🏨" : r.category === "藥品" ? "💊" : "📦"}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {r.storeName}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {r.items} · {r.region} · {r.user}
                      </div>
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{formatJPY(r.amountJPY)}</div>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>{r.paymentMethod}</div>
                    </div>
                    <button
                      onClick={() => handleDelete(r.id)}
                      disabled={deleting === r.id}
                      style={{
                        background: "none",
                        border: "none",
                        color: "var(--danger)",
                        cursor: "pointer",
                        fontSize: 16,
                        padding: "4px",
                        opacity: deleting === r.id ? 0.4 : 0.7,
                        flexShrink: 0,
                      }}
                    >
                      🗑️
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      <nav className="nav">
        <Link href="/" className="nav-item">
          <span style={{ fontSize: 20 }}>🏠</span>
          <span>首頁</span>
        </Link>
        <Link href="/scan" className="nav-item">
          <span style={{ fontSize: 20 }}>📷</span>
          <span>掃描</span>
        </Link>
        <Link href="/history" className="nav-item active">
          <span style={{ fontSize: 20 }}>📋</span>
          <span>記錄</span>
        </Link>
        <Link href="/stats" className="nav-item">
          <span style={{ fontSize: 20 }}>📊</span>
          <span>統計</span>
        </Link>
      </nav>
    </>
  );
}
