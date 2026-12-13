import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;

/** Client cu sesiunea utilizatorului: respectă regulile RLS (vede doar clinicile lui). */
export async function supabaseUser() {
  const store = await cookies();
  return createServerClient(url(), process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // apelat dintr-un Server Component: proxy.ts reîmprospătează sesiunea
        }
      },
    },
  });
}

/** Client de serviciu: ocolește RLS. Doar pe server, doar după verificări explicite (chat public, webhook, admin). */
export function supabaseService() {
  return createClient(url(), process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
}
