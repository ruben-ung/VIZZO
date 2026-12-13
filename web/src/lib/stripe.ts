import Stripe from "stripe";

/** null când plățile online nu sunt încă configurate (STRIPE_SECRET_KEY lipsește). */
export const stripe = () => (process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null);

/** Starea abonamentului Stripe -> starea clinicii în Vizzo. */
export function clinicStatus(sub: Stripe.Subscription["status"]): "active" | "past_due" | "paused" {
  if (sub === "active" || sub === "trialing") return "active";
  if (sub === "past_due" || sub === "unpaid" || sub === "incomplete") return "past_due";
  return "paused";
}
