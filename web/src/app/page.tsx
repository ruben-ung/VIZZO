import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/Site";
import { supabaseService } from "@/lib/supabase/server";
import { loadDirectory, whenLabel } from "@/lib/directory";
import { Motion } from "./Motion";
import s from "./landing.module.css";
import h from "./home.module.css";

export const metadata: Metadata = {
  title: { absolute: "Vizzo · Programări la clinici private, oricând" },
  description: "Vezi orele libere ale medicilor și programează-te online la clinici private din România, chiar și seara sau în weekend.",
};

const STEPS = [
  ["Alegi clinica", "Cauți după oraș, specialitate sau serviciu și vezi direct prima oră liberă."],
  ["Alegi ora", "Vezi programul fiecărui medic și alegi ora care îți convine. Fără telefoane, fără așteptare."],
  ["Gata", "Programarea ajunge imediat în calendarul clinicii. O poți anula oricând din linkul primit."],
];

export default async function Home({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v.slice(0, 80) : "");
  const f = { city: one(sp.oras), kind: one(sp.tip), q: one(sp.q).trim() };
  const { entries, cities, kinds, total } = await loadDirectory(supabaseService(), f);
  const filtered = !!(f.city || f.kind || f.q);

  return (
    <>
      <SiteHeader audience="patients" />
      <Motion>
        <section className={s.hero}>
          <div className={s.heroCopy}>
            <h1 className={`${s.title} ${h.title}`} data-hero="title">Programează‑te la clinică, chiar și la 23:14.</h1>
            <form action="/#cauta" className={h.search} role="search" aria-label="Caută o clinică">
              <label className={h.field}><span>Orașul</span>
                <select name="oras" defaultValue={f.city} className={h.control}>
                  <option value="">Toate orașele</option>
                  {cities.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className={h.field}><span>Specialitatea</span>
                <select name="tip" defaultValue={f.kind} className={h.control}>
                  <option value="">Toate</option>
                  {kinds.map((k) => <option key={k} value={k}>{k[0].toUpperCase() + k.slice(1)}</option>)}
                </select>
              </label>
              <label className={h.field}><span>Serviciu, medic sau clinică</span>
                <input name="q" defaultValue={f.q} className={h.control} placeholder="ex. detartraj" />
              </label>
              <button className="btn btn-primary">Caută ore libere</button>
            </form>
          </div>
          <div className={s.art}>
            <div className={s.figure} data-hero="art">
              <Image src="/plates/illustration.png" alt="Ilustrație din hârtie tăiată: biroul recepției noaptea, cu clopoțelul, telefonul și calendarul cu ore programate." width={1240} height={1028} priority sizes="(max-width: 900px) 100vw, 50vw" />
              <span className={s.glow} data-hero="glow" aria-hidden="true" />
              <span className={s.cell} data-hero="cell" aria-hidden="true" />
              <span className={s.bubble} data-hero="bubble" aria-hidden="true"><strong>Programare confirmată</strong> mâine, 10:00</span>
            </div>
          </div>
        </section>

        <section id="cauta" className={`container ${h.results}`} aria-labelledby="res">
          <div className={h.resHead}>
            <h2 id="res" className={s.h2} data-reveal>{filtered ? "Rezultate" : "Clinici cu programare online"}</h2>
            {filtered && <Link href="/#cauta" className="btn btn-quiet btn-sm">Șterge filtrele</Link>}
          </div>
          {total === 0 ? (
            <div className={h.empty} data-reveal>
              <h3>Primele clinici se alătură acum.</h3>
              <p>Vizzo e nou. Clinicile private se adaugă pe rând, iar când clinica ta e aici te poți programa în câteva secunde, la orice oră.</p>
              <p>Lucrezi la o clinică? <Link href="/clinici">Adaug-o pe Vizzo</Link>.</p>
            </div>
          ) : entries.length === 0 ? (
            <div className={h.empty} data-reveal>
              <h3>Nicio clinică pentru căutarea asta.</h3>
              <p>Încearcă alt oraș sau un cuvânt mai general. <Link href="/#cauta">Vezi toate clinicile</Link>.</p>
            </div>
          ) : (
            <ul className={h.list} data-rule>
              {entries.map((c) => (
                <li key={c.slug} data-reveal>
                  <div className={h.info}>
                    <Link href={`/c/${c.slug}`} className={h.name}>{c.name}</Link>
                    <p>{c.kind}{c.city && ` · ${c.city}`}{c.address && ` · ${c.address}`}</p>
                  </div>
                  <div className={h.next}>
                    {c.next ? <><span>Prima oră liberă</span><strong>{whenLabel(c.next.at)}</strong><em>{c.next.doctor}</em></> : <span>Fără ore libere online în zilele următoare</span>}
                  </div>
                  <Link href={`/c/${c.slug}#programare`} className="btn btn-primary">Programează-te</Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section id="cum" className={`container ${s.split}`} aria-labelledby="how">
          <h2 id="how" className={s.h2} data-reveal>Cum funcționează</h2>
          <ol className={s.steps} data-rule>
            {STEPS.map(([t, p], i) => (
              <li key={t} data-reveal>
                <span className={`${s.n} num`}>{String(i + 1).padStart(2, "0")}</span>
                <div><h3>{t}</h3><p>{p}</p></div>
                <span />
              </li>
            ))}
          </ol>
        </section>

        <section className={s.close} aria-labelledby="close">
          <div className={`container ${s.closeInner}`}>
            <p className={`${s.clock} num`} aria-hidden="true">23:14</p>
            <div>
              <h2 id="close" className={s.closeTitle}>Ai o clinică? Primește programări și când recepția e închisă.</h2>
              <Link href="/clinici" className="btn btn-accent">Vizzo pentru clinici</Link>
            </div>
          </div>
        </section>
      </Motion>
      <SiteFooter />
    </>
  );
}
