import { SiteHeader, SiteFooter } from "./Site";

export function Legal({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader audience="patients" />
      <main className="container" style={{ padding: "clamp(48px, 8vw, 112px) 0 0", maxWidth: 760 }}>
        <h1 style={{ fontSize: "clamp(40px, 5vw, 64px)" }}>{title}</h1>
        <p style={{ color: "var(--ink-2)", margin: "16px 0 32px" }}>Ultima actualizare: {updated}</p>
        <div className="prose">{children}</div>
      </main>
      <SiteFooter />
    </>
  );
}
