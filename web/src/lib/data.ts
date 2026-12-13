import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseUser } from "./supabase/server";
import type { Booked, Clinic, Location, Service, Staff, TimeOff } from "./scheduling";

export type ClinicRow = Clinic & {
  tagline: string; greeting: string; review_url: string; city: string; listed: boolean; accent: string; status: string; plan: string; onboarding: string;
  stripe_customer_id: string | null; stripe_subscription_id: string | null; created_at: string;
};
export type Bundle = { clinic: ClinicRow; locations: Location[]; staff: Staff[]; services: Service[]; timeOff: TimeOff[]; booked: Booked[] };

/** Tot ce trebuie pentru ore libere și pentru AI. `by` = slug sau id. */
export async function loadBundle(db: SupabaseClient, by: { slug?: string; id?: string }): Promise<Bundle | null> {
  const q = db.from("clinics").select("*");
  const { data: clinic, error } = await (by.id ? q.eq("id", by.id) : q.eq("slug", by.slug!)).maybeSingle();
  if (error) throw error;
  if (!clinic) return null;
  const id = clinic.id;
  const [locations, staff, services, timeOff, booked] = await Promise.all([
    db.from("locations").select("*").eq("clinic_id", id).order("created_at"),
    db.from("staff").select("*").eq("clinic_id", id).order("created_at"),
    db.from("services").select("*").eq("clinic_id", id).order("position"),
    db.from("time_off").select("*").eq("clinic_id", id),
    db.from("appointments").select("staff_id, starts_at").eq("clinic_id", id).in("status", ["active", "done", "no_show"]),
  ]);
  for (const r of [locations, staff, services, timeOff, booked]) if (r.error) throw r.error;
  return { clinic, locations: locations.data!, staff: staff.data!, services: services.data!, timeOff: timeOff.data!, booked: booked.data! };
}

export type Member = { clinic_id: string; role: "owner" | "reception"; clinics: { name: string; slug: string } };

/** Utilizatorul logat + clinicile lui. Redirecționează la /login dacă nu e logat. */
export async function requireUser() {
  const db = await supabaseUser();
  const { data } = await db.auth.getUser();
  if (!data.user) redirect("/login");
  await db.rpc("claim_my_invites");
  const [{ data: members }, { data: admin }] = await Promise.all([
    db.from("members").select("clinic_id, role, clinics(name, slug)").eq("user_id", data.user.id),
    db.rpc("is_admin"),
  ]);
  return { db, user: data.user, members: (members ?? []) as unknown as Member[], isAdmin: !!admin };
}

/** Clinica activă din aplicație (cookie-ul „clinica” sau prima). Adminii pot deschide orice clinică cu ?c=. */
export async function requireClinic(pick?: string) {
  const ctx = await requireUser();
  const wanted = pick || (await cookies()).get("clinica")?.value;
  let member = ctx.members.find((m) => m.clinic_id === wanted) ?? ctx.members[0];
  if (ctx.isAdmin && wanted && !ctx.members.some((m) => m.clinic_id === wanted)) {
    member = { clinic_id: wanted, role: "owner", clinics: { name: "", slug: "" } };
  }
  if (!member) redirect(ctx.isAdmin ? "/admin" : "/onboarding");
  const bundle = await loadBundle(ctx.db, { id: member.clinic_id });
  if (!bundle) redirect("/app");
  return { ...ctx, role: member.role, ...bundle };
}
