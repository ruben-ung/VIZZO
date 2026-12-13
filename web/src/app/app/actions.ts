"use server";
// Acțiunile panoului clinicii. Fiecare verifică utilizatorul; RLS din baza de date verifică încă o dată clinica.
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireClinic } from "@/lib/data";
import { clinicNow, DAY_KEYS, freeSlots, parseRange, phoneOk, textOk, type Hours } from "@/lib/scheduling";

export type Result = { ok?: string; error?: string } | null;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const done = (msg: string, path = "/app"): Result => { revalidatePath(path, "layout"); return { ok: msg }; };

export async function switchClinic(formData: FormData) {
  const id = str(formData, "clinic");
  (await cookies()).set("clinica", id, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  redirect("/app");
}

// ── Programări ────────────────────────────────────────────────────────
export async function createBooking(_: Result, f: FormData): Promise<Result> {
  const c = await requireClinic();
  const staffId = str(f, "staff_id"), startsAt = str(f, "starts_at");
  const name = str(f, "patient_name"), phone = str(f, "patient_phone"), service = str(f, "service");
  if (!textOk(name) || !textOk(service)) return { error: "Completează numele pacientului și serviciul." };
  if (!phoneOk(phone)) return { error: "Numărul de telefon nu pare corect (ex. 0722 123 456)." };
  const free = freeSlots(c.clinic, c.staff, c.booked, c.timeOff, clinicNow(), 60);
  const slot = free.find((s) => s.staff_id === staffId && s.starts_at === startsAt);
  // Recepția poate programa și peste ora următoare, dar nu peste o oră ocupată.
  const member = c.staff.find((s) => s.id === staffId);
  if (!member) return { error: "Alege medicul." };
  if (!slot && c.booked.some((b) => b.staff_id === staffId && b.starts_at === startsAt)) return { error: "Ora e deja ocupată. Alege altă oră." };
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(startsAt)) return { error: "Alege ziua și ora." };
  const { error } = await c.db.from("appointments").insert({
    clinic_id: c.clinic.id, staff_id: staffId, location_id: member.location_id, starts_at: startsAt,
    service, patient_name: name, patient_phone: phone, notes: str(f, "notes").slice(0, 500), source: "reception",
  });
  if (error?.code === "23505") return { error: "Ora tocmai a fost ocupată (probabil din chat). Alege altă oră." };
  if (error) return { error: "Nu am putut salva programarea. Încearcă din nou." };
  return done(`Programare salvată: ${startsAt}, ${member.name}.`);
}

export async function setAppointmentStatus(_: Result, f: FormData): Promise<Result> {
  const c = await requireClinic();
  const status = str(f, "status");
  if (!["active", "cancelled", "done", "no_show"].includes(status)) return { error: "Stare invalidă." };
  const { error } = await c.db.from("appointments").update({ status }).eq("id", str(f, "id")).eq("clinic_id", c.clinic.id);
  if (error?.code === "23505") return { error: "Ora a fost ocupată între timp, nu pot reactiva programarea." };
  if (error) return { error: "Nu am putut modifica programarea." };
  return done({ cancelled: "Programare anulată. Ora e din nou liberă.", done: "Marcată ca venit.", no_show: "Marcată: nu a venit.", active: "Programare reactivată." }[status]!);
}

export async function moveAppointment(_: Result, f: FormData): Promise<Result> {
  const c = await requireClinic();
  const staffId = str(f, "staff_id"), startsAt = str(f, "starts_at");
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(startsAt) || !c.staff.some((s) => s.id === staffId)) return { error: "Alege medicul, ziua și ora." };
  const loc = c.staff.find((s) => s.id === staffId)!.location_id;
  const { error } = await c.db.from("appointments").update({ staff_id: staffId, starts_at: startsAt, location_id: loc })
    .eq("id", str(f, "id")).eq("clinic_id", c.clinic.id);
  if (error?.code === "23505") return { error: "Ora nouă e ocupată. Alege alta." };
  if (error) return { error: "Nu am putut muta programarea." };
  return done(`Programare mutată pe ${startsAt}.`);
}

