"use client";
import { useActionState } from "react";
import type { Result } from "../actions";
import { WEEK_ORDER, type Hours } from "@/lib/scheduling";
import f from "./clinica.module.css";

/** Formular cu stare: arată „Salvat” sau eroarea lângă buton. */
export function SaveForm({ action, children, submit = "Salvează", className }: {
  action: (s: Result, d: FormData) => Promise<Result>; children: React.ReactNode; submit?: string; className?: string;
}) {
  const [state, run, pending] = useActionState<Result, FormData>(action, null);
  return (
    <form action={run} className={className ?? f.form}>
      {children}
      <div className={f.submit}>
        <button className="btn btn-primary" disabled={pending}>{pending ? "Se salvează…" : submit}</button>
        {state?.ok && <span className={f.ok} role="status">{state.ok}</span>}
        {state?.error && <span className={f.err} role="alert">{state.error}</span>}
      </div>
    </form>
  );
}

const LABEL: Record<string, string> = { lu: "Luni", ma: "Marți", mi: "Miercuri", jo: "Joi", vi: "Vineri", sa: "Sâmbătă", du: "Duminică" };

export function HoursFields({ hours }: { hours: Hours }) {
  return (
    <fieldset className={f.hours}>
      <legend>Program <small>(gol = închis; ex. 09:00-17:00)</small></legend>
      {WEEK_ORDER.map((d) => (
        <label key={d}>
          <span>{LABEL[d]}</span>
          <input className="input num" name={`h_${d}`} defaultValue={hours[d] ?? ""} placeholder="închis" pattern="\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}" inputMode="numeric" />
        </label>
      ))}
    </fieldset>
  );
}
