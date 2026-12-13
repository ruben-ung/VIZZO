import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { LoginForm } from "./LoginForm";
import s from "./login.module.css";

export const metadata: Metadata = { title: "Intră în cont" };

export default async function Login({ searchParams }: PageProps<"/login">) {
  const { next, eroare } = await searchParams;
  return (
    <main className={s.page}>
      <div className={s.card}>
        <Logo />
        <h1 className={s.title}>Intră în contul clinicii</h1>
        <p className={s.lead}>Folosește adresa de email cu care ai fost invitat sau cu care ai creat clinica.</p>
        {eroare && <p className="notice notice-err" role="alert">Linkul a expirat sau nu e valid. Încearcă din nou.</p>}
        <LoginForm next={typeof next === "string" ? next : "/app"} />
      </div>
      <p className={s.foot}>Nu ai cont? <a href="/demo">Programează o demonstrație</a> și îți pregătim clinica.</p>
    </main>
  );
}
