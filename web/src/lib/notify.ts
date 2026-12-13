// Email către clinică la fiecare programare din chat. Opțional: fără RESEND_API_KEY nu trimite nimic.
export async function notifyClinic(to: string, subject: string, text: string) {
  if (!process.env.RESEND_API_KEY || !to) return;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM || "Vizzo <programari@vizzo.ro>", to, subject, text }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("Email eșuat:", res.status, await res.text());
  } catch (e) {
    console.error("Email eșuat:", e); // nu blocăm programarea dacă emailul nu pleacă
  }
}
