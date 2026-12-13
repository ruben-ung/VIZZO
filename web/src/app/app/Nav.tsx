"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import s from "./app.module.css";

const icons: Record<string, React.ReactNode> = {
  today: <path d="M4 6h16M4 6v13h16V6M8 3v5M16 3v5M8 13h3v3H8z" />,
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
  chat: <path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 20 12z" />,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  clinic: <path d="M3 21h18M5 21V7l7-4 7 4v14M10 21v-5h4v5M12 8v4M10 10h4" />,
  code: <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13 5l-2 14" />,
  team: <path d="M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M22 19v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8" />,
  card: <path d="M2 7h20v12H2zM2 11h20M6 15h4" />,
  shield: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />,
};

export function Nav({ callbacks, owner, admin }: { callbacks: number; owner: boolean; admin: boolean }) {
  const path = usePathname();
  const items = [
    { href: "/app", label: "Azi", icon: "today" },
    { href: "/app/programari", label: "Programări", icon: "list" },
    { href: "/app/apeluri", label: "De sunat înapoi", icon: "phone", badge: callbacks },
    { href: "/app/conversatii", label: "Conversații", icon: "chat" },
    { href: "/app/rapoarte", label: "Rapoarte", icon: "chart" },
    { href: "/app/clinica", label: "Datele clinicii", icon: "clinic" },
    { href: "/app/instalare", label: "Pune pe site", icon: "code" },
    ...(owner ? [{ href: "/app/echipa", label: "Echipa", icon: "team" }, { href: "/app/abonament", label: "Abonament", icon: "card" }] : []),
    ...(admin ? [{ href: "/admin", label: "Admin platformă", icon: "shield" }] : []),
  ];
  return (
    <nav aria-label="Panou" className={s.nav}>
      {items.map((i) => {
        const active = i.href === "/app" ? path === "/app" : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} className={s.navItem} aria-current={active ? "page" : undefined}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[i.icon]}</svg>
            <span>{i.label}</span>
            {!!i.badge && <span className={s.badge} aria-label={`${i.badge} noi`}>{i.badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
