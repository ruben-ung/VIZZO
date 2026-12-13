import { redirect } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/data";
import { Logo } from "@/components/Logo";
import { SaveForm } from "../app/clinica/forms";
import { startClinic } from "./actions";
import s from "../login/login.module.css";

export const metadata = { title: "Creează clinica" };

export default async function Onboarding() {
  const ctx = await requireUser();
  if (ctx.members.length) redirect("/app");
  const open = process.env.SELF_SERVE === "true";
  return (
    <main className={s.page}>
      <div className={s.card} style={{ width: "min(560px, 100%)" }}>
        <Logo />
        {open ? (
          <>
            <h1 className={s.title}>Creează contul clinicii</h1>
            <p className={s.lead}>Încă doi pași după asta: programul medicilor și lista de servicii. Durează cam 10 minute.</p>
            <SaveForm action={startClinic} submit="Creează clinica">
              <label className="field"><span>Numele clinicii</span><input className="input" name="name" required autoFocus /></label>
              <label className="field"><span>Telefonul clinicii</span><input className="input" name="phone" type="tel" required /></label>
              <label className="field"><span>Tipul</span>
                <select className="input" name="kind" defaultValue="clinică stomatologică">
                  <option>clinică stomatologică</option><option>clinică medicală</option><option>cabinet de dermatologie</option>
                  <option>cabinet de kinetoterapie</option><option>clinică veterinară</option><option>salon de înfrumusețare</option>
                </select>
              </label>
              <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" name="demo" style={{ width: 20, height: 20 }} /> Pornește cu date exemplu, pe care le modific după</label>
            </SaveForm>
          </>
        ) : (
          <>
            <h1 className={s.title}>Contul tău nu e legat încă de o clinică</h1>
            <p className={s.lead}>Dacă lucrezi la o clinică ce folosește Vizzo, roagă administratorul să te adauge din „Echipa”, cu adresa <strong>{ctx.user.email}</strong>.</p>
            <p className={s.lead}>Vrei Vizzo pentru clinica ta? <Link href="/demo">Programează o demonstrație</Link> și o configurăm împreună.</p>
          </>
        )}
      </div>
    </main>
  );
}
