import { supabaseService } from "@/lib/supabase/server";
import { clinicNow, ymd } from "@/lib/scheduling";

// Rulează zilnic la 18:00 (vercel.json): SMS de reamintire pentru programările de mâine.
// shortcut: furnizor SMS generic (POST JSON la SMS_API_URL); la alegerea furnizorului (SMSLink, SMSO, Twilio) se adaptează sendSms.
async function sendSms(to: string, text: string) {
  const res = await fetch(process.env.SMS_API_URL!, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.SMS_API_KEY}` },
    body: JSON.stringify({ to, from: process.env.SMS_SENDER || "Vizzo", text }),
  });
  if (!res.ok) throw new Error(`SMS ${res.status}`);
}

export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}` || !process.env.CRON_SECRET) {
    return new Response("Neautorizat", { status: 401 });
  }
  const now = clinicNow();
  const tomorrow = ymd(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)));
  const db = supabaseService();
  // Păstrăm conversațiile cel mult 12 luni (promis în politica de confidențialitate).
  await db.from("conversations").delete().lt("updated_at", new Date(Date.now() - 365 * 864e5).toISOString());
  const { data } = await db.from("appointments")
    .select("id, starts_at, patient_phone, manage_token, clinics(name, phone, status)")
    .eq("status", "active").is("reminded_at", null).like("starts_at", `${tomorrow}%`);
  const due = (data ?? []) as unknown as { id: string; starts_at: string; patient_phone: string; manage_token: string; clinics: { name: string; phone: string; status: string } }[];
  if (!process.env.SMS_API_URL) return Response.json({ due: due.length, sent: 0, note: "SMS_API_URL nu e setat" });

  let sent = 0;
  for (const a of due) {
    if (a.clinics.status === "paused") continue;
    const text = `${a.clinics.name}: vă așteptăm mâine la ora ${a.starts_at.slice(11)}. Nu mai puteți ajunge? Anulați aici: ${process.env.NEXT_PUBLIC_SITE_URL}/p/${a.manage_token} sau sunați la ${a.clinics.phone}.`;
    try {
      await sendSms(a.patient_phone, text);
      await db.from("appointments").update({ reminded_at: new Date().toISOString() }).eq("id", a.id);
      sent++;
    } catch (e) {
      console.error("Reminder eșuat", a.id, e); // rămâne nemarcat; nu reîncercăm azi ca să nu trimitem dublu
    }
  }

  // Cerere de recenzie Google pentru cine a venit ieri (doar clinicile care au completat linkul).
  const yesterday = ymd(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1)));
  const { data: visited } = await db.from("appointments")
    .select("id, patient_phone, clinics(name, review_url, status)")
    .eq("status", "done").is("review_sent_at", null).like("starts_at", `${yesterday}%`);
  let reviews = 0;
  for (const a of (visited ?? []) as unknown as { id: string; patient_phone: string; clinics: { name: string; review_url: string; status: string } }[]) {
    if (!a.clinics.review_url || a.clinics.status === "paused") continue;
    try {
      await sendSms(a.patient_phone, `Mulțumim că ați fost la ${a.clinics.name}! Ne ajută mult o recenzie scurtă: ${a.clinics.review_url}`);
      await db.from("appointments").update({ review_sent_at: new Date().toISOString() }).eq("id", a.id);
      reviews++;
    } catch (e) {
      console.error("Cerere de recenzie eșuată", a.id, e);
    }
  }
  return Response.json({ due: due.length, sent, reviews });
}
