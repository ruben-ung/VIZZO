import { requireClinic } from "@/lib/data";
import { clinicNow, daysAgoIso, ymd } from "@/lib/scheduling";
import s from "../app.module.css";
import r from "./rap.module.css";

export const metadata = { title: "Rapoarte" };
const DAYS = 30;

/** Ora României pentru un timestamp: [ziua săptămânii, ora]. */
function local(iso: string) {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Bucharest", weekday: "short", hour: "2-digit", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(new Date(iso)).reduce<Record<string, string>>((o, x) => ((o[x.type] = x.value), o), {});
  return { day: `${p.year}-${p.month}-${p.day}`, weekday: p.weekday, hour: +p.hour };
}

export default async function Reports() {
  const c = await requireClinic();
  const since = daysAgoIso(DAYS);
  const [{ data: appts }, { data: convs }] = await Promise.all([
    c.db.from("appointments").select("source, created_at, status").eq("clinic_id", c.clinic.id).gte("created_at", since),
    c.db.from("conversations").select("outcome").eq("clinic_id", c.clinic.id).gte("created_at", since),
  ]);
  const list = appts ?? [];
  const chat = list.filter((a) => a.source === "chat");
  // „În afara programului”: seara după 19, dimineața înainte de 8 sau duminica, când recepția nu răspunde.
  const afterHours = chat.filter((a) => { const t = local(a.created_at); return t.hour < 8 || t.hour >= 19 || t.weekday === "Sun"; }).length;
  const conversations = convs?.length ?? 0;
  const booked = convs?.filter((x) => x.outcome === "booked").length ?? 0;

  const today = clinicNow();
  const days = Array.from({ length: DAYS }, (_, i) => ymd(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - (DAYS - 1 - i)))));
  const per = days.map((d) => ({
    d,
    chat: chat.filter((a) => local(a.created_at).day === d).length,
    rec: list.filter((a) => a.source !== "chat" && local(a.created_at).day === d).length,
  }));
  const max = Math.max(1, ...per.map((x) => x.chat + x.rec));
  const fmt = (d: string) => `${d.slice(8)}.${d.slice(5, 7)}`;

  return (
    <>
      <header className={s.head}>
        <div>
          <h1 className={s.title}>Rapoarte</h1>
          <p className={s.sub}>Ultimele {DAYS} de zile. Câte programări vin din asistent și câte ar fi fost pierdute în afara programului.</p>
        </div>
      </header>

      <dl className={r.stats}>
        <div><dt>Programări făcute de asistent</dt><dd className="num">{chat.length}</dd></div>
        <div><dt>Dintre ele, în afara programului</dt><dd className="num">{afterHours}</dd><small>seara, dimineața devreme sau duminica</small></div>
        <div><dt>Conversații cu pacienți</dt><dd className="num">{conversations}</dd></div>
        <div><dt>Conversații încheiate cu programare</dt><dd className="num">{conversations ? Math.round((booked / conversations) * 100) : 0}%</dd></div>
      </dl>

      <section className={`${s.panel} ${s.panelPad}`} aria-labelledby="chart-title">
        <div className={r.chartHead}>
          <h2 id="chart-title" className={s.h2} style={{ margin: 0 }}>Programări noi pe zi</h2>
          <ul className={r.legend}>
            <li><span style={{ background: "var(--series-1)" }} />Asistent</li>
            <li><span style={{ background: "var(--series-2)" }} />Recepție</li>
          </ul>
        </div>
        {list.length === 0 ? (
          <p className={s.muted} style={{ padding: "var(--s-7) 0", textAlign: "center" }}>Încă nu sunt programări în ultimele {DAYS} de zile.</p>
        ) : (
          <div className={r.chart} role="img" aria-label={`Grafic: ${chat.length} programări din asistent și ${list.length - chat.length} de la recepție în ultimele ${DAYS} de zile. Detaliile sunt în tabelul de mai jos.`}>
            <div className={r.axis} aria-hidden="true"><span className="num">{max}</span><span className="num">0</span></div>
            <div className={r.bars}>
              {per.map((x) => (
                <div key={x.d} className={r.col} tabIndex={0} aria-label={`${fmt(x.d)}: ${x.chat} asistent, ${x.rec} recepție`}>
                  {x.rec > 0 && <span className={r.bar} style={{ height: `${(x.rec / max) * 100}%`, background: "var(--series-2)" }} />}
                  {x.chat > 0 && <span className={r.bar} style={{ height: `${(x.chat / max) * 100}%`, background: "var(--series-1)" }} />}
                  <span className={r.tip} role="tooltip"><strong className="num">{fmt(x.d)}</strong><span>Asistent <b className="num">{x.chat}</b></span><span>Recepție <b className="num">{x.rec}</b></span></span>
                </div>
              ))}
            </div>
            <div className={r.xlab} aria-hidden="true"><span className="num">{fmt(days[0])}</span><span className="num">{fmt(days[DAYS - 1])}</span></div>
          </div>
        )}
        <details className={r.table}>
          <summary>Vezi ca tabel</summary>
          <table className={s.table}>
            <thead><tr><th>Ziua</th><th>Asistent</th><th>Recepție</th></tr></thead>
            <tbody>{per.filter((x) => x.chat + x.rec > 0).map((x) => <tr key={x.d}><td className="num">{fmt(x.d)}</td><td className="num">{x.chat}</td><td className="num">{x.rec}</td></tr>)}</tbody>
          </table>
        </details>
      </section>
    </>
  );
}
