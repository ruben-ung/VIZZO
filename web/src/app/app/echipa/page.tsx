import { redirect } from "next/navigation";
import { requireClinic } from "@/lib/data";
import { inviteMember, removeMember } from "../actions";
import { SaveForm } from "../clinica/forms";
import s from "../app.module.css";

export const metadata = { title: "Echipa" };

export default async function Team() {
  const c = await requireClinic();
  if (c.role !== "owner") redirect("/app");
  const { data } = await c.db.from("members").select("email, role, user_id, created_at").eq("clinic_id", c.clinic.id).order("created_at");
  return (
    <>
      <header className={s.head}>
        <div>
          <h1 className={s.title}>Echipa</h1>
          <p className={s.sub}>Cine poate intra în panou. Recepția vede și face programări; administratorul modifică și datele clinicii.</p>
        </div>
      </header>
      <div className={s.panel} style={{ marginBottom: "var(--s-6)" }}>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>Email</th><th>Rol</th><th>Stare</th><th><span className="sr-only">Acțiuni</span></th></tr></thead>
            <tbody>
              {(data ?? []).map((m) => (
                <tr key={m.email}>
                  <td>{m.email}</td>
                  <td>{m.role === "owner" ? "Administrator" : "Recepție"}</td>
                  <td>{m.user_id ? <span className={`${s.pill} ${s.pillAccent}`}>Activ</span> : <span className={s.pill}>Nu a intrat încă</span>}</td>
                  <td style={{ textAlign: "right" }}>{m.email.toLowerCase() !== c.user.email?.toLowerCase() && (
                    <form action={removeMember}><input type="hidden" name="email" value={m.email} /><button className="btn btn-sm btn-quiet">Scoate</button></form>
                  )}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <section className={`${s.panel} ${s.panelPad}`}>
        <h2 className={s.h2}>Adaugă o persoană</h2>
        <SaveForm action={inviteMember} submit="Adaugă">
          <div className={s.grid2}>
            <label className="field"><span>Email</span><input className="input" type="email" name="email" required placeholder="receptie@clinica.ro" /></label>
            <label className="field"><span>Rol</span><select className="input" name="role" defaultValue="reception"><option value="reception">Recepție</option><option value="owner">Administrator</option></select></label>
          </div>
          <p className={s.muted}>Persoana intră pe <strong>vizzo.ro/login</strong> cu adresa asta (Google sau link pe email). Nu trebuie parolă.</p>
        </SaveForm>
      </section>
    </>
  );
}
