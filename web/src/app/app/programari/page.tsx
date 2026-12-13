import Link from "next/link";
import { requireClinic } from "@/lib/data";
import { clinicNow, freeSlots, ymd } from "@/lib/scheduling";
import { AddBooking, RowActions } from "./parts";
import s from "../app.module.css";

export const metadata = { title: "Programări" };
const STATUS: Record<string, [string, string]> = {
  active: ["Programat", s.pillAccent], done: ["A venit", ""], no_show: ["Nu a venit", s.pillWarn], cancelled: ["Anulat", s.pillDanger],
};

export default async function Bookings({ searchParams }: PageProps<"/app/programari">) {
  const c = await requireClinic();
  const sp = await searchParams;
  const view = sp.vezi === "trecute" ? "trecute" : "viitoare";
  const qText = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const doc = typeof sp.medic === "string" ? sp.medic : "";
  const today = ymd(clinicNow());

  let query = c.db.from("appointments").select("*").eq("clinic_id", c.clinic.id);
  query = view === "viitoare" ? query.gte("starts_at", today).order("starts_at") : query.lt("starts_at", today).order("starts_at", { ascending: false });
  if (doc) query = query.eq("staff_id", doc);
  if (qText) query = query.or(`patient_name.ilike.%${qText.replace(/[%,()]/g, "")}%,patient_phone.ilike.%${qText.replace(/[%,()]/g, "")}%`);
  const { data } = await query.limit(300);
  const rows = data ?? [];
  const name = (id: string) => c.staff.find((m) => m.id === id)?.name ?? "—";
  const slots = freeSlots(c.clinic, c.staff, c.booked, c.timeOff, clinicNow(), Math.max(c.clinic.booking_days, 30));

  return (
    <>
      <header className={s.head}>
        <div>
          <h1 className={s.title}>Programări</h1>
          <p className={s.sub}>Toate programările, din chat și de la recepție. Caută după nume sau telefon.</p>
        </div>
        <AddBooking staff={c.staff.filter((m) => m.active).map((m) => ({ id: m.id, name: m.name }))} slots={slots} services={c.services.map((x) => x.name)} />
      </header>

      <form className={s.row} style={{ marginBottom: "var(--s-4)" }}>
        <input type="hidden" name="vezi" value={view} />
        <label className="sr-only" htmlFor="q">Caută</label>
        <input id="q" name="q" defaultValue={qText} className="input" placeholder="Nume sau telefon" style={{ maxWidth: 280 }} />
        <label className="sr-only" htmlFor="medic">Medic</label>
        <select id="medic" name="medic" defaultValue={doc} className="input" style={{ maxWidth: 240 }}>
          <option value="">Toți medicii</option>
          {c.staff.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <button className="btn btn-ghost">Filtrează</button>
        <span style={{ marginLeft: "auto" }} className={s.row}>
          <Link href="?vezi=viitoare" className={`btn btn-sm ${view === "viitoare" ? "btn-primary" : "btn-quiet"}`}>Viitoare</Link>
          <Link href="?vezi=trecute" className={`btn btn-sm ${view === "trecute" ? "btn-primary" : "btn-quiet"}`}>Trecute</Link>
          <a href="/app/programari/export" className="btn btn-sm btn-ghost" download>Export CSV</a>
        </span>
      </form>

      <div className={s.panel}>
        {rows.length === 0 ? (
          <div className={s.empty}>
            <strong>{qText || doc ? "Nicio programare găsită" : view === "viitoare" ? "Nicio programare viitoare încă" : "Nicio programare trecută"}</strong>
            <p>{qText || doc ? "Încearcă alt nume sau scoate filtrul de medic." : "Programările făcute de asistent sau de recepție apar aici."}</p>
          </div>
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead><tr><th>Când</th><th>Pacient</th><th>Serviciu</th><th>Medic</th><th>Sursă</th><th>Stare</th><th><span className="sr-only">Acțiuni</span></th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="num" style={{ whiteSpace: "nowrap" }}>{r.starts_at.slice(8, 10)}.{r.starts_at.slice(5, 7)} · {r.starts_at.slice(11)}</td>
                    <td><strong style={{ fontWeight: 600 }}>{r.patient_name}</strong><br /><a className={`${s.muted} num`} href={`tel:${r.patient_phone.replace(/\s/g, "")}`}>{r.patient_phone}</a></td>
                    <td>{r.service}</td>
                    <td>{name(r.staff_id)}</td>
                    <td>{r.source === "chat" ? <span className={`${s.pill} ${s.pillAccent}`}>Asistent</span> : r.source === "site" ? <span className={`${s.pill} ${s.pillAccent}`}>Online</span> : <span className={s.pill}>Recepție</span>}</td>
                    <td><span className={`${s.pill} ${STATUS[r.status][1]}`}>{STATUS[r.status][0]}</span></td>
                    <td><RowActions id={r.id} status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
