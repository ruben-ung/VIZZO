"use client";
import { useActionState } from "react";
import { requestDemo } from "./actions";
import type { Result } from "../app/actions";
import s from "./demo.module.css";

export function DemoForm() {
  const [state, action, pending] = useActionState<Result, FormData>(requestDemo, null);
  if (state?.ok) return <div className={`notice notice-ok ${s.done}`} role="status"><strong>Cererea a ajuns la noi.</strong> {state.ok}</div>;
  return (
    <form action={action} className={s.form}>
      <div className={s.two}>
        <label className="field"><span>Numele clinicii</span><input className="input" name="clinic" required autoComplete="organization" /></label>
        <label className="field"><span>Orașul</span><input className="input" name="city" autoComplete="address-level2" /></label>
        <label className="field"><span>Numele tău</span><input className="input" name="person" required autoComplete="name" /></label>
        <label className="field"><span>Telefon</span><input className="input" name="phone" type="tel" required autoComplete="tel" placeholder="07xx xxx xxx" /></label>
      </div>
      <label className="field"><span>Email <small>(opțional)</small></span><input className="input" name="email" type="email" autoComplete="email" /></label>
      <label className="field"><span>Ce te interesează? <small>(opțional)</small></span><textarea className="input" name="message" rows={3} placeholder="Câți medici aveți, aveți deja site, ce vă supără la programări…" /></label>
      <label className={s.trap} aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      {state?.error && <p className="notice notice-err" role="alert">{state.error}</p>}
      <button className="btn btn-primary" disabled={pending}>{pending ? "Se trimite…" : "Trimite cererea"}</button>
      <p className={s.fine}>Te sunăm noi. Datele sunt folosite doar ca să te contactăm despre Vizzo.</p>
    </form>
  );
}
