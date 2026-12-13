"use server";
import { supabaseService } from "@/lib/supabase/server";
import { phoneOk } from "@/lib/scheduling";
import type { Result } from "../app/actions";

export async function requestDemo(_: Result, f: FormData): Promise<Result> {
  if (String(f.get("website") ?? "")) return { ok: "Mulțumim!" }; // capcană pentru roboți: câmp ascuns
  const v = (k: string, max = 120) => String(f.get(k) ?? "").trim().slice(0, max);
  const lead = { clinic_name: v("clinic"), person: v("person"), phone: v("phone", 30), email: v("email"), city: v("city"), message: v("message", 1000) };
  if (!lead.clinic_name || !lead.person) return { error: "Completează numele clinicii și numele tău." };
  if (!phoneOk(lead.phone)) return { error: "Numărul de telefon nu pare corect (ex. 0722 123 456)." };
  const { error } = await supabaseService().from("leads").insert(lead);
  if (error) return { error: "Nu am putut trimite cererea. Scrie-ne la contact@vizzo.ro." };
  return { ok: "Mulțumim! Te sunăm în cel mult o zi lucrătoare ca să stabilim demonstrația." };
}
