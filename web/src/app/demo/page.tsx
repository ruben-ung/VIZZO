import type { Metadata } from "next";
import { SiteHeader, SiteFooter } from "@/components/Site";
import { DemoForm } from "./DemoForm";
import s from "./demo.module.css";

export const metadata: Metadata = { title: "Programează o demonstrație", description: "20 de minute în care vezi asistentul Vizzo răspunzând cu datele clinicii tale." };

export default function Demo() {
  return (
    <>
      <SiteHeader />
      <main className={`container ${s.page}`}>
        <div className={s.copy}>
          <h1 className={s.title}>Vezi Vizzo lucrând cu datele clinicii tale.</h1>
          <p className={s.lead}>O demonstrație durează 20 de minute, la tine la clinică sau online.</p>
          <ol className={s.steps}>
            <li><span className="num">01</span><p>Ne spui medicii, programul și prețurile.</p></li>
            <li><span className="num">02</span><p>Pregătim asistentul pe clinica ta, înainte de întâlnire.</p></li>
            <li><span className="num">03</span><p>Îl încerci ca un pacient, de pe telefonul tău, și vezi programarea apărând în panou.</p></li>
          </ol>
        </div>
        <div className={s.card}><DemoForm /></div>
      </main>
      <SiteFooter />
    </>
  );
}
