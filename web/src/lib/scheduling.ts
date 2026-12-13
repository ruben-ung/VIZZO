// Logica de programări (portată din prototipul testat): ore libere per medic, instrucțiunile AI, coduri de acțiune.
// Toate orele sunt „ora clinicii” (Europe/Bucharest). Le ținem ca Date „de perete” citite cu getUTC*,
// ca să nu depindem de fusul orar al serverului (Vercel rulează pe UTC).

export type Hours = Partial<Record<DayKey, string | null>>;
export type DayKey = "du" | "lu" | "ma" | "mi" | "jo" | "vi" | "sa";
export const DAY_KEYS: DayKey[] = ["du", "lu", "ma", "mi", "jo", "vi", "sa"]; // index = getUTCDay()
export const DAY_NAMES = ["duminică", "luni", "marți", "miercuri", "joi", "vineri", "sâmbătă"];
export const WEEK_ORDER: DayKey[] = ["lu", "ma", "mi", "jo", "vi", "sa", "du"];

export type Clinic = {
  id: string; slug: string; name: string; kind: string; phone: string; email: string;
  slot_minutes: number; booking_days: number;
  faq: { q: string; a: string }[]; rules: string[];
};
export type Location = { id: string; name: string; address: string; details: string; hours: Hours };
export type Staff = { id: string; name: string; role: string; location_id: string | null; hours: Hours; active: boolean };
export type Service = { id: string; name: string; price: string; location_ids: string[] };
export type TimeOff = { staff_id: string; from_day: string; to_day: string };
export type Booked = { staff_id: string; starts_at: string };
export type Slot = { staff_id: string; location_id: string | null; starts_at: string };

const pad = (n: number) => String(n).padStart(2, "0");
export const ymd = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
export const hm = (d: Date) => `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
export const stamp = (d: Date) => `${ymd(d)} ${hm(d)}`;
/** Momentul de acum `days` zile, ISO (pentru filtre pe created_at). */
export const daysAgoIso = (days: number) => new Date(Date.now() - days * 864e5).toISOString();

/** Ora curentă în România, ca Date „de perete”. */
export function clinicNow(at = new Date()): Date {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Bucharest", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(at).map((x) => [x.type, x.value]),
  );
  return new Date(Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute));
}

/** "09:00-17:30" -> [540, 1050] minute de la miezul nopții; null dacă e închis sau scris greșit. */
export function parseRange(r: string | null | undefined): [number, number] | null {
  const m = /^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/.exec((r || "").trim());
  if (!m) return null;
  const a = +m[1] * 60 + +m[2], b = +m[3] * 60 + +m[4];
  return a < b && b <= 24 * 60 ? [a, b] : null;
}

/** Orele libere ale fiecărui medic activ, din următoarele `days` zile. Nu propunem ore din următoarea oră. */
export function freeSlots(
  clinic: Pick<Clinic, "slot_minutes">, staff: Staff[], booked: Booked[], timeOff: TimeOff[],
  now: Date, days: number,
): Slot[] {
  const taken = new Set(booked.map((b) => `${b.staff_id}|${b.starts_at}`));
  const step = clinic.slot_minutes;
  const out: Slot[] = [];
  for (const m of staff) {
    if (!m.active) continue;
    for (let i = 0; i < days; i++) {
      const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + i));
      const key = ymd(day);
      if (timeOff.some((t) => t.staff_id === m.id && t.from_day <= key && key <= t.to_day)) continue;
      const range = parseRange(m.hours[DAY_KEYS[day.getUTCDay()]]);
      if (!range) continue;
      for (let min = range[0]; min + step <= range[1]; min += step) {
        const start = new Date(day.getTime() + min * 60_000);
        if (start.getTime() - now.getTime() < 60 * 60_000) continue;
        const starts_at = stamp(start);
        if (!taken.has(`${m.id}|${starts_at}`)) out.push({ staff_id: m.id, location_id: m.location_id, starts_at });
      }
    }
  }
  return out.sort((a, b) => a.starts_at.localeCompare(b.starts_at) || a.staff_id.localeCompare(b.staff_id));
}

/** Coduri scurte pentru medici în instrucțiuni (m1, m2…): AI-ul copiază greu UUID-uri. */
export const staffCode = (staff: Staff[], id: string) => `m${staff.findIndex((s) => s.id === id) + 1}`;
export const staffByCode = (staff: Staff[], code: string) => staff[Number(/^m(\d+)$/.exec(code)?.[1] ?? 0) - 1];

export function buildPrompt(
  c: Clinic, locations: Location[], staff: Staff[], services: Service[], slots: Slot[], now: Date,
): string {
  const program = (h: Hours) => WEEK_ORDER.map((z) => `${z} ${h[z] || "închis"}`).join(", ");
  const locName = (id: string | null) => locations.find((l) => l.id === id)?.name || "-";
  const active = staff.filter((s) => s.active);
  const lines = (xs: string[], empty: string) => (xs.length ? xs.join("\n") : empty);

  const byDay: Record<string, string[]> = {};
  for (const s of slots) {
    const [zi, ora] = s.starts_at.split(" ");
    (byDay[`${staffCode(staff, s.staff_id)}|${zi}`] ??= []).push(ora);
  }
  const ore = Object.entries(byDay).map(([k, o]) => {
    const [code, zi] = k.split("|");
    return `- ${code}, ${zi} (${DAY_NAMES[new Date(zi + "T12:00Z").getUTCDay()]}): ${o.join(", ")}`;
  });

  return `Ești asistentul virtual al firmei ${c.name} (${c.kind}). Azi este ${DAY_NAMES[now.getUTCDay()]}, ${ymd(now)}, ora ${hm(now)}.
