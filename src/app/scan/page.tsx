"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function ScanPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");

  function handleFile(f: File) {
    setFile(f);
    setError("");
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target?.result as string);
    reader.readAsDataURL(f);
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f && f.type.startsWith("image/")) handleFile(f);
  }

  async function analyze() {
    if (!file) return;
    setAnalyzing(true);
    setError("");

    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const result = e.target?.result as string;
          resolve(result.split(",")[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64, mimeType: file.type }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "分析失敗");

      sessionStorage.setItem("scan-result", JSON.stringify(data));
      router.push("/scan/confirm");
    } catch (err) {
      setError(err instanceof Error ? err.message : "分析失敗，請重試");
      setAnalyzing(false);
    }
  }

  return (
    <>
      <div className="header">
        <Link href="/" style={{ color: "var(--muted)", fontSize: 20 }}>←</Link>
        <div style={{ fontWeight: 700 }}>掃描收據</div>
        <div style={{ width: 24 }} />
      </div>

      <div className="page" style={{ paddingTop: 24 }}>
        {/* Upload Area */}
        <div
          onDrop={onDrop}
          onDragOver={(e) => e.preventDefault()}
          onClick={() => !preview && inputRef.current?.click()}
          style={{
            border: `2px dashed ${preview ? "var(--primary)" : "var(--border)"}`,
            borderRadius: 16,
            minHeight: 260,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            cursor: preview ? "default" : "pointer",
            overflow: "hidden",
            marginBottom: 20,
            position: "relative",
            backgroundColor: "var(--card)",
          }}
        >
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt="Receipt preview"
              style={{ width: "100%", maxHeight: 400, objectFit: "contain" }}
            />
          ) : (
            <>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📷</div>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>點擊或拖曳收據照片</div>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>支援 JPG、PNG、HEIC</div>
            </>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={onInputChange}
          style={{ display: "none" }}
        />

        {preview && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
            <button
              className="btn btn-secondary"
              onClick={() => { setPreview(null); setFile(null); if (inputRef.current) inputRef.current.value = ""; }}
            >
              重新選擇
            </button>
            <button
              className="btn btn-primary"
              onClick={() => inputRef.current?.click()}
            >
              📁 從相簿選
            </button>
          </div>
        )}

        {error && (
          <div style={{ color: "var(--danger)", fontSize: 14, marginBottom: 16, textAlign: "center" }}>
            {error}
          </div>
        )}

        <button
          className="btn btn-accent"
          onClick={analyze}
          disabled={!file || analyzing}
          style={{ fontSize: 16, opacity: !file || analyzing ? 0.6 : 1, cursor: !file || analyzing ? "not-allowed" : "pointer" }}
        >
          {analyzing ? (
            <>
              <span className="spin">⏳</span> AI 辨識中...
            </>
          ) : (
            <>✨ 開始 AI 辨識</>
          )}
        </button>

        <div style={{ marginTop: 24, textAlign: "center" }}>
          <Link href="/add" style={{ color: "var(--primary)", fontSize: 14 }}>
            沒有收據？手動輸入 →
          </Link>
        </div>
      </div>
    </>
  );
}
