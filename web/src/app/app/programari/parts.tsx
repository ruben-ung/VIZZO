"use client";
import { useActionState, useMemo, useState } from "react";
import { createBooking, setAppointmentStatus, type Result } from "../actions";
import type { Slot } from "@/lib/scheduling";
import s from "../app.module.css";
import a from "../agenda.module.css";

export function RowActions({ id, status }: { id: string; status: string }) {
  const [state, action, pending] = useActionState<Result, FormData>(setAppointmentStatus, null);
  return (
    <form action={action} style={{ display: "flex", gap: 4, justifyContent: "flex-end" }}>
      <input type="hidden" name="id" value={id} />
      {status === "active"
        ? <button name="status" value="cancelled" className="btn btn-sm btn-quiet" disabled={pending}>Anulează</button>
        : <button name="status" value="active" className="btn btn-sm btn-quiet" disabled={pending}>Reactivează</button>}
      {state?.error && <span role="alert" style={{ color: "var(--danger)" }}>{state.error}</span>}
    </form>
  );
}

const DAYS = ["dum", "lun", "mar", "mie", "joi", "vin", "sâm"];

export function AddBooking({ staff, slots, services }: { staff: { id: string; name: string }[]; slots: Slot[]; services: string[] }) {
  const [open, setOpen] = useState(false);
  const [doc, setDoc] = useState(staff[0]?.id ?? "");
  const [day, setDay] = useState("");
  const [state, action, pending] = useActionState<Result, FormData>(async (prev, form) => {
    const r = await createBooking(prev, form);
    if (r?.ok) setOpen(false);
    return r;
  }, null);
  const mine = useMemo(() => slots.filter((x) => x.staff_id === doc), [slots, doc]);
  const days = useMemo(() => [...new Set(mine.map((x) => x.starts_at.slice(0, 10)))], [mine]);
  const activeDay = days.includes(day) ? day : days[0] ?? "";

  if (!open) return (
    <div className={s.row}>
      {state?.ok && <span className="notice notice-ok" role="status">{state.ok}</span>}
      <button className="btn btn-primary" onClick={() => setOpen(true)} disabled={!staff.length}>Programare telefonică</button>
    </div>
  );
  return (
    <form action={action} className={`${s.panel} ${s.panelPad}`} style={{ width: "100%", display: "grid", gap: "var(--s-4)" }}>
      <div className={s.row} style={{ justifyContent: "space-between" }}>
        <h2 className={s.h2} style={{ margin: 0 }}>Programare telefonică</h2>
        <button type="button" className="btn btn-sm btn-quiet" onClick={() => setOpen(false)}>Renunță</button>
      </div>
      <div className={s.grid2}>
        <label className="field"><span>Medic</span>
          <select name="staff_id" className="input" value={doc} onChange={(e) => setDoc(e.target.value)}>{staff.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
        </label>
        <label className="field"><span>Ziua</span>
          <select className="input" value={activeDay} onChange={(e) => setDay(e.target.value)} disabled={!days.length}>
            {days.length ? days.map((d) => <option key={d} value={d}>{DAYS[new Date(d + "T12:00Z").getUTCDay()]} {d.slice(8)}.{d.slice(5, 7)}</option>) : <option>Nicio oră liberă</option>}
          </select>
        </label>
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ fontWeight: 500, marginBottom: 6 }}>Ora</legend>
        <div className={s.row}>
          {mine.filter((x) => x.starts_at.startsWith(activeDay)).map((x) => (
            <label key={x.starts_at} className={a.slotPick}>
              <input type="radio" name="starts_at" value={x.starts_at} required />
              <span className="num">{x.starts_at.slice(11)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className={s.grid2}>
        <label className="field"><span>Nume pacient</span><input className="input" name="patient_name" required /></label>
        <label className="field"><span>Telefon</span><input className="input" name="patient_phone" type="tel" inputMode="tel" required placeholder="07xx xxx xxx" /></label>
        <label className="field"><span>Serviciu</span><input className="input" name="service" list="svc" required /><datalist id="svc">{services.map((x) => <option key={x} value={x} />)}</datalist></label>
        <label className="field"><span>Observații <small>(opțional)</small></span><input className="input" name="notes" /></label>
      </div>
      {state?.error && <p className="notice notice-err" role="alert">{state.error}</p>}
      <div><button className="btn btn-primary" disabled={pending}>{pending ? "Se salvează…" : "Salvează programarea"}</button></div>
    </form>
  );
}
