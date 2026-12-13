"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/data";
import { supabaseService } from "@/lib/supabase/server";
import { createClinic } from "@/lib/clinics";
import type { Result } from "../app/actions";

export async function startClinic(_: Result, f: FormData): Promise<Result> {
  if (process.env.SELF_SERVE !== "true") return { error: "Înscrierea online nu e deschisă încă." };
  const ctx = await requireUser();
  if (ctx.members.length) redirect("/app");
  const name = String(f.get("name") ?? "").trim();
  if (!name || name.length > 120) return { error: "Scrie numele clinicii." };
  try {
    await createClinic(supabaseService(), { name, ownerEmail: ctx.user.email!, phone: String(f.get("phone") ?? ""), kind: String(f.get("kind") ?? ""), onboarding: "self_serve", demo: f.get("demo") === "on" });
  } catch (e) {
    console.error(e);
    return { error: "Nu am putut crea clinica. Încearcă din nou." };
  }
  redirect("/app/clinica?tab=echipa");
}
