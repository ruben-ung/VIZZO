"use client";
import { useState } from "react";

export function Copy({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <div style={{ display: "grid", gap: "var(--s-2)" }}>
      <code style={{ display: "block", padding: "14px 16px", background: "var(--ink)", color: "#e9eae4", borderRadius: "var(--r-control)", overflowX: "auto", whiteSpace: "pre", fontSize: 16 }}>{text}</code>
      <button type="button" className="btn btn-primary btn-sm" style={{ justifySelf: "start" }}
        onClick={async () => { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 2000); }}>
        {done ? "Copiat" : "Copiază"}
      </button>
    </div>
  );
}
