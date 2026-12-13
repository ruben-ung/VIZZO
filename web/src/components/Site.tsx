import Link from "next/link";
import { Logo } from "./Logo";
import s from "./site.module.css";

export function SiteHeader() {
  return (
    <header className={s.headerWrap}>
      <div className={`container ${s.header}`}>
        <Logo />
        <nav aria-label="Principal" className={s.nav}>
          <Link href="/#cum-functioneaza">Produs</Link>
          <Link href="/preturi">Prețuri</Link>
          <Link href="/#pentru-clinici">Clinici</Link>
          <Link href="/login">Intră în cont</Link>
        </nav>
        <Link href="/demo" className={`btn btn-primary ${s.cta}`}>Programează o demonstrație</Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className={s.footer}>
      <div className={`container ${s.footGrid}`}>
        <div className={s.footBrand}><Logo /><p>Recepția care nu închide niciodată. Făcut în România, pentru clinicile din România.</p></div>
        <nav aria-label="Produs"><strong>Produs</strong><Link href="/#cum-functioneaza">Cum funcționează</Link><Link href="/preturi">Prețuri</Link><Link href="/demo">Demonstrație</Link></nav>
        <nav aria-label="Cont"><strong>Cont</strong><Link href="/login">Intră în cont</Link><a href="mailto:contact@vizzo.ro">contact@vizzo.ro</a></nav>
        <nav aria-label="Legal"><strong>Legal</strong><Link href="/termeni">Termeni</Link><Link href="/confidentialitate">Confidențialitate și GDPR</Link></nav>
      </div>
      <div className={`container ${s.legal}`}><span>© {new Date().getFullYear()} Vizzo</span><span>Datele stau pe servere din Uniunea Europeană.</span></div>
    </footer>
  );
}
