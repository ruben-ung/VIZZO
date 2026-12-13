import { redirect } from "next/navigation";
import { requireClinic } from "@/lib/data";
import s from "../app.module.css";

export const metadata = { title: "Abonament" };
const STATUS: Record<string, [string, string]> = { trial: ["Perioadă de probă", s.pillWarn], active: ["Activ", s.pillAccent], past_due: ["Plată restantă", s.pillDanger], paused: ["Oprit", s.pillDanger] };

export default async function Billing({ searchParams }: PageProps<"/app/abonament">) {
  const c = await requireClinic();
  if (c.role !== "owner") redirect("/app");
  const { plata } = await searchParams;
  const online = !!(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID);
  const [label, cls] = STATUS[c.clinic.status] ?? STATUS.trial;
  return (
    <>
      <header className={s.head}>
        <div>
          <h1 className={s.title}>Abonament</h1>
          <p className={s.sub}>Starea contului și plata.</p>
        </div>
      </header>
      {plata === "ok" && <p className="notice notice-ok" style={{ marginBottom: "var(--s-5)" }} role="status">Mulțumim! Plata a fost înregistrată. Poate dura un minut până se actualizează starea.</p>}
      <section className={`${s.panel} ${s.panelPad}`} style={{ display: "grid", gap: "var(--s-5)", maxWidth: 720 }}>
        <div className={s.row} style={{ justifyContent: "space-between" }}>
          <div><p className={s.muted}>Stare</p><p style={{ fontSize: 24, fontWeight: 600 }}>{c.clinic.name}</p></div>
          <span className={`${s.pill} ${cls}`}>{label}</span>
        </div>
        {c.clinic.onboarding === "contract" && !c.clinic.stripe_subscription_id ? (
          <p>Clinica e facturată pe baza contractului semnat cu Vizzo. Pentru întrebări despre facturi scrie-ne la <a href="mailto:contact@vizzo.ro">contact@vizzo.ro</a>.</p>
        ) : null}
        {c.clinic.stripe_customer_id ? (
          <form action="/api/stripe/portal" method="post"><button className="btn btn-ghost">Card, facturi și anulare</button></form>
        ) : online ? (
          <form action="/api/stripe/checkout" method="post" style={{ display: "grid", gap: "var(--s-3)" }}>
            <p className={s.muted}>Plătește lunar cu cardul. Poți anula oricând din același loc.</p>
            <div><button className="btn btn-primary">Activează plata cu cardul</button></div>
          </form>
        ) : (
          <p className={s.muted}>Plata online cu cardul nu e activată încă.</p>
        )}
      </section>
    </>
  );
}
