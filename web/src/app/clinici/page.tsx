import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/Site";
import { PRICING } from "@/lib/pricing";
import { BookingDemo } from "../BookingDemo";
import { Motion } from "../Motion";
import { ReceptionPanel } from "../ReceptionPanel";
import s from "../landing.module.css";

export const metadata: Metadata = {
  title: { absolute: "Vizzo pentru clinici · Recepția care nu închide niciodată" },
  description: "Asistent AI pentru clinici private: răspunde pacienților în română, 24/7, și face programări reale, pe fiecare medic, direct în calendarul recepției.",
};

const ROWS = [
  ["01", "Răspunde pacienților în română", "24/7"],
  ["02", "Programează pe medicul potrivit", "calendar"],
  ["03", "Recepția vede tot într-un panou", "echipă"],
];

const STEPS = [
  ["Ne dai datele clinicii", "Medicii, programul fiecăruia, serviciile și prețurile. Le completăm împreună, la demonstrație.", "o întâlnire"],
  ["Pui un rând pe site", "Chatul apare pe site-ul clinicii. Dacă nu aveți site, primiți o pagină a clinicii, gata făcută.", "5 minute"],
  ["Pacienții se programează singuri", "Asistentul vede orele libere ale fiecărui medic și nu dă niciodată aceeași oră de două ori.", "de la prima zi"],
];

const FOR = [
  ["Clinici stomatologice", "mai mulți medici, mai multe locații"],
  ["Cabinete de dermatologie și estetică", "consultații și proceduri"],
  ["Kinetoterapie și recuperare", "ședințe pe terapeut"],
  ["Clinici veterinare", "programări pe medic"],
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <Motion>
        {/* Primul ecran: titlul, rândurile numerotate și ilustrația, ca în macheta aprobată. */}
        <section className={s.hero}>
          <div className={s.heroCopy}>
            <h1 className={s.title} data-hero="title">Recepția care nu închide niciodată.</h1>
            <ol className={s.rows} data-hero="rows">
              {ROWS.map(([n, t, tag]) => (
                <li key={n} data-hero="row"><span className={`${s.n} num`}>{n}</span><span className={s.rowText}>{t}</span><span className={s.tag}>— {tag}</span></li>
              ))}
            </ol>
          </div>
          <div className={s.art}>
            {/* Suprapunerile sunt poziționate în % din ilustrație: telefonul se aprinde, iar o programare „cade” în calendar. */}
            <div className={s.figure} data-hero="art">
              <Image src="/plates/illustration.png" alt="Ilustrație din hârtie tăiată: biroul recepției noaptea, cu clopoțelul, telefonul și calendarul cu ore programate." width={1240} height={1028} priority sizes="(max-width: 900px) 100vw, 50vw" />
              <span className={s.glow} data-hero="glow" aria-hidden="true" />
              <span className={s.cell} data-hero="cell" aria-hidden="true" />
              <span className={s.bubble} data-hero="bubble" aria-hidden="true"><strong>Programare nouă</strong> mâine, 10:00</span>
            </div>
          </div>
        </section>

        {/* Mecanismul, demonstrat: mesajul de la 23:14 ajunge în calendarul recepției. */}
        <section className={s.proof} aria-labelledby="proof-title">
          <div className="container">
            <div className={s.proofHead}>
              <h2 id="proof-title" className={s.h2} data-reveal>Pacientul scrie la 23:14. Dimineața, programarea e deja în calendar.</h2>
              <p className={s.lead}>Asistentul răspunde doar din datele clinicii: program, prețuri, medici. Când pacientul alege o oră, ea dispare imediat din orele libere ale medicului.</p>
            </div>
            <BookingDemo />
            <p className={s.caption}>Exemplu cu o clinică fictivă. Așa arată chatul pe site și panoul recepției în Vizzo.</p>
          </div>
        </section>

        <ReceptionPanel />

        <section id="cum-functioneaza" className={`container ${s.split}`} aria-labelledby="how">
          <h2 id="how" className={s.h2} data-reveal>Cum funcționează</h2>
          <ol className={s.steps} data-rule>
            {STEPS.map(([t, p, tag], i) => (
              <li key={t} data-reveal>
                <span className={`${s.n} num`}>{String(i + 1).padStart(2, "0")}</span>
                <div><h3>{t}</h3><p>{p}</p></div>
                <span className={s.tag}>{tag}</span>
              </li>
            ))}
          </ol>
        </section>

        <section id="pentru-clinici" className={`container ${s.split}`} aria-labelledby="who">
          <div>
            <h2 id="who" className={s.h2} data-reveal>Pentru clinicile private din România</h2>
            <p className={s.lead} style={{ marginTop: "var(--s-4)" }}>Oriunde se lucrează pe programări, cu mai mulți medici și un telefon care sună și după închidere.</p>
          </div>
          <div>
            <ul className={s.for} data-rule>
              {FOR.map(([t, tag]) => <li key={t} data-reveal><span>{t}</span><span className={s.tag}>{tag}</span></li>)}
            </ul>
            <div className={s.honest} data-reveal>
              <h3>Ce nu face, intenționat</h3>
              <p>Nu dă sfaturi medicale, nu inventează prețuri sau ore și nu răspunde la ce nu știe. Atunci cere numărul pacientului și îl trece la „De sunat înapoi”, pentru recepție.</p>
            </div>
          </div>
        </section>

        <section className={`container ${s.split}`} aria-labelledby="price">
          <h2 id="price" className={s.h2} data-reveal>Un singur plan</h2>
          <div className={s.priceRow} data-reveal>
            <div><p className={s.muted}>Instalare</p><p className={s.amount}>{PRICING.setup}</p></div>
            <div><p className={s.muted}>Abonament</p><p className={s.amount}>{PRICING.monthly}<span> / lună</span></p></div>
            <Link href="/preturi" className="btn btn-ghost">Ce include</Link>
          </div>
        </section>

        <section className={s.close} aria-labelledby="close">
          <div className={`container ${s.closeInner}`}>
            <p className={`${s.clock} num`} aria-hidden="true" data-clock>23:14</p>
            <div>
              <h2 id="close" className={s.closeTitle}>La ora asta, clinica dumneavoastră e închisă. Vizzo nu.</h2>
              <Link href="/demo" className="btn btn-accent">Programează o demonstrație</Link>
            </div>
          </div>
        </section>
      </Motion>
      <SiteFooter />
    </>
  );
}
