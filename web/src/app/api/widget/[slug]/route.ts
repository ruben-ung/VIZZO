import { supabaseService } from "@/lib/supabase/server";

// Datele publice de afișare ale widgetului (nimic privat).
export async function GET(_: Request, ctx: RouteContext<"/api/widget/[slug]">) {
  const { slug } = await ctx.params;
  const headers = { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=60" };
  if (!/^[a-z0-9-]{2,50}$/.test(slug)) return Response.json({ error: "Clinică necunoscută." }, { status: 404, headers });
  const { data } = await supabaseService().from("clinics").select("name, greeting, accent, phone, status").eq("slug", slug).maybeSingle();
  const { status, ...pub } = data ?? { status: "paused" };
  if (status === "paused") return Response.json({ error: "Clinică necunoscută." }, { status: 404, headers });
  return Response.json(pub, { headers });
}
