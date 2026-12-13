import { requireClinic } from "@/lib/data";
import { setCallbackStatus } from "../actions";
import s from "../app.module.css";

export const metadata = { title: "De sunat înapoi" };
const when = (iso: string) => new Date(iso).toLocaleString("ro-RO", { timeZone: "Europe/Bucharest", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function Callbacks() {
  const c = await requireClinic();
  const { data } = await c.db.from("callbacks").select("*").eq("clinic_id", c.clinic.id).order("status").order("created_at", { ascending: false }).limit(200);
  const rows = data ?? [];
  const open = rows.filter((r) => r.status === "new");
  return (
    <>
      <header className={s.head}>
        <div>
          <h1 className={s.title}>De sunat înapoi</h1>
          <p className={s.sub}>Pacienți care au cerut să vorbească cu un om. Bifează după ce i-ai sunat.</p>
        </div>
      </header>
      <div className={s.panel}>
        {rows.length === 0 ? (
          <div className={s.empty}><strong>Nimeni nu așteaptă un telefon</strong><p>Când asistentul nu știe un răspuns sau pacientul vrea un om, cererea apare aici.</p></div>
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead><tr><th>Primit</th><th>Telefon</th><th>Motiv</th><th><span className="sr-only">Stare</span></th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} style={r.status === "done" ? { color: "var(--ink-2)" } : undefined}>
                    <td className="num" style={{ whiteSpace: "nowrap" }}>{when(r.created_at)}</td>
                    <td className="num">{r.phone ? <a href={`tel:${r.phone.replace(/\s/g, "")}`}>{r.phone}</a> : "—"}</td>
                    <td>{r.reason || "—"}</td>
                    <td style={{ textAlign: "right" }}>
                      <form action={setCallbackStatus}>
                        <input type="hidden" name="id" value={r.id} />
                        {r.status === "new"
                          ? <button name="status" value="done" className="btn btn-sm btn-accent">Am sunat</button>
                          : <button name="status" value="new" className="btn btn-sm btn-quiet">Rezolvat · redeschide</button>}
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {open.length === 0 && rows.length > 0 && <p className={s.muted} style={{ marginTop: "var(--s-4)" }}>Toate cererile sunt rezolvate.</p>}
    </>
  );
}
