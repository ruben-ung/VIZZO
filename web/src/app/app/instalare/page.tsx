import { requireClinic } from "@/lib/data";
import Script from "next/script";
import { Copy } from "./Copy";
import s from "../app.module.css";

export const metadata = { title: "Pune pe site" };

export default async function Install() {
  const c = await requireClinic();
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const snippet = `<script src="${site}/widget.js" data-clinic="${c.clinic.slug}" async></script>`;
  const page = `${site}/c/${c.clinic.slug}`;
  const ready = c.staff.some((m) => m.active) && c.services.length > 0;
  return (
    <>
      <header className={s.head}>
        <div>
          <h1 className={s.title}>Pune asistentul pe site</h1>
          <p className={s.sub}>Două variante. Alege-o pe cea potrivită clinicii.</p>
        </div>
      </header>
      {!ready && <p className="notice notice-warn" style={{ marginBottom: "var(--s-5)" }}>Înainte să-l pui pe site, adaugă cel puțin un medic cu program și câteva servicii în <a href="/app/clinica">Datele clinicii</a>.</p>}
      <div className={s.grid2} style={{ alignItems: "start" }}>
        <section className={`${s.panel} ${s.panelPad}`} style={{ display: "grid", gap: "var(--s-4)" }}>
          <h2 className={s.h2} style={{ margin: 0 }}>Clinica are deja site</h2>
          <p className={s.muted}>Lipește acest rând înainte de <code>&lt;/body&gt;</code>, pe toate paginile. Merge pe WordPress, Wix, Webflow sau orice site. Pe WordPress folosește un plugin de tip „Insert Headers and Footers”.</p>
          <Copy text={snippet} />
          <p className={s.muted}>Vrei un buton propriu, de ex. „Programează-te”? Pune pe el <code>onclick=&quot;Vizzo.open()&quot;</code>.</p>
        </section>
        <section className={`${s.panel} ${s.panelPad}`} style={{ display: "grid", gap: "var(--s-4)" }}>
          <h2 className={s.h2} style={{ margin: 0 }}>Clinica nu are site</h2>
          <p className={s.muted}>Pagina clinicii e generată automat din datele completate: program, echipă, prețuri și chatul de programări. Poți pune linkul pe Google Maps, Facebook sau Instagram.</p>
          <Copy text={page} />
          <a className="btn btn-ghost" href={page} target="_blank" rel="noopener">Deschide pagina clinicii</a>
        </section>
      </div>
      <section className={`${s.panel} ${s.panelPad}`} style={{ marginTop: "var(--s-6)", display: "grid", gap: "var(--s-3)" }}>
        <h2 className={s.h2} style={{ margin: 0 }}>Încearcă-l ca un pacient</h2>
        <p className={s.muted}>Asistentul clinicii e deschis în colțul din dreapta jos al acestei pagini. Programările făcute de aici sunt reale: le găsești în „Azi” și le poți anula după.</p>
      </section>
      <Script src="/widget.js" data-clinic={c.clinic.slug} strategy="afterInteractive" />
    </>
  );
}
