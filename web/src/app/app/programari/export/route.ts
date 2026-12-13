import { requireClinic } from "@/lib/data";

// Export CSV al programărilor (Excel deschide direct; BOM pentru diacritice).
export async function GET() {
  const c = await requireClinic();
  const { data } = await c.db.from("appointments").select("*").eq("clinic_id", c.clinic.id).order("starts_at", { ascending: false }).limit(10000);
  const name = (id: string) => c.staff.find((m) => m.id === id)?.name ?? "";
  const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [["Data și ora", "Pacient", "Telefon", "Serviciu", "Medic", "Stare", "Sursă", "Observații"],
    ...(data ?? []).map((r) => [r.starts_at, r.patient_name, r.patient_phone, r.service, name(r.staff_id), r.status, r.source, r.notes])];
  const csv = "﻿" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="programari-${c.clinic.slug}.csv"` } });
}
