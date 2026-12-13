import Link from "next/link";
import { Logo } from "./Logo";
import s from "./site.module.css";

// Două audiențe: pacienții (prima pagină) și clinicile (/clinici, prețuri, demo).
export function SiteHeader({ audience = "clinics" }: { audience?: "patients" | "clinics" }) {
  const patients = audience === "patients";
  return (
    <header className={s.headerWrap}>
      <div className={`container ${s.header}`}>
        <Logo href={patients ? "/" : "/clinici"} />
        <nav aria-label="Principal" className={s.nav}>
          {patients ? (
            <>
              <Link href="/#cauta">Găsește o clinică</Link>
              <Link href="/#cum">Cum funcționează</Link>
              <Link href="/clinici">Pentru clinici</Link>
            </>
          ) : (
            <>
              <Link href="/clinici#cum-functioneaza">Produs</Link>
              <Link href="/preturi">Prețuri</Link>
              <Link href="/">Pentru pacienți</Link>
              <Link href="/login">Intră în cont</Link>
            </>
          )}
        </nav>
        {patients
          ? <Link href="/#cauta" className={`btn btn-primary ${s.cta}`}>Programează-te</Link>
          : <Link href="/demo" className={`btn btn-primary ${s.cta}`}>Programează o demonstrație</Link>}
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className={s.footer}>
      <div className={`container ${s.footGrid}`}>
        <div className={s.footBrand}><Logo /><p>Programări la clinici private, oricând, chiar și la 23:14. Făcut în România.</p></div>
        <nav aria-label="Pacienți"><strong>Pacienți</strong><Link href="/#cauta">Găsește o clinică</Link><Link href="/#cum">Cum funcționează</Link></nav>
        <nav aria-label="Clinici"><strong>Clinici</strong><Link href="/clinici">Vizzo pentru clinici</Link><Link href="/preturi">Prețuri</Link><Link href="/demo">Demonstrație</Link><Link href="/login">Intră în cont</Link></nav>
        <nav aria-label="Legal"><strong>Legal</strong><Link href="/termeni">Termeni</Link><Link href="/confidentialitate">Confidențialitate și GDPR</Link><a href="mailto:contact@vizzo.ro">contact@vizzo.ro</a></nav>
      </div>
      <div className={`container ${s.legal}`}><span>© {new Date().getFullYear()} Vizzo</span><span>Datele stau pe servere din Uniunea Europeană.</span></div>
    </footer>
  );
}
