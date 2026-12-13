import { NextResponse } from "next/server";
import { requireClinic } from "@/lib/data";
import { stripe } from "@/lib/stripe";
import { supabaseService } from "@/lib/supabase/server";

// Abonare cu cardul (Stripe Checkout). Doar administratorul clinicii.
export async function POST(req: Request) {
  const c = await requireClinic();
  const s = stripe();
  const back = new URL("/app/abonament", req.url);
  if (c.role !== "owner" || !s || !process.env.STRIPE_PRICE_ID) return NextResponse.redirect(back, 303);
  let customer = c.clinic.stripe_customer_id;
  if (!customer) {
    customer = (await s.customers.create({ name: c.clinic.name, email: c.user.email, metadata: { clinic_id: c.clinic.id } })).id;
    await supabaseService().from("clinics").update({ stripe_customer_id: customer }).eq("id", c.clinic.id);
  }
  const session = await s.checkout.sessions.create({
    mode: "subscription", customer, client_reference_id: c.clinic.id, locale: "ro",
    line_items: [{ price: process.env.STRIPE_PRICE_ID, quantity: 1 }],
    subscription_data: { metadata: { clinic_id: c.clinic.id } },
    success_url: `${back.origin}/app/abonament?plata=ok`, cancel_url: back.toString(),
    allow_promotion_codes: true, billing_address_collection: "required", tax_id_collection: { enabled: true },
  });
  return NextResponse.redirect(session.url!, 303);
}
