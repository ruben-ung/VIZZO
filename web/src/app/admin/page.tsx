import { redirect } from "next/navigation";
import { requireUser } from "@/lib/data";
import { daysAgoIso } from "@/lib/scheduling";
import { supabaseService } from "@/lib/supabase/server";
import { Logo } from "@/components/Logo";
import { SaveForm } from "../app/clinica/forms";
import { adminCreateClinic, adminSetStatus, adminOpenClinic, adminLeadStatus } from "./actions";
import s from "../app/app.module.css";

export const metadata = { title: "Admin platformă", robots: { index: false } };
const ST: Record<string, [string, string]> = { trial: ["Probă", s.pillWarn], active: ["Activ", s.pillAccent], past_due: ["Restanță", s.pillDanger], paused: ["Oprit", s.pillDanger] };
const LEAD: Record<string, string> = { new: "Nou", contacted: "Contactat", won: "Client", lost: "Pierdut" };

export default async function Admin() {
  const ctx = await requireUser();
  if (!ctx.isAdmin) redirect("/app");
  const db = supabaseService();
  const since = daysAgoIso(30);
  const [{ data: clinics }, { data: leads }, { data: recent }] = await Promise.all([
    db.from("clinics").select("id, name, slug, status, onboarding, created_at").order("created_at", { ascending: false }),
    db.from("leads").select("*").order("created_at", { ascending: false }).limit(100),
    db.from("appointments").select("clinic_id, source").gte("created_at", since),
  ]);
  const count = (id: string) => (recent ?? []).filter((r) => r.clinic_id === id && r.source === "chat").length;
  const active = (clinics ?? []).filter((c) => c.status === "active").length;

  return (
    <div style={{ minHeight: "100dvh", background: "var(--ground-2)" }}>
      <header style={{ background: "var(--ink)", color: "#fff", padding: "var(--s-4) var(--gutter)", display: "flex", alignItems: "center", gap: "var(--s-5)" }}>
        <Logo href="/admin" light /><span style={{ color: "#b9bbb2" }}>Admin platformă</span>
        <a href="/app" style={{ marginLeft: "auto", color: "#e9eae4" }}>Înapoi în panou</a>
      </header>
      <main className="container" style={{ padding: "var(--s-6) 0 var(--s-8)", display: "grid", gap: "var(--s-7)" }}>
        <header className={s.head} style={{ marginBottom: 0 }}>
          <div>
            <h1 className={s.title}>Clinici</h1>
            <p className={s.sub}><span className="num">{clinics?.length ?? 0}</span> în total, <span className="num">{active}</span> cu abonament activ.</p>
          </div>
        </header>

        <section className={`${s.panel} ${s.panelPad}`}>
          <h2 className={s.h2}>Clinică nouă (contract semnat)</h2>
          <SaveForm action={adminCreateClinic} submit="Creează clinica">
            <div className={s.grid2}>
              <label className="field"><span>Numele clinicii</span><input className="input" name="name" required placeholder="Clinica Dentară Zâmbet" /></label>
              <label className="field"><span>Emailul administratorului</span><input className="input" type="email" name="email" required placeholder="dr.popescu@clinica.ro" /></label>
              <label className="field"><span>Telefon clinică</span><input className="input" name="phone" type="tel" /></label>
              <label className="field"><span>Orașul</span><input className="input" name="city" placeholder="ex. Cluj-Napoca" /></label>
            </div>
            <label style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 44 }}><input type="checkbox" name="demo" style={{ width: 20, height: 20 }} /> Încarcă date exemplu (2 medici, servicii stomatologice), bun pentru o demonstrație</label>
          </SaveForm>
        </section>

        <section className={s.panel}>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead><tr><th>Clinica</th><th>Stare</th><th>Prin</th><th>Programări AI (30 zile)</th><th>Creată</th><th><span className="sr-only">Acțiuni</span></th></tr></thead>
              <tbody>
                {(clinics ?? []).map((c) => (
                  <tr key={c.id}>
                    <td><strong style={{ fontWeight: 600 }}>{c.name}</strong><br /><a className={s.muted} href={`/c/${c.slug}`} target="_blank" rel="noopener">/c/{c.slug}</a></td>
                    <td>
                      <form action={adminSetStatus} className={s.row} style={{ gap: 6 }}>
                        <input type="hidden" name="id" value={c.id} />
                        <span className={`${s.pill} ${ST[c.status][1]}`}>{ST[c.status][0]}</span>
                        <select name="status" defaultValue={c.status} className="input" style={{ minHeight: 40, width: "auto" }} aria-label="Schimbă starea">
                          {Object.entries(ST).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
                        </select>
                        <button className="btn btn-sm btn-quiet">Salvează</button>
                      </form>
                    </td>
                    <td>{c.onboarding === "contract" ? "Contract" : "Online"}</td>
                    <td className="num">{count(c.id)}</td>
                    <td className="num">{new Date(c.created_at).toLocaleDateString("ro-RO")}</td>
                    <td><form action={adminOpenClinic}><input type="hidden" name="id" value={c.id} /><button className="btn btn-sm btn-ghost">Deschide panoul</button></form></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className={s.h2}>Cereri de demonstrație</h2>
          <div className={s.panel}>
            {(leads ?? []).length === 0 ? <div className={s.empty}><strong>Nicio cerere încă</strong><p>Formularul de pe vizzo.ro/demo ajunge aici.</p></div> : (
              <div className={s.tableWrap}>
                <table className={s.table}>
                  <thead><tr><th>Primit</th><th>Clinica</th><th>Persoană</th><th>Contact</th><th>Mesaj</th><th>Stare</th></tr></thead>
                  <tbody>
                    {(leads ?? []).map((l) => (
                      <tr key={l.id}>
                        <td className="num">{new Date(l.created_at).toLocaleDateString("ro-RO")}</td>
                        <td>{l.clinic_name}<br /><span className={s.muted}>{l.city}</span></td>
                        <td>{l.person}</td>
                        <td><a href={`tel:${l.phone}`} className="num">{l.phone}</a><br /><a className={s.muted} href={`mailto:${l.email}`}>{l.email}</a></td>
                        <td style={{ maxWidth: 320 }}>{l.message}</td>
                        <td>
                          <form action={adminLeadStatus} className={s.row} style={{ gap: 6 }}>
                            <input type="hidden" name="id" value={l.id} />
                            <select name="status" defaultValue={l.status} className="input" style={{ minHeight: 40, width: "auto" }} aria-label="Stare">
                              {Object.entries(LEAD).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                            </select>
                            <button className="btn btn-sm btn-quiet">Salvează</button>
                          </form>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