Răspunde scurt, politicos, în limba română, cu „dumneavoastră”. Folosește DOAR informațiile de mai jos.
Dacă nu știi ceva, spune sincer și oferă legătura cu un coleg. Nu inventa prețuri, ore, persoane sau servicii.
Telefon: ${c.phone || "-"}. Email: ${c.email || "-"}.
${c.rules.map((r) => "- " + r).join("\n")}

LOCAȚII:
${lines(locations.map((l) => `- ${l.name}: ${l.address}. Program: ${program(l.hours)}.${l.details ? " " + l.details : ""}`), "- (nespecificat)")}

ECHIPA (alege persoana potrivită serviciului, după rol; pacientul poate cere pe cineva anume):
${lines(active.map((m) => `- ${m.name} (cod: ${staffCode(staff, m.id)}), ${m.role}, la ${locName(m.location_id)}. Program: ${program(m.hours)}.`), "- (nespecificat)")}

SERVICII ȘI PREȚURI:
${lines(services.map((s) => `- ${s.name}: ${s.price || "preț la consultație"}${s.location_ids.length ? ` (doar la: ${s.location_ids.map(locName).join(", ")})` : ""}`), "- (nespecificat)")}

ÎNTREBĂRI FRECVENTE:
${lines(c.faq.map((f) => `Î: ${f.q}\nR: ${f.a}`), "-")}

ORE LIBERE, PE PERSOANĂ (propune doar din acestea, câte 2-3 variante):
${lines(ore, "- nu sunt ore libere în zilele următoare; oferă legătura cu un coleg")}

PROGRAMARE: află serviciul, persoana sau locația preferată, ziua și ora, apoi numele și telefonul pacientului. Repetă detaliile și cere confirmarea.
Abia după ce pacientul confirmă, scrie la finalul mesajului, pe un rând separat, exact:
[[PROGRAMARE|cod_persoana|AAAA-LL-ZZ HH:MM|serviciu|nume|telefon]]
COLEG: dacă pacientul vrea să vorbească cu un om, e nemulțumit sau întreabă ceva ce nu știi, cere-i telefonul și apoi scrie la final:
[[OPERATOR|motiv scurt|telefon]]
Nu scrie aceste coduri în alte situații și nu le explica. Dacă în conversație apare deja „Programare înregistrată” pentru aceeași programare, nu mai scrie codul.`;
}

export type Action =
  | { tip: "programare"; code: string; starts_at: string; service: string; name: string; phone: string }
  | { tip: "operator"; reason: string; phone: string };

const MARK = /\[\[(PROGRAMARE|OPERATOR)\|([^\]]*)\]\]/g;

export function parseActions(text: string): { reply: string; actions: Action[] } {
  const actions: Action[] = [];
  const reply = text.replace(MARK, (_, tip: string, body: string) => {
    const p = body.split("|").map((s) => s.trim());
    actions.push(tip === "PROGRAMARE"
      ? { tip: "programare", code: p[0], starts_at: p[1], service: p[2] ?? "", name: p[3] ?? "", phone: p[4] ?? "" }
      : { tip: "operator", reason: p[0] ?? "", phone: p[1] ?? "" });
    return "";
  }).trim();
  return { reply, actions };
}

/** Cheie stabilă pentru un număr de telefon: ultimele 9 cifre (0722…, +40722… și 40722… sunt același pacient). */
export const phoneKey = (s: string) => s.replace(/\D/g, "").slice(-9);

/** Telefon românesc plauzibil (fix sau mobil, cu sau fără +40); validare la granița de încredere. */
export const phoneOk = (s: string) => /^(\+?40|0)\d{9}$/.test(s.replace(/[\s.()-]/g, ""));
export const textOk = (s: unknown, max = 100): s is string =>
  typeof s === "string" && s.trim().length > 0 && s.length <= max;

/** „azi, 14:00” / „mâine, 10:00” / „joi 17.12, 09:00”, relativ la ora clinicii. */
export function whenLabel(at: string, now = clinicNow()) {
  const day = at.slice(0, 10), time = at.slice(11);
  const d0 = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const diff = Math.round((Date.parse(day + "T00:00Z") - d0) / 864e5);
  if (diff === 0) return `azi, ${time}`;
  if (diff === 1) return `mâine, ${time}`;
  return `${DAY_NAMES[new Date(day + "T12:00Z").getUTCDay()]} ${day.slice(8)}.${day.slice(5, 7)}, ${time}`;
}
