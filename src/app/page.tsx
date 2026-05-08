"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Receipt } from "@/lib/types";
import { getSettings, formatJPY, formatTWD, toTWD } from "@/lib/settings";

const CATEGORY_COLORS: Record<string, string> = {
  餐飲: "#f97316", 交通: "#3b82f6", 購物: "#a855f7",
  門票: "#22c55e", 住宿: "#f59e0b", 藥品: "#ec4899", 其他: "#94a3b8",
};

export default function Dashboard() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);

  const settings = typeof window !== "undefined" ? getSettings() : null;
  const exchangeRate = settings?.exchangeRate ?? 0.21;
  const budget = settings?.budget ?? 300000;
  const tripDays = settings?.tripDays ?? 25;

  useEffect(() => {
    fetch("/api/debug").then(r => r.json()).then(d => setIsDemo(d.demoMode));
    fetch("/api/notion")
      .then((r) => r.json())
      .then((data) => { setReceipts(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const today = new Date().toISOString().split("T")[0];
  const todayReceipts = receipts.filter((r) => r.date === today);
  const todayTotal = todayReceipts.reduce((s, r) => s + r.amountJPY, 0);
  const tripTotal = receipts.reduce((s, r) => s + r.amountJPY, 0);
  const dailyBudget = Math.floor(budget / tripDays);
  const budgetUsed = Math.min((tripTotal / budget) * 100, 100);
  const recent = receipts.slice(0, 5);

  return (
    <>
      {isDemo && <div className="demo-banner">🎭 DEMO 模式 — 使用假資料</div>}
      <div className="header">
        <div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>🇯🇵 日本收據追蹤</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>
            {receipts.length} 筆記錄
          </div>
        </div>
        <Link href="/settings" style={{ color: "var(--muted)", fontSize: 22 }}>⚙️</Link>
      </div>

      <div className="page" style={{ paddingTop: 16 }}>
        {/* Budget Overview */}
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: "var(--muted)" }}>旅程總預算</span>
            <span style={{ fontSize: 13, color: "var(--muted)" }}>
              {Math.round(budgetUsed)}% 已用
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
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <div>
              <div className="amount-jpy">{formatJPY(tripTotal)}</div>
              <div className="amount-twd">{formatTWD(toTWD(tripTotal, exchangeRate))}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>預算</div>
              <div style={{ fontSize: 16, fontWeight: 600 }}>{formatJPY(budget)}</div>
            </div>
          </div>
        </div>

        {/* Today + Daily Budget */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
          <div className="card">
            <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>今日花費</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{formatJPY(todayTotal)}</div>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>{formatTWD(toTWD(todayTotal, exchangeRate))}</div>
          </div>
          <div className="card">
            <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>每日預算</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{formatJPY(dailyBudget)}</div>
            <div style={{ fontSize: 12, color: todayTotal > dailyBudget ? "var(--danger)" : "var(--success)" }}>
              {todayTotal > dailyBudget ? `超支 ${formatJPY(todayTotal - dailyBudget)}` : `剩 ${formatJPY(dailyBudget - todayTotal)}`}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 24 }}>
          <Link href="/scan">
            <button className="btn btn-primary" style={{ fontSize: 16 }}>
              📷 掃描收據
            </button>
          </Link>
          <Link href="/add">
            <button className="btn btn-secondary" style={{ fontSize: 16 }}>
              ✏️ 手動新增
            </button>
          </Link>
        </div>

        {/* Recent Receipts */}
        <div className="section-title">最近記錄</div>
        {loading ? (
          <div style={{ textAlign: "center", color: "var(--muted)", padding: 32 }}>
            <div className="spin" style={{ fontSize: 24 }}>⏳</div>
          </div>
        ) : recent.length === 0 ? (
          <div style={{ textAlign: "center", color: "var(--muted)", padding: 32 }}>
            還沒有記錄，點「掃描收據」開始！
          </div>
        ) : (
          <div className="card">
            {recent.map((r) => (
              <div key={r.id} className="receipt-card">
                <div
                  className="category-dot"
                  style={{ backgroundColor: CATEGORY_COLORS[r.category] ?? "#94a3b8" }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {r.storeName}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>
                    {r.date} · {r.category} · {r.user}
                  </div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ fontWeight: 700 }}>{formatJPY(r.amountJPY)}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>
                    {formatTWD(toTWD(r.amountJPY, exchangeRate))}
                  </div>
                </div>
              </div>
            ))}
            {receipts.length > 5 && (
              <Link href="/history">
                <div style={{ textAlign: "center", color: "var(--primary)", fontSize: 14, paddingTop: 12 }}>
                  查看全部 {receipts.length} 筆 →
                </div>
              </Link>
            )}
          </div>
        )}
      </div>

      <nav className="nav">
        <Link href="/" className="nav-item active">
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
        <Link href="/stats" className="nav-item">
          <span style={{ fontSize: 20 }}>📊</span>
          <span>統計</span>
        </Link>
      </nav>
    </>
  );
}
