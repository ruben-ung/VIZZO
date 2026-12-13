import { NextResponse } from "next/server";
import { supabaseUser } from "@/lib/supabase/server";

// Întoarcerea de la Google / din linkul de pe email: schimbă codul pe sesiune.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/app";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/app"; // fără redirect către alte site-uri
  if (code) {
    const { error } = await (await supabaseUser()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safeNext, url.origin));
  }
  return NextResponse.redirect(new URL("/login?eroare=1", url.origin));
}
