import Link from "next/link";
import { requireClinic } from "@/lib/data";
import { clinicNow, DAY_KEYS, DAY_NAMES, freeSlots, parseRange, phoneKey, ymd } from "@/lib/scheduling";
import { Agenda, PrintButton, type Cell, type Appt } from "./Agenda";
import s from "./app.module.css";
import a from "./agenda.module.css";

export const metadata = { title: "Azi" };

const MONTHS = ["ianuarie", "februarie", "martie", "aprilie", "mai", "iunie", "iulie", "august", "septembrie", "octombrie", "noiembrie", "decembrie"];
const pad = (n: number) => String(n).padStart(2, "0");
const shift = (day: string, n: number) => { const d = new Date(day + "T12:00Z"); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };

export default async function Today({ searchParams }: PageProps<"/app">) {
  const c = await requireClinic();
  const now = clinicNow();
  const sp = await searchParams;
  const day = typeof sp.zi === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.zi) ? sp.zi : ymd(now);
  const loc = typeof sp.loc === "string" ? sp.loc : "";
  const date = new Date(day + "T12:00Z");
  const dayKey = DAY_KEYS[date.getUTCDay()];

  const { data: rows } = await c.db.from("appointments").select("*").eq("clinic_id", c.clinic.id).like("starts_at", `${day}%`).order("starts_at");
  const appts = (rows ?? []) as Appt[];
  const staff = c.staff.filter((m) => m.active && (!loc || m.location_id === loc));
  const off = new Set(c.timeOff.filter((t) => t.from_day <= day && day <= t.to_day).map((t) => t.staff_id));

  // Rândurile orarului: de la primul început până la ultimul sfârșit de program din ziua asta.
  const ranges = staff.map((m) => parseRange(m.hours[dayKey])).filter((r): r is [number, number] => !!r);
  const startMin = Math.min(...ranges.map((r) => r[0]), ...appts.map((x) => toMin(x.starts_at)));
  const endMin = Math.max(...ranges.map((r) => r[1]), ...appts.map((x) => toMin(x.starts_at) + c.clinic.slot_minutes));
  const times: string[] = [];
  if (Number.isFinite(startMin)) for (let m = startMin; m < endMin; m += c.clinic.slot_minutes) times.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);

  const nowStamp = `${ymd(now)} ${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}`;
  const grid: Cell[][] = times.map((t) => staff.map((m) => {
    const at = `${day} ${t}`;
    const appt = appts.find((x) => x.staff_id === m.id && x.starts_at === at && x.status !== "cancelled");
    if (appt) return { kind: "appt", at, staffId: m.id, appt };
    const r = parseRange(m.hours[dayKey]);
    const min = toMin(at);
    const open = !!r && min >= r[0] && min + c.clinic.slot_minutes <= r[1] && !off.has(m.id);
    return { kind: open ? (at < nowStamp ? "past" : "free") : "closed", at, staffId: m.id };
  }));

  const active = appts.filter((x) => x.status !== "cancelled");
  const fromChat = active.filter((x) => x.source === "chat").length;
  const cancelled = appts.filter((x) => x.status === "cancelled");

  // Istoricul pacienților din ziua asta (după telefon): vizite și neprezentări.
  const keys = [...new Set(active.map((x) => phoneKey(x.patient_phone)))].filter(Boolean);
  // shortcut: citim vizitele încheiate ale clinicii și comparăm telefoanele normalizate; la zeci de mii de programări -> coloană phone_key indexată.
  const { data: past } = keys.length
    ? await c.db.from("appointments").select("patient_phone, status").eq("clinic_id", c.clinic.id).in("status", ["done", "no_show"]).limit(20000)
    : { data: [] };
  const history: Record<string, { visits: number; noShows: number }> = {};
  for (const r of past ?? []) {
    const k = phoneKey(r.patient_phone);
    if (!keys.includes(k)) continue;
    const h = (history[k] ??= { visits: 0, noShows: 0 });
    if (r.status === "done") h.visits++;
    if (r.status === "no_show") h.noShows++;
  }
  const moveSlots = freeSlots(c.clinic, c.staff, c.booked, c.timeOff, now, c.clinic.booking_days).slice(0, 400);
  const label = `${DAY_NAMES[date.getUTCDay()]}, ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
  const q = (d: string) => `?zi=${d}${loc ? `&loc=${loc}` : ""}`;

  return (
    <>
      <header className={s.head}>
        <div>
          <h1 className={s.title}>{day === ymd(now) ? "Azi" : label[0].toUpperCase() + label.slice(1)}</h1>
          <p className={s.sub}>
            {day === ymd(now) && <>{label[0].toUpperCase() + label.slice(1)} · </>}
            <span className="num">{active.length}</span> {active.length === 1 ? "programare" : "programări"}
            {fromChat > 0 && <>, <span className="num">{fromChat}</span> făcute de asistent</>}
          </p>
        </div>
        <div className={s.row}>
          {c.locations.length > 1 && (
            <nav aria-label="Locație" className={a.seg}>
              <Link href={`?zi=${day}`} aria-current={!loc ? "true" : undefined}>Toate</Link>
              {c.locations.map((l) => <Link key={l.id} href={`?zi=${day}&loc=${l.id}`} aria-current={loc === l.id ? "true" : undefined}>{l.name}</Link>)}
            </nav>
          )}
          {staff.length > 0 && times.length > 0 && <PrintButton />}
          <nav aria-label="Ziua" className={a.seg}>
            <Link href={q(shift(day, -1))} aria-label="Ziua anterioară">←</Link>
            <Link href={q(ymd(now))} aria-current={day === ymd(now) ? "true" : undefined}>Azi</Link>
            <Link href={q(shift(day, 1))} aria-label="Ziua următoare">→</Link>
          </nav>
        </div>
      </header>

      {staff.length === 0 ? (
        <div className={`${s.panel} ${s.empty}`}>
          <strong>Nu există încă medici în program</strong>
          <p>Adaugă echipa și programul fiecăruia, iar orarul zilei apare aici.</p>
          <Link className="btn btn-primary" href="/app/clinica?tab=echipa">Adaugă un medic</Link>
        </div>
      ) : times.length === 0 ? (
        <div className={`${s.panel} ${s.empty}`}>
          <strong>Clinica e închisă în această zi</strong>
          <p>Niciun medic nu are program {DAY_NAMES[date.getUTCDay()]}. <Link href={q(shift(day, 1))}>Vezi ziua următoare</Link></p>
        </div>
      ) : (
        <Agenda
          staff={staff.map((m) => ({ id: m.id, name: m.name, role: m.role, off: off.has(m.id), location: c.locations.find((l) => l.id === m.location_id)?.name ?? "" }))}
          times={times}
          grid={grid}
          services={c.services.map((x) => x.name)}
          nowRow={day === ymd(now) ? times.findLastIndex((t) => `${day} ${t}` <= nowStamp) : -1}
          history={history}
          moveSlots={moveSlots.map((x) => ({ staffId: x.staff_id, at: x.starts_at, doctor: c.staff.find((m) => m.id === x.staff_id)?.name ?? "" }))}
        />
      )}

      {cancelled.length > 0 && (
        <details className={a.cancelled}>
          <summary>{cancelled.length} {cancelled.length === 1 ? "programare anulată" : "programări anulate"} în această zi</summary>
          <ul>{cancelled.map((x) => <li key={x.id}><span className="num">{x.starts_at.slice(11)}</span> {x.patient_name} · {x.service}</li>)}</ul>
        </details>
      )}
    </>
  );
}

function toMin(stamp: string) {
  const [h, m] = stamp.slice(11).split(":").map(Number);
  return h * 60 + m;
}
