import type { SupabaseClient } from "@supabase/supabase-js";
import { loadBundle } from "./data";
import { clinicNow, freeSlots } from "./scheduling";
export { whenLabel } from "./scheduling";

export type DirectoryEntry = {
  slug: string; name: string; kind: string; city: string; address: string; tagline: string;
  next: { at: string; doctor: string } | null; services: number;
};

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Clinicile care apar la pacienți (listed), filtrate, cu prima oră liberă. */
// shortcut: încarcă fiecare clinică separat; peste ~50 de clinici listate -> o interogare SQL cu orele libere precalculate.
export async function loadDirectory(db: SupabaseClient, f: { city?: string; kind?: string; q?: string }) {
  const { data, error } = await db.from("clinics").select("slug, city, kind").eq("listed", true).neq("status", "paused");
  if (error) throw error;
  const all = data ?? [];
  const cities = [...new Set(all.map((c) => c.city).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ro"));
  const kinds = [...new Set(all.map((c) => c.kind).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ro"));
  const now = clinicNow();
  const entries: DirectoryEntry[] = [];
  for (const row of all) {
    if (f.city && row.city !== f.city) continue;
    if (f.kind && row.kind !== f.kind) continue;
    const b = await loadBundle(db, { slug: row.slug });
    if (!b) continue;
    if (f.q) {
      const hay = norm([b.clinic.name, b.clinic.kind, ...b.services.map((s) => s.name), ...b.staff.map((s) => s.name), ...b.locations.map((l) => l.address)].join(" "));
      if (!norm(f.q).split(/\s+/).every((w) => hay.includes(w))) continue;
    }
    const slot = freeSlots(b.clinic, b.staff, b.booked, b.timeOff, now, b.clinic.booking_days)[0];
    entries.push({
      slug: b.clinic.slug, name: b.clinic.name, kind: b.clinic.kind, city: b.clinic.city, tagline: b.clinic.tagline,
      address: b.locations[0]?.address ?? "", services: b.services.length,
      next: slot ? { at: slot.starts_at, doctor: b.staff.find((m) => m.id === slot.staff_id)?.name ?? "" } : null,
    });
  }
  // Clinicile cu ore libere mai devreme apar primele.
  entries.sort((a, b) => (a.next?.at ?? "9999").localeCompare(b.next?.at ?? "9999"));
  return { entries, cities, kinds, total: all.length };
}

