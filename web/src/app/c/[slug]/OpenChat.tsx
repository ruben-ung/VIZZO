"use client";
export function OpenChat() {
  return (
    <button className="btn btn-ghost" onClick={() => (window as unknown as { Vizzo?: { open(): void } }).Vizzo?.open()}>
      Întreabă asistentul
    </button>
  );
}
