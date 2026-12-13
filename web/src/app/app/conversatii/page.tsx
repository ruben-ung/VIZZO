import { requireClinic } from "@/lib/data";
import s from "../app.module.css";
import c2 from "./conv.module.css";

export const metadata = { title: "Conversații" };
const OUT: Record<string, [string, string]> = { booked: ["Programare", s.pillAccent], callback: ["De sunat", s.pillWarn], info: ["Informații", ""] };
const when = (iso: string) => new Date(iso).toLocaleString("ro-RO", { timeZone: "Europe/Bucharest", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function Conversations({ searchParams }: PageProps<"/app/conversatii">) {
  const c = await requireClinic();
  const { rezultat } = await searchParams;
  let q = c.db.from("conversations").select("*").eq("clinic_id", c.clinic.id).order("updated_at", { ascending: false }).limit(100);
  if (typeof rezultat === "string" && OUT[rezultat]) q = q.eq("outcome", rezultat);
  const { data } = await q;
  const rows = (data ?? []) as { id: string; messages: { role: string; content: string }[]; outcome: string; updated_at: string }[];
  return (
    <>
      <header className={s.head}>
        <div>
          <h1 className={s.title}>Conversații</h1>
          <p className={s.sub}>Ce au întrebat pacienții și ce a răspuns asistentul. Bun pentru a vedea ce lipsește din datele clinicii.</p>
        </div>
        <nav className={s.row} aria-label="Filtru">
          {[["", "Toate"], ["booked", "Cu programare"], ["callback", "De sunat"], ["info", "Doar informații"]].map(([k, l]) => (
            <a key={k} href={k ? `?rezultat=${k}` : "?"} className={`btn btn-sm ${(rezultat ?? "") === k ? "btn-primary" : "btn-quiet"}`}>{l}</a>
          ))}
        </nav>
      </header>
      {rows.length === 0 ? (
        <div className={`${s.panel} ${s.empty}`}><strong>Nicio conversație încă</strong><p>Pune asistentul pe site din „Pune pe site”, iar discuțiile pacienților apar aici.</p></div>
      ) : (
        <ul className={c2.list}>
          {rows.map((r) => {
            const first = r.messages.find((m) => m.role === "user")?.content ?? "";
            return (
              <li key={r.id}>
                <details className={c2.item}>
                  <summary>
                    <span className={c2.when}>{when(r.updated_at)}</span>
                    <span className={c2.first}>{first}</span>
                    <span className={`${s.pill} ${OUT[r.outcome]?.[1] ?? ""}`}>{OUT[r.outcome]?.[0] ?? r.outcome}</span>
                  </summary>
                  <div className={c2.log}>
                    {r.messages.map((m, i) => <p key={i} data-role={m.role}>{m.content}</p>)}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
