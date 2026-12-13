// Rulează: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { freeSlots, parseActions, buildPrompt, clinicNow, staffByCode, staffCode, phoneOk, phoneKey, parseRange, whenLabel, type Staff } from "./scheduling.ts";

const ionescu: Staff = { id: "a", name: "Dr. Ionescu", role: "consultații", location_id: "L1", active: true, hours: { lu: "09:00-12:00", ma: "09:00-12:00" } };
const marin: Staff = { id: "b", name: "Dr. Marin", role: "detartraj", location_id: "L1", active: true, hours: { lu: "13:00-15:00" } };
const plecat: Staff = { ...marin, id: "c", active: false };
// Luni 2027-01-04, ora 08:30 (ora clinicii)
const now = new Date(Date.UTC(2027, 0, 4, 8, 30));

test("ore libere: per medic, program, ore ocupate, prima oră exclusă, medic inactiv ignorat", () => {
  const slots = freeSlots({ slot_minutes: 60 }, [ionescu, marin, plecat], [{ staff_id: "a", starts_at: "2027-01-04 10:00" }], [], now, 2);
  const a = slots.filter((s) => s.staff_id === "a").map((s) => s.starts_at);
  // 09:00 e în mai puțin de o oră; 10:00 e ocupat; marți are 3 ore.
  assert.deepEqual(a, ["2027-01-04 11:00", "2027-01-05 09:00", "2027-01-05 10:00", "2027-01-05 11:00"]);
  assert.deepEqual(slots.filter((s) => s.staff_id === "b").map((s) => s.starts_at), ["2027-01-04 13:00", "2027-01-04 14:00"]);
  assert.equal(slots.some((s) => s.staff_id === "c"), false);
});

test("ore libere: sloturi de 30 de minute și zile libere", () => {
  const s30 = freeSlots({ slot_minutes: 30 }, [marin], [], [], now, 1).map((s) => s.starts_at);
  assert.deepEqual(s30, ["2027-01-04 13:00", "2027-01-04 13:30", "2027-01-04 14:00", "2027-01-04 14:30"]);
  const off = freeSlots({ slot_minutes: 60 }, [ionescu], [], [{ staff_id: "a", from_day: "2027-01-05", to_day: "2027-01-09" }], now, 2);
  assert.ok(off.every((s) => s.starts_at.startsWith("2027-01-04")));
});

test("program: intervale invalide sunt ignorate", () => {
  assert.deepEqual(parseRange("09:30-17:00"), [570, 1020]);
  assert.equal(parseRange("17:00-09:00"), null);
  assert.equal(parseRange(null), null);
  assert.equal(parseRange("toată ziua"), null);
});

test("ora clinicii: iarna România e UTC+2", () => {
  const t = clinicNow(new Date("2027-01-04T10:00:00Z"));
  assert.equal(t.getUTCHours(), 12);
});

test("coduri de acțiune: extrase și ascunse din răspuns", () => {
  const { reply, actions } = parseActions("Gata!\n[[PROGRAMARE|m2|2027-01-04 13:00|Detartraj|Ana Pop|0722 111 222]]");
  assert.equal(reply, "Gata!");
  assert.deepEqual(actions, [{ tip: "programare", code: "m2", starts_at: "2027-01-04 13:00", service: "Detartraj", name: "Ana Pop", phone: "0722 111 222" }]);
  assert.equal(parseActions("[[OPERATOR|vrea ofertă|0722111222]]").actions[0].tip, "operator");
});

test("coduri medici: m1, m2 se traduc înapoi corect", () => {
  assert.equal(staffCode([ionescu, marin], "b"), "m2");
  assert.equal(staffByCode([ionescu, marin], "m2")?.id, "b");
  assert.equal(staffByCode([ionescu, marin], "m9"), undefined);
  assert.equal(staffByCode([ionescu, marin], "dr-marin"), undefined);
});

test("instrucțiunile AI conțin orele libere pe cod de medic", () => {
  const clinic = { id: "x", slug: "x", name: "Clinica Test", kind: "clinică", phone: "0264000111", email: "", slot_minutes: 60, booking_days: 7, faq: [], rules: ["Nu da sfaturi medicale."] };
  const p = buildPrompt(clinic, [], [ionescu, marin], [], freeSlots(clinic, [ionescu, marin], [], [], now, 1), now);
  assert.match(p, /- m2, 2027-01-04 \(luni\): 13:00, 14:00/);
  assert.match(p, /Nu da sfaturi medicale/);
});

test("telefon: format românesc", () => {
  assert.ok(phoneOk("0722 111 222"));
  assert.ok(phoneOk("+40 264 000 111"));
  assert.equal(phoneOk("12345"), false);
});

test("telefon: același pacient indiferent de format", () => {
  assert.equal(phoneKey("0722 111 222"), phoneKey("+40 722-111-222"));
  assert.equal(phoneKey("0722111222"), "722111222");
});

test("etichete de timp pentru pacienți: azi, mâine, ziua săptămânii", () => {
  const now = new Date(Date.UTC(2027, 0, 4, 20, 0)); // luni seara
  assert.equal(whenLabel("2027-01-04 21:00", now), "azi, 21:00");
  assert.equal(whenLabel("2027-01-05 10:00", now), "mâine, 10:00");
  assert.equal(whenLabel("2027-01-07 09:00", now), "joi 07.01, 09:00");
});
