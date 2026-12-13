"use client";
export function OpenChat() {
  return (
    <button className="btn btn-accent" style={{ background: "var(--brand)" }} onClick={() => (window as unknown as { Vizzo?: { open(): void } }).Vizzo?.open()}>
      Programează-te online
    </button>
  );
}
