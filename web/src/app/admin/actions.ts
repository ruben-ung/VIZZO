"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/data";
import { supabaseService } from "@/lib/supabase/server";
import { createClinic } from "@/lib/clinics";
import type { Result } from "../app/actions";

async function admin() {
  const ctx = await requireUser();
  if (!ctx.isAdmin) redirect("/app");
  return supabaseService();
}

export async function adminCreateClinic(_: Result, f: FormData): Promise<Result> {
  const db = await admin();
  const name = String(f.get("name") ?? "").trim(), email = String(f.get("email") ?? "").trim();
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Completează numele clinicii și un email valid pentru administrator." };
  try {
    const c = await createClinic(db, { name, ownerEmail: email, phone: String(f.get("phone") ?? ""), city: String(f.get("city") ?? "").trim(), onboarding: "contract", demo: f.get("demo") === "on" });
    revalidatePath("/admin");
    return { ok: `Clinica a fost creată (vizzo.ro/c/${c.slug}). ${email} poate intra pe /login.` };
  } catch (e) {
    console.error(e);
    return { error: "Nu am putut crea clinica." };
  }
}

export async function adminSetStatus(f: FormData) {
  const db = await admin();
  const status = String(f.get("status"));
  if (!["trial", "active", "past_due", "paused"].includes(status)) return;
  await db.from("clinics").update({ status }).eq("id", String(f.get("id")));
  revalidatePath("/admin");
}

export async function adminOpenClinic(f: FormData) {
  await admin();
  (await cookies()).set("clinica", String(f.get("id")), { path: "/", httpOnly: true, sameSite: "lax" });
  redirect("/app");
}

export async function adminLeadStatus(f: FormData) {
  const db = await admin();
  const status = String(f.get("status"));
  if (!["new", "contacted", "won", "lost"].includes(status)) return;
  await db.from("leads").update({ status }).eq("id", String(f.get("id")));
  revalidatePath("/admin");
}
