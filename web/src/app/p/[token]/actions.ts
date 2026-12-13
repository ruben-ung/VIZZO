"use server";
import { redirect } from "next/navigation";
import { supabaseService } from "@/lib/supabase/server";
import { clinicNow, stamp } from "@/lib/scheduling";

export async function cancelByPatient(f: FormData) {
  const token = String(f.get("token") ?? "");
  if (!/^[a-f0-9]{36}$/.test(token)) return;
  await supabaseService().from("appointments").update({ status: "cancelled" })
    .eq("manage_token", token).eq("status", "active").gt("starts_at", stamp(clinicNow()));
  redirect(`/p/${token}?anulat=1`);
}
