"use client";
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Mișcarea paginii principale, orchestrată într-un singur loc.
// Conținutul e vizibil implicit; animăm doar când utilizatorul nu a cerut mișcare redusă.
export function Motion({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(root);

      // 1. Primul ecran: telefonul se aprinde la 23:14, apare notificarea, iar ora se umple în calendar.
      const hero = gsap.timeline({ delay: 0.5 });
      hero
        .fromTo(q("[data-hero='glow']"), { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: "power2.out" })
        .fromTo(q("[data-hero='bubble']"), { autoAlpha: 0, y: 12, scale: 0.85 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.6)" }, "+=0.15")
        .fromTo(q("[data-hero='cell']"), { autoAlpha: 0, scale: 0 }, { autoAlpha: 1, scale: 1, duration: 0.45, ease: "back.out(2)" }, "+=0.35")
        .to(q("[data-hero='glow']"), { opacity: 0.55, duration: 1.4, ease: "sine.inOut", repeat: -1, yoyo: true });

      // 2. Liniile de deasupra listelor se desenează de la stânga la dreapta.
      q("[data-rule]").forEach((el) => {
        gsap.fromTo(el, { "--rule-w": "0%" }, { "--rule-w": "100%", duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 85%", once: true } });
      });

      // 3. Titluri și rânduri: apar pe rând când ajungi la ele.
      gsap.set(q("[data-reveal]"), { autoAlpha: 0, y: 24 });
      ScrollTrigger.batch(q("[data-reveal]"), {
        start: "top 88%",
        once: true,
        onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.08 }),
      });

      // 4. Panoul recepției: programările de azi apar una câte una.
      const seq = q("[data-seq]");
      if (seq.length) {
        gsap.from(seq, {
          autoAlpha: 0, x: -16, duration: 0.45, ease: "power3.out", stagger: 0.12,
          scrollTrigger: { trigger: seq[0], start: "top 80%", once: true },
        });
      }
    });
  }, { scope: root });

  return <main ref={root}>{children}</main>;
}
