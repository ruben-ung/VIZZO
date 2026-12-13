"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createBooking, moveAppointment, setAppointmentStatus, type Result } from "./actions";
import { phoneKey } from "@/lib/scheduling";
import a from "./agenda.module.css";

export type Appt = {
  id: string; staff_id: string; starts_at: string; service: string; patient_name: string; patient_phone: string;
  notes: string; status: "active" | "cancelled" | "done" | "no_show"; source: "chat" | "reception" | "site"; created_at: string;
};
export type Cell =
  | { kind: "appt"; at: string; staffId: string; appt: Appt }
  | { kind: "free" | "past" | "closed"; at: string; staffId: string };
type StaffCol = { id: string; name: string; role: string; off: boolean; location: string };
type History = Record<string, { visits: number; noShows: number }>;
type MoveSlot = { staffId: string; at: string; doctor: string };

const SOURCE = { chat: "Asistent", reception: "Recepție", site: "Online" } as const;
const STATUS = { active: "Programat", done: "A venit", no_show: "Nu a venit", cancelled: "Anulat" } as const;

export function Agenda({ staff, times, grid, services, nowRow, history, moveSlots }: {
  staff: StaffCol[]; times: string[]; grid: Cell[][]; services: string[]; nowRow: number; history: History; moveSlots: MoveSlot[];
}) {
  const [sel, setSel] = useState<Cell | null>(null);
  const close = () => setSel(null);
  const router = useRouter();
  // Programările noi din chat apar singure: reîmprospătăm la un minut, doar cu pagina vizibilă și fără formular deschis.
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === "visible" && !sel) router.refresh(); }, 60_000);
    return () => clearInterval(t);
  }, [router, sel]);
  return (
    <div className={a.wrap} data-open={!!sel}>
      <div className={a.scroller}>
        <table className={a.grid} style={{ ["--cols" as string]: staff.length }}>
          <thead>
            <tr>
              <th scope="col" className={a.corner}><span className="sr-only">Ora</span></th>
              {staff.map((m) => (
                <th scope="col" key={m.id} className={a.colHead}>
                  <strong>{m.name}</strong>
                  <span>{m.off ? "În concediu" : m.location || m.role}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {times.map((t, r) => (
              <tr key={t} data-now={r === nowRow || undefined}>
                <th scope="row" className={`${a.time} num`}>{t}</th>
                {grid[r].map((cell) => (
                  <td key={cell.staffId} className={a.cellTd}>
                    {cell.kind === "appt" ? (
                      <button className={a.appt} data-status={cell.appt.status} data-source={cell.appt.source} aria-pressed={sel?.at === cell.at && sel.staffId === cell.staffId}
                        onClick={() => setSel(cell)}>
                        <strong>{cell.appt.patient_name}</strong>
                        <span>{cell.appt.service}</span>
                        {cell.appt.source === "chat" && <em>Asistent</em>}
                      </button>
                    ) : cell.kind === "free" ? (
                      <button className={a.free} aria-pressed={sel?.at === cell.at && sel.staffId === cell.staffId} onClick={() => setSel(cell)}>
                        <span className="sr-only">Liber {t}, {staff.find((m) => m.id === cell.staffId)?.name}. </span>
                        <span aria-hidden="true">+ Liber</span>
                      </button>
                    ) : (
                      <div className={a[cell.kind]} aria-label={cell.kind === "past" ? "Ora a trecut" : "Închis"} />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {sel && (
        <aside className={a.drawer} aria-label={sel.kind === "appt" ? "Detalii programare" : "Programare nouă"}>
          <button className={a.x} onClick={close} aria-label="Închide">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
          {sel.kind === "appt"
            ? <Details key={sel.appt.id} appt={sel.appt} doctor={staff.find((m) => m.id === sel.staffId)!.name} onDone={close} history={history[phoneKey(sel.appt.patient_phone)]} moveSlots={moveSlots} />
            : <NewBooking key={sel.at + sel.staffId} at={sel.at} staffId={sel.staffId} doctor={staff.find((m) => m.id === sel.staffId)!.name} services={services} onDone={close} />}
        </aside>
      )}
    </div>
  );
}

function NewBooking({ at, staffId, doctor, services, onDone }: { at: string; staffId: string; doctor: string; services: string[]; onDone: () => void }) {
  const [state, action, pending] = useActionState<Result, FormData>(createBooking, null);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => { first.current?.focus(); }, []);
  useEffect(() => { if (state?.ok) onDone(); }, [state, onDone]);
  return (
    <form action={action} className={a.form}>
      <div>
        <h2 className={a.dTitle}>Programare nouă</h2>
        <p className={a.dSub}><span className="num">{at.slice(11)}</span> · {doctor}</p>
      </div>
      <input type="hidden" name="starts_at" value={at} />
      <input type="hidden" name="staff_id" value={staffId} />
      <label className="field"><span>Nume pacient</span><input ref={first} className="input" name="patient_name" required autoComplete="off" /></label>
      <label className="field"><span>Telefon</span><input className="input" name="patient_phone" type="tel" inputMode="tel" required placeholder="07xx xxx xxx" /></label>
      <label className="field"><span>Serviciu</span>
        <input className="input" name="service" list="services" required />
        <datalist id="services">{services.map((x) => <option key={x} value={x} />)}</datalist>
      </label>
      <label className="field"><span>Observații <small>(opțional)</small></span><textarea className="input" name="notes" rows={3} /></label>
      {state?.error && <p className="notice notice-err" role="alert">{state.error}</p>}
      <button className="btn btn-primary" disabled={pending}>{pending ? "Se salvează…" : "Salvează programarea"}</button>
      <p className={a.hint}>Ora dispare imediat din ofertele asistentului.</p>
    </form>
  );
}

function Details({ appt, doctor, onDone, history, moveSlots }: { appt: Appt; doctor: string; onDone: () => void; history?: { visits: number; noShows: number }; moveSlots: MoveSlot[] }) {
  const [state, action, pending] = useActionState<Result, FormData>(setAppointmentStatus, null);
  const [moving, setMoving] = useState(false);
  useEffect(() => { if (state?.ok) onDone(); }, [state, onDone]);
  const btn = (status: Appt["status"], label: string, cls: string) => (
    <button name="status" value={status} className={`btn btn-sm ${cls}`} disabled={pending}>{label}</button>
  );
  return (
    <div className={a.form}>
      <div>
        <p className={a.badges}><span data-status={appt.status}>{STATUS[appt.status]}</span><span>{SOURCE[appt.source]}</span></p>
        <h2 className={a.dTitle}>{appt.patient_name}</h2>
        <p className={a.dSub}><span className="num">{appt.starts_at.slice(11)}</span> · {doctor}</p>
      </div>
      <dl className={a.dl}>
        <div><dt>Serviciu</dt><dd>{appt.service}</dd></div>
        <div><dt>Telefon</dt><dd><a href={`tel:${appt.patient_phone.replace(/\s/g, "")}`} className="num">{appt.patient_phone}</a></dd></div>
        <div><dt>Istoric</dt><dd>{!history || history.visits + history.noShows === 0 ? "Pacient nou" : <>
          <span className="num">{history.visits}</span> {history.visits === 1 ? "vizită" : "vizite"}
          {history.noShows > 0 && <strong className={a.noShow}> · nu a venit de <span className="num">{history.noShows}</span> {history.noShows === 1 ? "dată" : "ori"}</strong>}
        </>}</dd></div>
        {appt.notes && <div><dt>Observații</dt><dd>{appt.notes}</dd></div>}
        <div><dt>Înregistrată</dt><dd className="num">{new Date(appt.created_at).toLocaleString("ro-RO", { timeZone: "Europe/Bucharest", dateStyle: "short", timeStyle: "short" })}</dd></div>
      </dl>
      <form action={action} className={a.actions}>
        <input type="hidden" name="id" value={appt.id} />
        {appt.status === "active" ? (
          <>
            {btn("done", "A venit", "btn-accent")}
            {btn("no_show", "Nu a venit", "btn-ghost")}
            {btn("cancelled", "Anulează programarea", "btn-danger")}
          </>
        ) : btn("active", "Readu la „programat”", "btn-ghost")}
      </form>
      {state?.error && <p className="notice notice-err" role="alert">{state.error}</p>}
      {appt.status === "active" && (moving
        ? <Move id={appt.id} slots={moveSlots} onDone={onDone} onCancel={() => setMoving(false)} />
        : <button className="btn btn-sm btn-quiet" style={{ justifySelf: "start" }} onClick={() => setMoving(true)}>Mută pe altă oră</button>)}
    </div>
  );
}

const DAY_SHORT = ["dum", "lun", "mar", "mie", "joi", "vin", "sâm"];

function Move({ id, slots, onDone, onCancel }: { id: string; slots: MoveSlot[]; onDone: () => void; onCancel: () => void }) {
  const [pick, setPick] = useState("");
  const [state, action, pending] = useActionState<Result, FormData>(moveAppointment, null);
  useEffect(() => { if (state?.ok) onDone(); }, [state, onDone]);
  const [staffId, at] = pick.split("|");
  return (
    <form action={action} className={a.form}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="staff_id" value={staffId ?? ""} />
      <input type="hidden" name="starts_at" value={at ?? ""} />
      <label className="field"><span>Ora nouă</span>
        <select className="input" value={pick} onChange={(e) => setPick(e.target.value)} required>
          <option value="">Alege o oră liberă</option>
          {slots.map((x) => (
            <option key={x.staffId + x.at} value={`${x.staffId}|${x.at}`}>
              {DAY_SHORT[new Date(x.at.slice(0, 10) + "T12:00Z").getUTCDay()]} {x.at.slice(8, 10)}.{x.at.slice(5, 7)}, {x.at.slice(11)} · {x.doctor}
            </option>
          ))}
        </select>
      </label>
      {state?.error && <p className="notice notice-err" role="alert">{state.error}</p>}
      <div className={a.actions}>
        <button className="btn btn-sm btn-primary" disabled={pending || !pick}>{pending ? "Se mută…" : "Mută programarea"}</button>
        <button type="button" className="btn btn-sm btn-quiet" onClick={onCancel}>Renunță</button>
      </div>
    </form>
  );
}

export function PrintButton() {
  return <button type="button" className="btn btn-sm btn-ghost" onClick={() => window.print()}>Printează ziua</button>;
}
