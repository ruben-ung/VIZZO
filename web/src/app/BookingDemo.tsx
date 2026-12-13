"use client";
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import s from "./landing.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const DOCS = ["Dr. Ionescu", "Dr. Marin", "Dr. Pop"];
const HOURS = ["09:00", "10:00", "11:00", "12:00"];
// Date demonstrative (clinică fictivă). [rând, coloană] -> pacient
const BUSY: Record<string, string> = { "0-0": "Ana P. · consultație", "1-0": "Mihai R. · plombă", "0-2": "Elena D. · radiografie", "2-2": "Radu S. · canal", "3-1": "Ioana T. · albire" };

// Secvența-semnătură: mesaj -> ore propuse -> alegere -> programarea zboară în coloana medicului.
export function BookingDemo() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(root);
      const ticket = q("[data-ticket]")[0] as HTMLElement;
      const target = q("[data-target]")[0] as HTMLElement;
      const from = q("[data-pick]")[0] as HTMLElement;
      const box = root.current!.getBoundingClientRect();
      const a = from.getBoundingClientRect(), b = target.getBoundingClientRect();
      gsap.set(ticket, { left: a.left - box.left, top: a.top - box.top, width: a.width, height: a.height });

      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top 70%", once: true } });
      tl.from(q("[data-msg='user']"), { autoAlpha: 0, y: 12, duration: 0.4, ease: "power3.out" })
        .from(q("[data-msg='bot']"), { autoAlpha: 0, y: 12, duration: 0.4, ease: "power3.out" }, "+=0.5")
        .from(q("[data-chip]"), { autoAlpha: 0, y: 8, stagger: 0.08, duration: 0.3, ease: "power3.out" }, "-=0.1")
        .to(from, { backgroundColor: "#1f6b52", color: "#fff", borderColor: "#1f6b52", duration: 0.25 }, "+=0.5")
        .from(q("[data-msg='confirm']"), { autoAlpha: 0, y: 12, duration: 0.4, ease: "power3.out" }, "+=0.2")
        .set(ticket, { autoAlpha: 1 })
        .to(ticket, {
          left: b.left - box.left, top: b.top - box.top, width: b.width, height: b.height,
          duration: 0.9, ease: "power3.inOut",
        })
        .to(target, { autoAlpha: 1, duration: 0.01 })
        .to(ticket, { autoAlpha: 0, duration: 0.2 })
        .from(target, { boxShadow: "0 0 0 6px rgba(31,107,82,.25)", duration: 0.8, ease: "power2.out" }, "<")
        .from(q("[data-count]"), { textContent: 5, snap: { textContent: 1 }, duration: 0.3 }, "<");
      gsap.set(target, { autoAlpha: 0 });
    });
  }, { scope: root });

  return (
    <div ref={root} className={s.demo}>
      <div className={s.chat} aria-label="Exemplu de conversație în chat">
        <div className={s.chatHead}><span className={s.chatMark}>Z</span><div><strong>Clinica Zâmbet</strong><span>Răspunde acum, inclusiv noaptea</span></div></div>
        <div className={s.chatLog}>
          <p className={s.time}>23:14</p>
          <p className={s.user} data-msg="user">Bună seara! Aveți loc mâine pentru un detartraj?</p>
          <div data-msg="bot" className={s.bot}>
            <p>Bună seara! Dr. Ioana Marin are liber mâine la:</p>
            <div className={s.chips}>
              <span data-chip>09:00</span><span data-chip data-pick>10:00</span><span data-chip>11:00</span>
            </div>
          </div>
          <p className={`${s.bot} ${s.confirm}`} data-msg="confirm">Programare înregistrată: mâine, 10:00, Dr. Ioana Marin, detartraj.</p>
        </div>
      </div>

      <div className={s.cal} aria-label="Exemplu de calendar al recepției">
        <div className={s.calHead}><strong>Mâine</strong><span><span data-count className="num">6</span> programări</span></div>
        <div className={s.calGrid} role="table">
          <div role="row" className={s.calRow}><span role="columnheader" />{DOCS.map((d) => <span role="columnheader" key={d} className={s.calDoc}>{d}</span>)}</div>
          {HOURS.map((h, r) => (
            <div role="row" key={h} className={s.calRow}>
              <span role="rowheader" className={`${s.calTime} num`}>{h}</span>
              {DOCS.map((d, c) => {
                const busy = BUSY[`${r}-${c}`];
                const isTarget = r === 1 && c === 1;
                return (
                  <span role="cell" key={d} className={s.calCell}>
                    {busy && <span className={s.appt}>{busy}</span>}
                    {isTarget && <span className={`${s.appt} ${s.apptNew}`} data-target>Maria V. · detartraj<em>Asistent</em></span>}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <span className={`${s.appt} ${s.apptNew} ${s.ticket}`} data-ticket aria-hidden="true">Maria V. · detartraj<em>Asistent</em></span>
    </div>
  );
}
