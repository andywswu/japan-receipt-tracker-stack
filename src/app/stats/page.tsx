"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Receipt } from "@/lib/types";
import { getSettings, formatJPY, formatTWD, toTWD } from "@/lib/settings";

const CATEGORY_COLORS: Record<string, string> = {
  餐飲: "#f97316", 交通: "#3b82f6", 購物: "#a855f7",
  門票: "#22c55e", 住宿: "#f59e0b", 藥品: "#ec4899", 其他: "#94a3b8",
};
const PAYMENT_COLORS: Record<string, string> = {
  現金: "#94a3b8", 信用卡: "#3b82f6", Suica: "#22c55e", PayPay: "#f97316", 其他: "#64748b",
};

export default function StatsPage() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterUser, setFilterUser] = useState("全部");

  const settings = typeof window !== "undefined" ? getSettings() : null;
  const exchangeRate = settings?.exchangeRate ?? 0.21;
  const budget = settings?.budget ?? 300000;
  const tripDays = settings?.tripDays ?? 25;
  const users = ["全部", settings?.user1 ?? "Andy", settings?.user2 ?? "旅伴"];

  useEffect(() => {
    fetch("/api/notion")
      .then((r) => r.json())
      .then((data) => { setReceipts(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const filtered = filterUser === "全部" ? receipts : receipts.filter((r) => r.user === filterUser);
  const total = filtered.reduce((s, r) => s + r.amountJPY, 0);
  const budgetUsed = Math.min((total / budget) * 100, 100);
  const dailyBudget = Math.floor(budget / tripDays);

  // Category breakdown
  const catTotals: Record<string, number> = {};
  for (const r of filtered) catTotals[r.category] = (catTotals[r.category] ?? 0) + r.amountJPY;
  const catEntries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);

  // Payment breakdown
  const payTotals: Record<string, number> = {};
  for (const r of filtered) payTotals[r.paymentMethod] = (payTotals[r.paymentMethod] ?? 0) + r.amountJPY;
  const payEntries = Object.entries(payTotals).sort((a, b) => b[1] - a[1]);

  // Daily trend (last 14 days of data)
  const dailyTotals: Record<string, number> = {};
  for (const r of filtered) dailyTotals[r.date] = (dailyTotals[r.date] ?? 0) + r.amountJPY;
  const dailyDates = Object.keys(dailyTotals).sort();
  const maxDaily = Math.max(...Object.values(dailyTotals), dailyBudget);

  // Top 10
  const top10 = [...filtered].sort((a, b) => b.amountJPY - a.amountJPY).slice(0, 10);

  // Region breakdown
  const regionTotals: Record<string, number> = {};
  for (const r of filtered) regionTotals[r.region] = (regionTotals[r.region] ?? 0) + r.amountJPY;
  const regionEntries = Object.entries(regionTotals).sort((a, b) => b[1] - a[1]);

  return (
    <>
      <div className="header">
        <Link href="/" style={{ color: "var(--muted)", fontSize: 20 }}>←</Link>
        <div style={{ fontWeight: 700 }}>統計分析</div>
        <div style={{ width: 24 }} />
      </div>

      {/* User filter */}
      <div style={{ display: "flex", gap: 8, padding: "12px 16px", borderBottom: "1px solid var(--border)" }}>
        {users.map((u) => (
          <button
            key={u}
            onClick={() => setFilterUser(u)}
            style={{
              flexShrink: 0, padding: "4px 14px", borderRadius: 20, fontSize: 13, fontWeight: 600,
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

      <div style={{ padding: "16px 16px 100px" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: 48 }}>
            <div className="spin" style={{ fontSize: 28 }}>⏳</div>
          </div>
        ) : (
          <>
            {/* Budget Progress */}
            <div className="card" style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontWeight: 600 }}>預算消耗</span>
                <span style={{ color: budgetUsed > 90 ? "var(--danger)" : "var(--muted)" }}>
                  {Math.round(budgetUsed)}%
                </span>
              </div>
              <div className="progress-bar" style={{ marginBottom: 8 }}>
                <div
                  className="progress-fill"
                  style={{
                    width: `${budgetUsed}%`,
                    backgroundColor: budgetUsed > 90 ? "var(--danger)" : budgetUsed > 70 ? "var(--warning)" : "var(--success)",
                  }}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                <div>
                  <div style={{ color: "var(--muted)" }}>已花費</div>
                  <div style={{ fontWeight: 700 }}>{formatJPY(total)}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{formatTWD(toTWD(total, exchangeRate))}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ color: "var(--muted)" }}>剩餘</div>
                  <div style={{ fontWeight: 700, color: budget - total < 0 ? "var(--danger)" : "var(--success)" }}>
                    {formatJPY(Math.abs(budget - total))}{budget - total < 0 ? " 超支" : ""}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{filtered.length} 筆 · {dailyDates.length} 天</div>
                </div>
              </div>
            </div>

            {/* Daily Trend */}
            {dailyDates.length > 0 && (
              <div className="card" style={{ marginBottom: 16 }}>
                <div style={{ fontWeight: 600, marginBottom: 12 }}>每日花費</div>
                <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 80, overflowX: "auto" }}>
                  {dailyDates.map((d) => {
                    const val = dailyTotals[d];
                    const pct = (val / maxDaily) * 100;
                    const over = val > dailyBudget;
                    return (
                      <div key={d} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, minWidth: 28 }}>
                        <div
                          style={{
                            width: 20,
                            height: `${Math.max(pct, 4)}%`,
                            backgroundColor: over ? "var(--danger)" : "var(--primary)",
                            borderRadius: "3px 3px 0 0",
                            minHeight: 3,
                          }}
                        />
                        <div style={{ fontSize: 9, color: "var(--muted)", transform: "rotate(-45deg)", whiteSpace: "nowrap" }}>
                          {d.slice(5)}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 8 }}>
                  紅色 = 超過每日預算 ({formatJPY(dailyBudget)})
                </div>
              </div>
            )}

            {/* Category Breakdown */}
            <div className="card" style={{ marginBottom: 16 }}>
              <div style={{ fontWeight: 600, marginBottom: 12 }}>類別分布</div>
              {catEntries.map(([cat, amt]) => (
                <div key={cat} style={{ marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 13 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <div style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: CATEGORY_COLORS[cat] }} />
                      <span>{cat}</span>
                    </div>
                    <span style={{ fontWeight: 600 }}>
                      {formatJPY(amt)} <span style={{ color: "var(--muted)", fontWeight: 400 }}>({Math.round((amt / total) * 100)}%)</span>
                    </span>
                  </div>
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{ width: `${(amt / total) * 100}%`, backgroundColor: CATEGORY_COLORS[cat] }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Payment Method */}
            <div className="card" style={{ marginBottom: 16 }}>
              <div style={{ fontWeight: 600, marginBottom: 12 }}>支付方式</div>
              {payEntries.map(([pay, amt]) => (
                <div key={pay} style={{ marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 13 }}>
                    <span>{pay}</span>
                    <span style={{ fontWeight: 600 }}>
                      {formatJPY(amt)} <span style={{ color: "var(--muted)", fontWeight: 400 }}>({Math.round((amt / total) * 100)}%)</span>
                    </span>
                  </div>
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{ width: `${(amt / total) * 100}%`, backgroundColor: PAYMENT_COLORS[pay] ?? "#64748b" }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Region */}
            {regionEntries.length > 0 && (
              <div className="card" style={{ marginBottom: 16 }}>
                <div style={{ fontWeight: 600, marginBottom: 12 }}>地區花費</div>
                {regionEntries.map(([region, amt]) => (
                  <div key={region} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: 14 }}>
                    <span>{region}</span>
                    <span style={{ fontWeight: 600 }}>{formatJPY(amt)}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Top 10 */}
            <div className="card" style={{ marginBottom: 16 }}>
              <div style={{ fontWeight: 600, marginBottom: 12 }}>TOP 10 消費</div>
              {top10.map((r, i) => (
                <div
                  key={r.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "10px 0",
                    borderBottom: i < top10.length - 1 ? "1px solid var(--border)" : "none",
                  }}
                >
                  <div style={{ fontSize: 14, fontWeight: 700, color: i < 3 ? "var(--accent)" : "var(--muted)", width: 20 }}>
                    {i + 1}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {r.storeName}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--muted)" }}>{r.date} · {r.category}</div>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{formatJPY(r.amountJPY)}</div>
                </div>
              ))}
            </div>
          </>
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
        <Link href="/history" className="nav-item">
          <span style={{ fontSize: 20 }}>📋</span>
          <span>記錄</span>
        </Link>
        <Link href="/stats" className="nav-item active">
          <span style={{ fontSize: 20 }}>📊</span>
          <span>統計</span>
        </Link>
      </nav>
    </>
  );
}