export async function setCallbackStatus(f: FormData) {
  const c = await requireClinic();
  const status = str(f, "status") === "done" ? "done" : "new";
  await c.db.from("callbacks").update({ status }).eq("id", str(f, "id")).eq("clinic_id", c.clinic.id);
  revalidatePath("/app", "layout");
}

export async function addTimeOff(_: Result, f: FormData): Promise<Result> {
  const c = await requireClinic();
  const from = str(f, "from_day"), to = str(f, "to_day") || from;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || to < from) return { error: "Alege perioada (de la – până la)." };
  // „all” = clinica e închisă (sărbători, inventar): o zi liberă pentru fiecare medic.
  const ids = str(f, "staff_id") === "all" ? c.staff.map((m) => m.id) : [str(f, "staff_id")];
  if (!ids.length) return { error: "Adaugă întâi medicii." };
  const reason = str(f, "reason").slice(0, 100);
  const { error } = await c.db.from("time_off").insert(ids.map((staff_id) => ({ clinic_id: c.clinic.id, staff_id, from_day: from, to_day: to, reason })));
  if (error) return { error: "Nu am putut salva perioada." };
  return done(ids.length > 1 ? "Clinica apare închisă în perioada asta. Asistentul nu mai oferă ore." : "Concediu salvat. Asistentul nu mai oferă ore în perioada asta.");
}

export async function removeTimeOff(f: FormData) {
  const c = await requireClinic();
  await c.db.from("time_off").delete().eq("id", str(f, "id")).eq("clinic_id", c.clinic.id);
  revalidatePath("/app", "layout");
}

// ── Datele clinicii (doar proprietarul; RLS refuză oricum recepția) ──────
const ownerOnly = (role: string): Result => (role === "owner" ? null : { error: "Doar administratorul clinicii poate modifica datele." });

function hoursFrom(f: FormData, prefix: string): Hours | string {
  const h: Hours = {};
  for (const d of DAY_KEYS) {
    const v = str(f, `${prefix}${d}`);
    if (!v) { h[d] = null; continue; }
    if (!parseRange(v)) return `Programul pentru „${d}” trebuie scris ca 09:00-17:00.`;
    h[d] = v.replace(/\s/g, "");
  }
  return h;
}

export async function saveClinic(_: Result, f: FormData): Promise<Result> {
  const c = await requireClinic();
  const deny = ownerOnly(c.role); if (deny) return deny;
  const name = str(f, "name");
  if (!textOk(name, 120)) return { error: "Numele clinicii e obligatoriu." };
  const accent = str(f, "accent");
  const faq = str(f, "faq").split(/\n\s*\n/).map((b) => b.split("\n")).filter((l) => l.length >= 2)
    .map(([q, ...a]) => ({ q: q.replace(/^Î:\s*/i, "").trim(), a: a.join(" ").replace(/^R:\s*/i, "").trim() })).filter((x) => x.q && x.a);
  const rules = str(f, "rules").split("\n").map((r) => r.trim()).filter(Boolean).slice(0, 30);
  const { error } = await c.db.from("clinics").update({
    name, kind: str(f, "kind") || "clinică", phone: str(f, "phone"), email: str(f, "email"), tagline: str(f, "tagline"),
    greeting: str(f, "greeting") || c.clinic.greeting, accent: /^#[0-9a-f]{6}$/i.test(accent) ? accent : c.clinic.accent,
    slot_minutes: Number(str(f, "slot_minutes")) || 60, booking_days: Math.min(60, Math.max(1, Number(str(f, "booking_days")) || 14)),
    faq, rules,
    city: str(f, "city").slice(0, 60), listed: f.get("listed") === "on",
    review_url: /^https:\/\/\S+$/.test(str(f, "review_url")) ? str(f, "review_url") : "",
  }).eq("id", c.clinic.id);
  if (error) return { error: "Nu am putut salva. Verifică câmpurile și încearcă din nou." };
  return done("Datele clinicii au fost salvate. Asistentul le folosește de la următorul mesaj.");
}

