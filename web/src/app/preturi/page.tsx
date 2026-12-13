import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/Site";
import { PRICING } from "@/lib/pricing";
import s from "./preturi.module.css";

export const metadata: Metadata = { title: "Prețuri", description: "Un singur plan: instalare făcută de noi și abonament lunar, fără contract pe termen lung." };

const INCLUDED = [
  ["Asistent AI în română, 24/7", "Răspunde din datele clinicii: program, prețuri, medici, întrebări frecvente."],
  ["Programări reale, pe fiecare medic", "Vede orele libere ale fiecăruia și nu dă niciodată aceeași oră de două ori."],
  ["Panou pentru recepție", "Orarul zilei, programări telefonice, anulări, pacienți de sunat înapoi."],
  ["Pe site-ul existent sau pagină nouă", "Un rând de cod pe site-ul clinicii, sau pagina clinicii generată de Vizzo."],
  ["Link de anulare pentru pacient", "Pacientul își anulează singur programarea, iar ora se eliberează imediat."],
  ["Instalare și configurare făcute de noi", "Completăm medicii, programul și prețurile împreună cu tine."],
];

export default function Pricing() {
  return (
    <>
      <SiteHeader />
      <main className="container">
        <section className={s.hero}>
          <h1 className={s.title}>Un singur plan. Tot ce face o recepție bună.</h1>
          <p className={s.lead}>Fără contract pe termen lung. Anulezi oricând, cu 30 de zile înainte.</p>
        </section>
        <section className={s.plan} aria-label="Plan">
          <div className={s.price}>
            <div><p className={s.label}>Instalare, o singură dată</p><p className={s.amount}>{PRICING.setup}</p></div>
            <div><p className={s.label}>Abonament</p><p className={s.amount}>{PRICING.monthly}<span> / lună / clinică</span></p></div>
            <p className={s.note}>{PRICING.note} O locație suplimentară sau mai mult de 10 medici: <Link href="/demo">cere o ofertă</Link>.</p>
            <Link href="/demo" className="btn btn-primary">Programează o demonstrație</Link>
          </div>
          <ol className={s.list}>
            {INCLUDED.map(([h, p], i) => (
              <li key={h}><span className="num">{String(i + 1).padStart(2, "0")}</span><div><strong>{h}</strong><p>{p}</p></div></li>
            ))}
          </ol>
        </section>
        <section className={s.faq}>
          <h2 className={s.h2}>Întrebări</h2>
          <dl>
            <div><dt>Cine plătește costul AI-ului?</dt><dd>E inclus în abonament. Nu primești facturi separate.</dd></div>
            <div><dt>Unde sunt datele pacienților?</dt><dd>Pe servere din Uniunea Europeană. Semnăm cu clinica un acord de prelucrare a datelor (GDPR).</dd></div>
            <div><dt>Ce se întâmplă dacă asistentul nu știe un răspuns?</dt><dd>Spune sincer că nu știe, cere numărul pacientului și îl trece la „De sunat înapoi” în panou.</dd></div>
            <div><dt>Pot încerca înainte?</dt><dd>Da. La demonstrație îl configurăm pe clinica ta și îl încerci ca un pacient.</dd></div>
          </dl>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
