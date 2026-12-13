import Link from "next/link";
import { requireClinic } from "@/lib/data";
import { saveClinic, saveLocation, saveStaff, saveService, deleteRow, addTimeOff, removeTimeOff } from "../actions";
import { SaveForm, HoursFields } from "./forms";
import s from "../app.module.css";
import f from "./clinica.module.css";

export const metadata = { title: "Datele clinicii" };
const TABS = [["general", "General"], ["locatii", "Locații"], ["echipa", "Echipa medicală"], ["servicii", "Servicii și prețuri"], ["intrebari", "Întrebări și reguli"]] as const;

export default async function ClinicSettings({ searchParams }: PageProps<"/app/clinica">) {
  const c = await requireClinic();
  const { tab: t } = await searchParams;
  const tab = TABS.some(([k]) => k === t) ? (t as string) : "general";
  const owner = c.role === "owner";
  const del = (table: string, id: string, label: string) => owner && (
    <form action={deleteRow}><input type="hidden" name="table" value={table} /><input type="hidden" name="id" value={id} />
      <button className="btn btn-sm btn-danger" aria-label={`Șterge ${label}`}>Șterge</button></form>
  );

  return (
    <>
      <header className={s.head}>
        <div>
          <h1 className={s.title}>Datele clinicii</h1>
          <p className={s.sub}>Asistentul răspunde doar din ce scrie aici. Orice modificare se aplică de la următorul mesaj.</p>
        </div>
      </header>
      {!owner && <p className="notice" style={{ marginBottom: "var(--s-5)" }}>Poți vedea datele, dar doar administratorul clinicii le poate modifica. Concediile le poate adăuga oricine din echipă.</p>}
      <nav className={f.tabs} aria-label="Secțiuni">
        {TABS.map(([k, l]) => <Link key={k} href={`?tab=${k}`} aria-current={tab === k ? "page" : undefined}>{l}</Link>)}
      </nav>

      {tab === "general" && (
        <SaveForm action={saveClinic} className={`${s.panel} ${s.panelPad} ${f.form}`}>
          <div className={s.grid2}>
            <label className="field"><span>Numele clinicii</span><input className="input" name="name" defaultValue={c.clinic.name} required /></label>
            <label className="field"><span>Tipul</span><input className="input" name="kind" defaultValue={c.clinic.kind} placeholder="clinică stomatologică" /></label>
            <label className="field"><span>Telefon</span><input className="input" name="phone" defaultValue={c.clinic.phone} type="tel" /></label>
            <label className="field"><span>Orașul</span><input className="input" name="city" defaultValue={c.clinic.city} placeholder="ex. Cluj-Napoca" /></label>
            <label className="field"><span>Email</span><input className="input" name="email" defaultValue={c.clinic.email} type="email" /></label>
          </div>
          <label className="field"><span>O frază despre clinică</span><input className="input" name="tagline" defaultValue={c.clinic.tagline} placeholder="Stomatologie fără grabă, în două locații din Cluj." /><small>Apare pe pagina clinicii.</small></label>
          <label className="field"><span>Salutul asistentului</span><textarea className="input" name="greeting" defaultValue={c.clinic.greeting} rows={2} /></label>
          <div className={s.grid2}>
            <label className="field"><span>Durata unei programări</span>
              <select className="input" name="slot_minutes" defaultValue={c.clinic.slot_minutes}>
                {[15, 20, 30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} minute</option>)}
              </select>
            </label>
            <label className="field"><span>Câte zile înainte se pot face programări</span><input className="input" name="booking_days" type="number" min={1} max={60} defaultValue={c.clinic.booking_days} /></label>
            <label className="field"><span>Link pentru recenzii Google <small>(opțional)</small></span><input className="input" name="review_url" type="url" defaultValue={c.clinic.review_url} placeholder="https://g.page/r/…/review" /><small>Dacă îl completezi, pacienții care au venit primesc a doua zi un SMS cu rugămintea de a lăsa o recenzie.</small></label>
            <label className="field"><span>Culoarea clinicii (pentru chat)</span><input className="input" name="accent" type="color" defaultValue={c.clinic.accent} style={{ padding: 4, height: 48 }} /></label>
          </div>
          <label className={f.check}><input type="checkbox" name="listed" defaultChecked={c.clinic.listed} /> Clinica apare în căutarea Vizzo, unde pacienții se pot programa direct</label>
          <input type="hidden" name="faq" value={c.clinic.faq.map((x) => `${x.q}\n${x.a}`).join("\n\n")} />
          <input type="hidden" name="rules" value={c.clinic.rules.join("\n")} />
        </SaveForm>
      )}

      {tab === "intrebari" && (
        <SaveForm action={saveClinic} className={`${s.panel} ${s.panelPad} ${f.form}`}>
          {(["name", "kind", "phone", "email", "tagline", "greeting", "accent", "slot_minutes", "booking_days", "review_url", "city"] as const).map((k) => <input key={k} type="hidden" name={k} value={String(c.clinic[k])} />)}
          {c.clinic.listed && <input type="hidden" name="listed" value="on" />}
          <label className="field"><span>Întrebări frecvente</span>
            <textarea className="input" name="faq" rows={14} defaultValue={c.clinic.faq.map((x) => `${x.q}\n${x.a}`).join("\n\n")} />
            <small>Întrebarea pe un rând, răspunsul pe rândul următor, apoi un rând gol între întrebări.</small>
          </label>
          <label className="field"><span>Reguli pentru asistent</span>
            <textarea className="input" name="rules" rows={6} defaultValue={c.clinic.rules.join("\n")} />
            <small>O regulă pe rând. Ex.: „Nu da sfaturi medicale; pentru dureri puternice, recomandă să sune la clinică.”</small>
          </label>
        </SaveForm>
      )}

      {tab === "locatii" && (
        <div className={f.stack}>
          {c.locations.map((l) => (
            <details key={l.id} className={s.panel}>
              <summary className={f.sum}><strong>{l.name}</strong><span className={s.muted}>{l.address}</span></summary>
              <div className={s.panelPad}>
                <SaveForm action={saveLocation}>
                  <input type="hidden" name="id" value={l.id} />
                  <LocationFields l={l} />
                </SaveForm>
                <div className={f.danger}>{del("locations", l.id, l.name)}</div>
              </div>
            </details>
          ))}
          {owner && (
            <details className={s.panel} open={c.locations.length === 0}>
              <summary className={f.sum}><strong>+ Adaugă o locație</strong></summary>
              <div className={s.panelPad}><SaveForm action={saveLocation} submit="Adaugă locația"><LocationFields /></SaveForm></div>
            </details>
          )}
        </div>
      )}

      {tab === "echipa" && (
        <div className={f.stack}>
          {c.staff.length > 0 && (
            <section className={`${s.panel} ${s.panelPad}`}>
              <h2 className={s.h2}>Zile libere pentru toată clinica</h2>
              <p className={s.muted} style={{ marginBottom: "var(--s-4)" }}>Sărbători legale, inventar, concediu colectiv. Asistentul nu oferă ore la niciun medic în perioada asta.</p>
              <SaveForm action={addTimeOff} submit="Închide clinica în perioada asta" className={f.inline}>
                <input type="hidden" name="staff_id" value="all" />
                <label className="field"><span>De la</span><input className="input" type="date" name="from_day" required /></label>
                <label className="field"><span>Până la</span><input className="input" type="date" name="to_day" /></label>
                <label className="field"><span>Motiv</span><input className="input" name="reason" placeholder="ex. Crăciun" /></label>
              </SaveForm>
            </section>
          )}
          {c.staff.map((m) => {
            const off = c.timeOff.filter((x) => x.staff_id === m.id) as unknown as { id: string; from_day: string; to_day: string; reason: string }[];
            return (
              <details key={m.id} className={s.panel}>
                <summary className={f.sum}><strong>{m.name}</strong><span className={s.muted}>{m.role}</span>{!m.active && <span className={s.pill}>Inactiv</span>}</summary>
                <div className={s.panelPad}>
                  <SaveForm action={saveStaff}>
                    <input type="hidden" name="id" value={m.id} />
                    <StaffFields m={m} locations={c.locations} />
                  </SaveForm>
                  <div className={f.sub}>
                    <h3>Concedii și zile libere</h3>
                    {off.length > 0 && <ul className={f.offList}>{off.map((o) => (
                      <li key={o.id}><span className="num">{o.from_day}{o.to_day !== o.from_day && ` – ${o.to_day}`}</span>{o.reason && <span className={s.muted}> · {o.reason}</span>}
                        <form action={removeTimeOff}><input type="hidden" name="id" value={o.id} /><button className="btn btn-sm btn-quiet">Scoate</button></form></li>
                    ))}</ul>}
                    <SaveForm action={addTimeOff} submit="Adaugă concediu" className={f.inline}>
                      <input type="hidden" name="staff_id" value={m.id} />
                      <label className="field"><span>De la</span><input className="input" type="date" name="from_day" required /></label>
                      <label className="field"><span>Până la</span><input className="input" type="date" name="to_day" /></label>
                      <label className="field"><span>Motiv <small>(opțional)</small></span><input className="input" name="reason" /></label>
                    </SaveForm>
                  </div>
                  <div className={f.danger}>{del("staff", m.id, m.name)}</div>
                </div>
              </details>
            );
          })}
          {owner && (
            <details className={s.panel} open={c.staff.length === 0}>
              <summary className={f.sum}><strong>+ Adaugă un medic</strong></summary>
              <div className={s.panelPad}><SaveForm action={saveStaff} submit="Adaugă medicul"><StaffFields locations={c.locations} /></SaveForm></div>
            </details>
          )}
        </div>
      )}

      {tab === "servicii" && (
        <div className={`${s.panel}`}>
          <ul className={f.svcList}>
            {c.services.map((x, i) => (
              <li key={x.id}>
                <SaveForm action={saveService} submit="Salvează" className={f.svcRow}>
                  <input type="hidden" name="id" value={x.id} /><input type="hidden" name="position" value={i} />
                  <label className="field"><span className="sr-only">Serviciu</span><input className="input" name="name" defaultValue={x.name} required /></label>
                  <label className="field"><span className="sr-only">Preț</span><input className="input" name="price" defaultValue={x.price} placeholder="ex. 250-350 lei" /></label>
                  {c.locations.length > 1 && <LocPick locations={c.locations} selected={x.location_ids} />}
                </SaveForm>
                {del("services", x.id, x.name)}
              </li>
            ))}
          </ul>
          {owner && (
            <div className={s.panelPad} style={{ borderTop: "1px solid var(--rule)" }}>
              <SaveForm action={saveService} submit="Adaugă serviciul" className={f.svcRow}>
                <input type="hidden" name="position" value={c.services.length} />
                <label className="field"><span>Serviciu nou</span><input className="input" name="name" required placeholder="ex. Detartraj" /></label>
                <label className="field"><span>Preț</span><input className="input" name="price" placeholder="ex. 250 lei" /></label>
                {c.locations.length > 1 && <LocPick locations={c.locations} selected={[]} />}
              </SaveForm>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function LocationFields({ l }: { l?: { name: string; address: string; details: string; hours: Record<string, string | null> } }) {
  return (
    <>
      <div className={s.grid2}>
        <label className="field"><span>Nume</span><input className="input" name="name" defaultValue={l?.name} required placeholder="ex. Clinica Centru" /></label>
        <label className="field"><span>Adresa</span><input className="input" name="address" defaultValue={l?.address} /></label>
      </div>
      <label className="field"><span>Detalii utile</span><input className="input" name="details" defaultValue={l?.details} placeholder="Parcare, etaj, cum se ajunge" /></label>
      <HoursFields hours={l?.hours ?? {}} />
    </>
  );
}

function StaffFields({ m, locations }: { m?: { name: string; role: string; location_id: string | null; hours: Record<string, string | null>; active: boolean }; locations: { id: string; name: string }[] }) {
  return (
    <>
      <div className={s.grid2}>
        <label className="field"><span>Nume</span><input className="input" name="name" defaultValue={m?.name} required placeholder="Dr. Ioana Marin" /></label>
        <label className="field"><span>Locația</span>
          <select className="input" name="location_id" defaultValue={m?.location_id ?? ""}>
            <option value="">—</option>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
      </div>
      <label className="field"><span>Ce face</span><input className="input" name="role" defaultValue={m?.role} placeholder="medic stomatolog: detartraj, albire, consultații copii" /><small>Asistentul alege medicul potrivit după acest text.</small></label>
      <HoursFields hours={m?.hours ?? {}} />
      <label className={f.check}><input type="checkbox" name="active" defaultChecked={m?.active ?? true} /> Primește programări</label>
    </>
  );
}

function LocPick({ locations, selected }: { locations: { id: string; name: string }[]; selected: string[] }) {
  return (
    <fieldset className={f.locPick}><legend className="sr-only">Doar la locațiile</legend>
      {locations.map((l) => <label key={l.id} className={f.check}><input type="checkbox" name="location_ids" value={l.id} defaultChecked={selected.includes(l.id)} />{l.name}</label>)}
    </fieldset>
  );
}