export async function saveLocation(_: Result, f: FormData): Promise<Result> {
  const c = await requireClinic();
  const deny = ownerOnly(c.role); if (deny) return deny;
  const hours = hoursFrom(f, "h_");
  if (typeof hours === "string") return { error: hours };
  if (!textOk(str(f, "name"), 100)) return { error: "Locația are nevoie de un nume." };
  const row = { clinic_id: c.clinic.id, name: str(f, "name"), address: str(f, "address"), details: str(f, "details"), hours };
  const id = str(f, "id");
  const { error } = id ? await c.db.from("locations").update(row).eq("id", id).eq("clinic_id", c.clinic.id) : await c.db.from("locations").insert(row);
  if (error) return { error: "Nu am putut salva locația." };
  return done("Locație salvată.");
}

export async function saveStaff(_: Result, f: FormData): Promise<Result> {
  const c = await requireClinic();
  const deny = ownerOnly(c.role); if (deny) return deny;
  const hours = hoursFrom(f, "h_");
  if (typeof hours === "string") return { error: hours };
  if (!textOk(str(f, "name"), 100)) return { error: "Scrie numele medicului." };
  const row = { clinic_id: c.clinic.id, name: str(f, "name"), role: str(f, "role"), location_id: str(f, "location_id") || null, hours, active: f.get("active") === "on" };
  const id = str(f, "id");
  const { error } = id ? await c.db.from("staff").update(row).eq("id", id).eq("clinic_id", c.clinic.id) : await c.db.from("staff").insert(row);
  if (error) return { error: "Nu am putut salva medicul." };
  return done("Salvat. Orele libere s-au actualizat.");
}

export async function saveService(_: Result, f: FormData): Promise<Result> {
  const c = await requireClinic();
  const deny = ownerOnly(c.role); if (deny) return deny;
  if (!textOk(str(f, "name"), 120)) return { error: "Scrie numele serviciului." };
  const row = { clinic_id: c.clinic.id, name: str(f, "name"), price: str(f, "price"), location_ids: f.getAll("location_ids").map(String).filter(Boolean), position: Number(str(f, "position")) || 0 };
  const id = str(f, "id");
  const { error } = id ? await c.db.from("services").update(row).eq("id", id).eq("clinic_id", c.clinic.id) : await c.db.from("services").insert(row);
  if (error) return { error: "Nu am putut salva serviciul." };
  return done("Serviciu salvat.");
}

export async function deleteRow(f: FormData) {
  const c = await requireClinic();
  if (c.role !== "owner") return;
  const table = str(f, "table");
  if (!["locations", "staff", "services"].includes(table)) return;
  await c.db.from(table).delete().eq("id", str(f, "id")).eq("clinic_id", c.clinic.id);
  revalidatePath("/app", "layout");
}

// ── Echipa clinicii (conturi) ─────────────────────────────────────────
export async function inviteMember(_: Result, f: FormData): Promise<Result> {
  const c = await requireClinic();
  const deny = ownerOnly(c.role); if (deny) return deny;
  const email = str(f, "email").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Adresa de email nu e validă." };
  const role = str(f, "role") === "owner" ? "owner" : "reception";
  // Dacă persoana are deja cont, o legăm direct; altfel, la prima logare (trigger claim_invites).
  const { error } = await c.db.from("members").upsert({ clinic_id: c.clinic.id, email, role }, { onConflict: "clinic_id,email" });
  if (error) return { error: "Nu am putut adăuga persoana." };
  return done(`${email} poate intra acum pe /login cu adresa asta.`);
}

export async function removeMember(f: FormData) {
  const c = await requireClinic();
  if (c.role !== "owner") return;
  const email = str(f, "email");
  if (email.toLowerCase() === c.user.email?.toLowerCase()) return; // nu te poți scoate singur
  await c.db.from("members").delete().eq("clinic_id", c.clinic.id).eq("email", email);
  revalidatePath("/app", "layout");
}

