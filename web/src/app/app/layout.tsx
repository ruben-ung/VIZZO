import type { Metadata } from "next";
import { requireClinic } from "@/lib/data";
import { Logo } from "@/components/Logo";
import { switchClinic } from "./actions";
import { Nav } from "./Nav";
import s from "./app.module.css";

export const metadata: Metadata = { title: { default: "Panou", template: "%s · Vizzo" }, robots: { index: false } };

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const c = await requireClinic();
  const { count } = await c.db.from("callbacks").select("id", { count: "exact", head: true }).eq("clinic_id", c.clinic.id).eq("status", "new");
  return (
    <div className={s.shell}>
      <aside className={s.rail}>
        <div className={s.brand}><Logo href="/app" light /></div>
        {c.members.length > 1 ? (
          <form action={switchClinic} className={s.switch}>
            <label className="sr-only" htmlFor="clinic">Clinica</label>
            <select id="clinic" name="clinic" defaultValue={c.clinic.id} className={s.select}>
              {c.members.map((m) => <option key={m.clinic_id} value={m.clinic_id}>{m.clinics.name}</option>)}
            </select>
            <button className={s.switchBtn}>Schimbă</button>
          </form>
        ) : (
          <p className={s.clinicName}>{c.clinic.name}</p>
        )}
        <Nav callbacks={count ?? 0} owner={c.role === "owner"} admin={c.isAdmin} />
        <div className={s.me}>
          <span>{c.user.email}</span>
          <form action="/auth/logout" method="post"><button className={s.logout}>Ieși din cont</button></form>
        </div>
      </aside>
      <div className={s.main}>
        {c.clinic.status === "past_due" && <p className={`notice notice-warn ${s.banner}`}>Plata abonamentului nu a trecut. <a href="/app/abonament">Actualizează cardul</a> ca asistentul să rămână activ.</p>}
        {c.clinic.status === "paused" && <p className={`notice notice-err ${s.banner}`}>Asistentul e oprit pentru această clinică. Contactează-ne la <a href="mailto:contact@vizzo.ro">contact@vizzo.ro</a>.</p>}
        {children}
      </div>
    </div>
  );
}
