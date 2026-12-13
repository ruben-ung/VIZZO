"use client";
import { useActionState, useMemo, useState } from "react";
import { bookOnline, type BookState } from "./actions";
import s from "./clinic.module.css";

type Slot = { staffId: string; at: string };
const DAY = ["Dum", "Lun", "Mar", "Mie", "Joi", "Vin", "Sâm"];

export function BookingPicker({ slug, slots, staff, services, siteUrl }: {
  slug: string; slots: Slot[]; staff: { id: string; name: string; role: string }[]; services: string[]; siteUrl: string;
}) {
  const [doc, setDoc] = useState("");
  const [day, setDay] = useState("");
  const [pick, setPick] = useState("");
  const [state, action, pending] = useActionState<BookState, FormData>(bookOnline, null);

  const mine = useMemo(() => slots.filter((x) => !doc || x.staffId === doc), [slots, doc]);
  const days = useMemo(() => [...new Set(mine.map((x) => x.at.slice(0, 10)))].slice(0, 10), [mine]);
  const activeDay = days.includes(day) ? day : days[0] ?? "";
  const times = mine.filter((x) => x.at.startsWith(activeDay));
  const name = (id: string) => staff.find((m) => m.id === id)?.name ?? "";

  if (state?.ok) {
    return (
      <div className={s.done} role="status">
        <h3>Programarea e confirmată.</h3>
        <p><strong className="num">{state.at.slice(8, 10)}.{state.at.slice(5, 7)}, ora {state.at.slice(11)}</strong> · {state.doctor} · {state.service}</p>
        {state.location && <p>{state.location}</p>}
        <p>Clinica vă poate suna pentru confirmare. Dacă nu mai puteți ajunge, o anulați din <a href={`${siteUrl}/p/${state.token}`}>pagina programării</a>.</p>
        <p className={s.small}>Salvați pagina programării (de exemplu la favorite): de acolo o puteți anula oricând.</p>
      </div>
    );
  }

  if (!slots.length) return <p className={s.hint}>Nu sunt ore libere online în zilele următoare. Sunați la clinică pentru o programare.</p>;

  return (
    <form action={action} className={s.picker}>
      <input type="hidden" name="clinic" value={slug} />
      <input type="hidden" name="slot" value={pick} />
      <label className={s.trap} aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>

      <div className={s.pickRow}>
        <label className="field"><span>Serviciul</span>
          <select className="input" name="service" defaultValue="">
            <option value="">Consultație</option>
            {services.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </label>
        {staff.length > 1 && (
          <label className="field"><span>Medicul</span>
            <select className="input" value={doc} onChange={(e) => { setDoc(e.target.value); setPick(""); }}>
              <option value="">Oricare medic</option>
              {staff.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
        )}
      </div>

      <fieldset className={s.days}>
        <legend>Ziua</legend>
        <div>
          {days.map((d) => (
            <button type="button" key={d} aria-pressed={d === activeDay} onClick={() => { setDay(d); setPick(""); }}>
              <span>{DAY[new Date(d + "T12:00Z").getUTCDay()]}</span><strong className="num">{d.slice(8)}.{d.slice(5, 7)}</strong>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className={s.times}>
        <legend>Ora</legend>
        <div>
          {times.map((x) => {
            const v = `${x.staffId}|${x.at}`;
            return (
              <button type="button" key={v} aria-pressed={pick === v} onClick={() => setPick(v)}>
                <strong className="num">{x.at.slice(11)}</strong>{!doc && staff.length > 1 && <span>{name(x.staffId)}</span>}
              </button>
            );
          })}
        </div>
      </fieldset>

      {pick && (
        <div className={s.who}>
          <p className={s.chosen}>Ați ales <strong className="num">{pick.split("|")[1].slice(8, 10)}.{pick.split("|")[1].slice(5, 7)}, ora {pick.split("|")[1].slice(11)}</strong> cu {name(pick.split("|")[0])}.</p>
          <div className={s.pickRow}>
            <label className="field"><span>Nume și prenume</span><input className="input" name="name" required autoComplete="name" /></label>
            <label className="field"><span>Telefon</span><input className="input" name="phone" type="tel" inputMode="tel" required autoComplete="tel" placeholder="07xx xxx xxx" /></label>
          </div>
          <label className={s.consent}><input type="checkbox" name="consent" required /> Sunt de acord ca numele și telefonul să fie folosite pentru această programare (<a href="/confidentialitate" target="_blank">detalii</a>).</label>
          {state && !state.ok && <p className="notice notice-err" role="alert">{state.error}</p>}
          <button className="btn btn-accent" disabled={pending}>{pending ? "Se confirmă…" : "Confirmă programarea"}</button>
        </div>
      )}
    </form>
  );
}
