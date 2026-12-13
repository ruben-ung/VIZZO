import Link from "next/link";

export function Logo({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className="logo" aria-label="Vizzo, pagina principală" style={{ color: light ? "#fff" : "var(--ink)" }}>
      vizzo
    </Link>
  );
}
