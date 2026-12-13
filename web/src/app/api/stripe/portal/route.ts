import { NextResponse } from "next/server";
import { requireClinic } from "@/lib/data";
import { stripe } from "@/lib/stripe";

// Portalul Stripe: card, facturi, anulare.
export async function POST(req: Request) {
  const c = await requireClinic();
  const s = stripe();
  const back = new URL("/app/abonament", req.url);
  if (c.role !== "owner" || !s || !c.clinic.stripe_customer_id) return NextResponse.redirect(back, 303);
  const portal = await s.billingPortal.sessions.create({ customer: c.clinic.stripe_customer_id, return_url: back.toString(), locale: "ro" });
  return NextResponse.redirect(portal.url, 303);
}
