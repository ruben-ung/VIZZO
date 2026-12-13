// Chatul public al widgetului. Stă pe site-urile clinicilor, deci CORS e deschis și nu folosește cookie-uri.
import { supabaseService } from "@/lib/supabase/server";
import { loadBundle } from "@/lib/data";
import { notifyClinic } from "@/lib/notify";
import { buildPrompt, clinicNow, freeSlots, parseActions, phoneOk, staffByCode, textOk } from "@/lib/scheduling";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (status: number, body: unknown) => Response.json(body, { status, headers: CORS });

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

type Msg = { role: "user" | "assistant"; content: string };

// shortcut: fără limită de mesaje per IP; când apare abuz -> Upstash rate limit sau Vercel Firewall.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const msgs: Msg[] = Array.isArray(body?.messages) ? body.messages.slice(-20) : [];
  const valid = typeof body?.clinic === "string" && msgs.length > 0 &&
    msgs.every((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.length <= 2000);
  if (!valid) return json(400, { error: "Mesaj invalid." });

  const db = supabaseService();
  const b = await loadBundle(db, { slug: body.clinic });
  if (!b || b.clinic.status === "paused") return json(404, { error: "Asistentul nu este disponibil." });
  const { clinic, staff } = b;

  const now = clinicNow();
  const slots = freeSlots(clinic, staff, b.booked, b.timeOff, now, clinic.booking_days);
  let content: string;
  try {
    const res = await fetch(process.env.LLM_BASE_URL!.replace(/\/$/, "") + "/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(process.env.LLM_API_KEY && { Authorization: `Bearer ${process.env.LLM_API_KEY}` }) },
      body: JSON.stringify({
        model: process.env.LLM_MODEL,
        temperature: 0.3,
        max_tokens: 600,
        messages: [{ role: "system", content: buildPrompt(clinic, b.locations, staff, b.services, slots, now) }, ...msgs.map(({ role, content }) => ({ role, content }))],
      }),
      signal: AbortSignal.timeout(45_000),
    });
    if (!res.ok) throw new Error(`LLM ${res.status}: ${await res.text()}`);
    content = (await res.json()).choices?.[0]?.message?.content ?? "";
  } catch (e) {
    console.error("Eroare model AI:", e);
    return json(502, { error: `Asistentul nu răspunde acum. Ne puteți suna la ${clinic.phone}.` });
  }

  const parsed = parseActions(content);
  const { actions } = parsed;
  let { reply } = parsed;
  let outcome: "info" | "booked" | "callback" = "info";
  let booking: { starts_at: string; staff: string; service: string } | undefined;

  for (const a of actions) {
    if (a.tip === "programare") {
      if (!textOk(a.name) || !phoneOk(a.phone) || !textOk(a.service)) {
        reply += "\n\nAm nevoie de numele și de un număr de telefon valid pentru programare.";
        continue;
      }
      const m = staffByCode(staff, a.code);
      const slot = m && slots.find((s) => s.staff_id === m.id && s.starts_at === a.starts_at);
      if (!m || !slot) {
        reply += "\n\nNe pare rău, ora aleasă nu mai este disponibilă. Vă rog alegeți altă oră.";
        continue;
      }
      const { data: saved, error } = await db.from("appointments").insert({
        clinic_id: clinic.id, staff_id: m.id, location_id: slot.location_id, starts_at: slot.starts_at,
        service: a.service.trim(), patient_name: a.name.trim(), patient_phone: a.phone.trim(), source: "chat",
      }).select("manage_token").single();
      if (error?.code === "23505") { // indexul unic: altcineva a luat ora între timp
        reply += "\n\nNe pare rău, ora tocmai a fost ocupată. Vă propun altă oră?";
        continue;
      }
      if (error) throw error;
      const loc = b.locations.find((l) => l.id === slot.location_id);
      outcome = "booked";
      booking = { starts_at: slot.starts_at, staff: m.name, service: a.service };
      await notifyClinic(clinic.email, `Programare nouă: ${slot.starts_at}, ${m.name}`,
        `Asistentul Vizzo a făcut o programare.

Pacient: ${a.name}
Telefon: ${a.phone}
Serviciu: ${a.service}
Când: ${slot.starts_at}
Medic: ${m.name}

O vedeți în panou: ${process.env.NEXT_PUBLIC_SITE_URL}/app`);
      reply += `\n\nProgramare înregistrată: ${slot.starts_at}, ${m.name}${loc ? `, ${loc.name}` : ""}, ${a.service}.\nDacă nu mai puteți ajunge, o anulați aici: ${process.env.NEXT_PUBLIC_SITE_URL}/p/${saved!.manage_token}`;
    } else {
      const { error } = await db.from("callbacks").insert({ clinic_id: clinic.id, reason: a.reason.slice(0, 300), phone: a.phone.slice(0, 30) });
      if (error) throw error;
      if (outcome !== "booked") outcome = "callback";
      reply += `\n\nAm transmis cererea unui coleg${a.phone ? `, care vă va suna la ${a.phone}` : ""}.`;
    }
  }
  reply = reply.trim() || "Cu ce vă mai pot ajuta?";

  // Istoricul conversației, pentru panoul clinicii. Id-ul vine de la widget (UUID generat în browser).
  const conversationId = typeof body.conversationId === "string" && /^[0-9a-f-]{36}$/.test(body.conversationId) ? body.conversationId : null;
  if (conversationId) {
    const transcript = [...msgs, { role: "assistant", content: reply }];
    const { data: prev } = await db.from("conversations").select("outcome, clinic_id").eq("id", conversationId).maybeSingle();
    if (!prev || prev.clinic_id === clinic.id) {
      const keep = prev?.outcome === "booked" ? "booked" : prev?.outcome === "callback" && outcome === "info" ? "callback" : outcome;
      await db.from("conversations").upsert({ id: conversationId, clinic_id: clinic.id, messages: transcript, outcome: keep, updated_at: new Date().toISOString() });
    }
  }
  return json(200, { reply, booking });
}
