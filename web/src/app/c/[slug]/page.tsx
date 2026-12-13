import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { notFound } from "next/navigation";
import { supabaseService } from "@/lib/supabase/server";
import { loadBundle } from "@/lib/data";
import { clinicNow, freeSlots, WEEK_ORDER } from "@/lib/scheduling";
import { OpenChat } from "./OpenChat";
import { BookingPicker } from "./BookingPicker";
import s from "./clinic.module.css";

const DAY: Record<string, string> = { lu: "Luni", ma: "Marți", mi: "Miercuri", jo: "Joi", vi: "Vineri", sa: "Sâmbătă", du: "Duminică" };

async function get(slug: string) {
  if (!/^[a-z0-9-]{2,50}$/.test(slug)) return null;
  const b = await loadBundle(supabaseService(), { slug });
  return b && b.clinic.status !== "paused" ? b : null;
}

export async function generateMetadata({ params }: PageProps<"/c/[slug]">): Promise<Metadata> {
  const b = await get((await params).slug);
  return b ? { title: { absolute: b.clinic.name }, description: b.clinic.tagline || `Programări online la ${b.clinic.name}.` } : {};
}

// Pagina publică a clinicii, generată din datele ei. Varianta „clinica nu are site”.
export default async function ClinicPage({ params }: PageProps<"/c/[slug]">) {
  const { slug } = await params;
  const b = await get(slug);
  if (!b) notFound();
  const { clinic, locations, staff, services } = b;
  const slots = freeSlots(clinic, staff, b.booked, b.timeOff, clinicNow(), clinic.booking_days).slice(0, 300);
  return (
    <div className={s.page} style={{ ["--brand" as string]: clinic.accent }}>
      <header className={`container ${s.top}`}>
        <span className={s.name}>{clinic.name}</span>
        {clinic.phone && <a className="btn btn-ghost btn-sm" href={`tel:${clinic.phone.replace(/\s/g, "")}`}>{clinic.phone}</a>}
      </header>
      <main>
        <section className={`container ${s.hero}`}>
          <p className={s.kind}>{clinic.kind}</p>
          <h1 className={s.title}>{clinic.tagline || clinic.name}</h1>
          <div className={s.actions}>
            <a className="btn btn-accent" style={{ background: "var(--brand)" }} href="#programare">Alege o oră</a>
            <OpenChat />
          </div>
          <p className={s.hint}>Programare online la orice oră. Pentru întrebări, asistentul virtual vă răspunde imediat.</p>
        </section>

        <section id="programare" className={`container ${s.block}`} aria-labelledby="pg">
          <h2 id="pg" className={s.h2}>Programează‑te online</h2>
          <BookingPicker slug={slug} slots={slots.map((x) => ({ staffId: x.staff_id, at: x.starts_at }))}
            staff={staff.filter((m) => m.active).map((m) => ({ id: m.id, name: m.name, role: m.role }))}
            services={services.map((x) => x.name)} siteUrl={process.env.NEXT_PUBLIC_SITE_URL || ""} />
        </section>

        {services.length > 0 && (
          <section className={`container ${s.block}`} aria-labelledby="pr">
            <h2 id="pr" className={s.h2}>Servicii și prețuri</h2>
            <ul className={s.rows}>
              {services.map((x) => <li key={x.id}><span>{x.name}</span><span className="num">{x.price}</span></li>)}
            </ul>
            <p className={s.hint}>Prețurile sunt orientative; prețul final se stabilește la consultație.</p>
          </section>
        )}

        {staff.some((m) => m.active) && (
          <section className={`container ${s.block}`} aria-labelledby="ec">
            <h2 id="ec" className={s.h2}>Echipa</h2>
            <ul className={s.team}>
              {staff.filter((m) => m.active).map((m) => <li key={m.id}><strong>{m.name}</strong><span>{m.role}</span></li>)}
            </ul>
          </section>
        )}

        {locations.length > 0 && (
          <section className={`container ${s.block}`} aria-labelledby="loc">
            <h2 id="loc" className={s.h2}>{locations.length > 1 ? "Locații și program" : "Unde ne găsiți"}</h2>
            <div className={s.locs}>
              {locations.map((l) => (
                <div key={l.id} className={s.loc}>
                  <h3>{l.name}</h3>
                  <p><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.address)}`} target="_blank" rel="noopener">{l.address}</a></p>
                  {l.details && <p className={s.hint}>{l.details}</p>}
                  <dl className={s.hours}>{WEEK_ORDER.map((d) => <div key={d}><dt>{DAY[d]}</dt><dd className="num">{l.hours[d] || "închis"}</dd></div>)}</dl>
                </div>
              ))}
            </div>
          </section>
        )}

        {clinic.faq.length > 0 && (
          <section className={`container ${s.block}`} aria-labelledby="faq">
            <h2 id="faq" className={s.h2}>Întrebări frecvente</h2>
            <div className={s.faq}>{clinic.faq.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
          </section>
        )}
      </main>
      <footer className={`container ${s.foot}`}>
        <span>{clinic.name}{clinic.email && <> · <a href={`mailto:${clinic.email}`}>{clinic.email}</a></>}</span>
        <Link href="/">Programări online prin Vizzo</Link>
      </footer>
      <Script src="/widget.js" data-clinic={slug} strategy="afterInteractive" />
    </div>
  );
}
