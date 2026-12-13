"use server";
// Programare directă de pe pagina publică a clinicii (fără chat). Granița de încredere: totul se validează aici.
import { supabaseService } from "@/lib/supabase/server";
import { loadBundle } from "@/lib/data";
import { notifyClinic } from "@/lib/notify";
import { clinicNow, freeSlots, phoneOk, textOk } from "@/lib/scheduling";

export type BookState =
  | { ok: true; at: string; doctor: string; location: string; service: string; token: string }
  | { ok?: false; error: string }
  | null;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

// shortcut: fără limită de cereri per IP; la abuz -> Vercel Firewall sau Upstash rate limit.
export async function bookOnline(_: BookState, f: FormData): Promise<BookState> {
  if (str(f, "website")) return { error: "Cererea nu a putut fi trimisă." }; // capcană pentru roboți
  const slug = str(f, "clinic");
  if (!/^[a-z0-9-]{2,50}$/.test(slug)) return { error: "Clinică necunoscută." };
  const name = str(f, "name"), phone = str(f, "phone"), service = str(f, "service") || "Consultație";
  if (!textOk(name, 80)) return { error: "Scrieți numele dumneavoastră." };
  if (!phoneOk(phone)) return { error: "Numărul de telefon nu pare corect (ex. 0722 123 456)." };
  if (f.get("consent") !== "on") return { error: "Bifați acordul pentru folosirea datelor la programare." };

  const db = supabaseService();
  const b = await loadBundle(db, { slug });
  if (!b || b.clinic.status === "paused") return { error: "Clinica nu primește programări online acum." };
  const [staffId, at] = str(f, "slot").split("|");
  const slot = freeSlots(b.clinic, b.staff, b.booked, b.timeOff, clinicNow(), b.clinic.booking_days)
    .find((s) => s.staff_id === staffId && s.starts_at === at);
  if (!slot) return { error: "Ora aleasă tocmai s-a ocupat. Alegeți altă oră." };
  if (!b.services.some((s) => s.name === service) && service !== "Consultație") return { error: "Alegeți serviciul din listă." };

  const { data, error } = await db.from("appointments").insert({
    clinic_id: b.clinic.id, staff_id: slot.staff_id, location_id: slot.location_id, starts_at: slot.starts_at,
    service, patient_name: name, patient_phone: phone, source: "site",
  }).select("manage_token").single();
  if (error?.code === "23505") return { error: "Ora aleasă tocmai s-a ocupat. Alegeți altă oră." };
  if (error) return { error: "Nu am putut salva programarea. Încercați din nou sau sunați la clinică." };

  const doctor = b.staff.find((m) => m.id === slot.staff_id)?.name ?? "";
  const loc = b.locations.find((l) => l.id === slot.location_id);
  await notifyClinic(b.clinic.email, `Programare nouă online: ${slot.starts_at}, ${doctor}`,
    `Un pacient s-a programat de pe pagina clinicii.\n\nPacient: ${name}\nTelefon: ${phone}\nServiciu: ${service}\nCând: ${slot.starts_at}\nMedic: ${doctor}\n\nO vedeți în panou: ${process.env.NEXT_PUBLIC_SITE_URL}/app`);
  return { ok: true, at: slot.starts_at, doctor, location: loc ? `${loc.name}, ${loc.address}` : "", service, token: data.manage_token };
}
