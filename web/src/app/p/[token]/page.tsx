import { notFound } from "next/navigation";
import { supabaseService } from "@/lib/supabase/server";
import { clinicNow, stamp } from "@/lib/scheduling";
import { Logo } from "@/components/Logo";
import { cancelByPatient } from "./actions";
import s from "../../login/login.module.css";

export const metadata = { title: "Programarea mea", robots: { index: false } };

// Pagina pacientului: vede programarea și o poate anula. Accesul e doar prin tokenul secret din link.
export default async function Manage({ params, searchParams }: PageProps<"/p/[token]">) {
  const { token } = await params;
  const { anulat } = await searchParams;
  if (!/^[a-f0-9]{36}$/.test(token)) notFound();
  const db = supabaseService();
  const { data: a } = await db.from("appointments").select("starts_at, service, status, patient_name, clinic_id, staff_id, location_id").eq("manage_token", token).maybeSingle();
  if (!a) notFound();
  const [{ data: clinic }, { data: doc }, { data: loc }] = await Promise.all([
    db.from("clinics").select("name, phone").eq("id", a.clinic_id).single(),
    db.from("staff").select("name").eq("id", a.staff_id).maybeSingle(),
    a.location_id ? db.from("locations").select("name, address").eq("id", a.location_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const past = a.starts_at <= stamp(clinicNow());
  const [d, t] = a.starts_at.split(" ");
  return (
    <main className={s.page}>
      <div className={s.card}>
        <Logo />
        <h1 className={s.title}>{a.status === "cancelled" ? "Programare anulată" : "Programarea dumneavoastră"}</h1>
        {anulat && <p className="notice notice-ok" role="status">Am anulat programarea și am anunțat clinica. Mulțumim că ne-ați spus.</p>}
        <dl style={{ display: "grid", gap: 8, margin: 0 }}>
          <div><dt className={s.lead}>Clinica</dt><dd style={{ margin: 0, fontWeight: 600 }}>{clinic?.name}</dd></div>
          <div><dt className={s.lead}>Când</dt><dd style={{ margin: 0, fontWeight: 600 }} className="num">{d.split("-").reverse().join(".")}, ora {t}</dd></div>
          {doc && <div><dt className={s.lead}>Medic</dt><dd style={{ margin: 0 }}>{doc.name}</dd></div>}
          <div><dt className={s.lead}>Serviciu</dt><dd style={{ margin: 0 }}>{a.service}</dd></div>
          {loc && <div><dt className={s.lead}>Unde</dt><dd style={{ margin: 0 }}>{loc.name}, {loc.address}</dd></div>}
        </dl>
        {a.status === "active" && !past && (
          <form action={cancelByPatient}>
            <input type="hidden" name="token" value={token} />
            <button className="btn btn-ghost" style={{ width: "100%" }}>Anulează programarea</button>
          </form>
        )}
        <p className={s.lead}>Vreți altă oră? Sunați la <a href={`tel:${clinic?.phone?.replace(/\s/g, "")}`}>{clinic?.phone}</a>.</p>
      </div>
    </main>
  );
}
