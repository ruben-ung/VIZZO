import type { SupabaseClient } from "@supabase/supabase-js";

export const slugify = (s: string) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "clinica";

const RULES = [
  "Nu da sfaturi medicale, diagnostice sau recomandări de medicamente. Pentru durere puternică recomandă să sune la clinică; pentru urgențe grave, 112.",
  "Prețurile sunt orientative; prețul final se stabilește de medic la consultație.",
];
const FAQ = [
  { q: "Acceptați plata cu cardul?", a: "Da, card și numerar." },
  { q: "Pot anula o programare?", a: "Da, vă rugăm să anunțați cu cel puțin 24 de ore înainte, la telefon." },
];
const WEEK = { lu: "09:00-17:00", ma: "09:00-17:00", mi: "09:00-17:00", jo: "09:00-17:00", vi: "09:00-15:00", sa: null, du: null };

/** Creează clinica + administratorul ei. Cu `demo`, adaugă o locație, 2 medici și servicii de exemplu (pentru prezentări). */
export async function createClinic(db: SupabaseClient, o: { name: string; ownerEmail: string; phone?: string; kind?: string; city?: string; onboarding: "contract" | "self_serve"; demo?: boolean }) {
  let slug = slugify(o.name);
  const { data: taken } = await db.from("clinics").select("slug").like("slug", `${slug}%`);
  if (taken?.some((t) => t.slug === slug)) slug = `${slug}-${(taken?.length ?? 0) + 1}`;
  const { data: clinic, error } = await db.from("clinics").insert({
    name: o.name, slug, city: o.city || "", kind: o.kind || "clinică stomatologică", phone: o.phone || "", email: o.ownerEmail,
    onboarding: o.onboarding, status: "trial", rules: RULES, faq: FAQ,
    greeting: `Bună ziua! Sunt asistentul virtual de la ${o.name}. Vă spun programul, prețurile sau vă fac o programare.`,
  }).select().single();
  if (error) throw error;
  const { error: mErr } = await db.from("members").insert({ clinic_id: clinic.id, email: o.ownerEmail.toLowerCase(), role: "owner" });
  if (mErr) throw mErr;
  // Dacă persoana are deja cont, o legăm acum (altfel la prima logare).
  const { data: users } = await db.auth.admin.listUsers({ perPage: 1000 });
  const u = users?.users.find((x) => x.email?.toLowerCase() === o.ownerEmail.toLowerCase());
  if (u) await db.from("members").update({ user_id: u.id }).eq("clinic_id", clinic.id).eq("email", o.ownerEmail.toLowerCase());

  if (o.demo) {
    const { data: loc } = await db.from("locations").insert({ clinic_id: clinic.id, name: o.name, address: "Adresa clinicii (de completat)", hours: { ...WEEK, sa: "10:00-14:00" } }).select().single();
    await db.from("staff").insert([
      { clinic_id: clinic.id, location_id: loc!.id, name: "Dr. Andrei Ionescu", role: "medic stomatolog: consultații, plombe, tratamente de canal", hours: WEEK },
      { clinic_id: clinic.id, location_id: loc!.id, name: "Dr. Ioana Marin", role: "medic stomatolog: detartraj, albire, consultații copii", hours: { ...WEEK, lu: "12:00-19:00", mi: "12:00-19:00" } },
    ]);
    await db.from("services").insert([
      ["Consultație și plan de tratament", "150 lei"], ["Detartraj și periaj profesional", "250 lei"], ["Plombă compozit", "250-350 lei"],
      ["Tratament de canal (pe canal)", "300-450 lei"], ["Albire profesională", "1.200 lei"], ["Consultație copii", "100 lei"],
    ].map(([name, price], position) => ({ clinic_id: clinic.id, name, price, position })));
  }
  return clinic as { id: string; slug: string };
}
