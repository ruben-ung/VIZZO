import { stripe, clinicStatus } from "@/lib/stripe";
import { supabaseService } from "@/lib/supabase/server";

// Stripe -> Vizzo: ține starea clinicii sincronizată cu abonamentul. Semnătura e verificată.
export async function POST(req: Request) {
  const s = stripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!s || !secret) return new Response("Stripe nu e configurat", { status: 501 });
  let event;
  try {
    event = s.webhooks.constructEvent(await req.text(), req.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return new Response("Semnătură invalidă", { status: 400 });
  }
  const db = supabaseService();
  if (event.type === "checkout.session.completed") {
    const ss = event.data.object;
    if (ss.client_reference_id && typeof ss.subscription === "string") {
      await db.from("clinics").update({ stripe_subscription_id: ss.subscription, stripe_customer_id: typeof ss.customer === "string" ? ss.customer : null, status: "active" }).eq("id", ss.client_reference_id);
    }
  } else if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const sub = event.data.object;
    const id = sub.metadata?.clinic_id;
    if (id) await db.from("clinics").update({ status: clinicStatus(sub.status), stripe_subscription_id: sub.id }).eq("id", id);
  }
  return Response.json({ received: true });
}
