# Product: Vizzo

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router) + Supabase (Postgres, Auth with Google) + Stripe, hosted on Vercel. Chosen by the user on 2026-12-13. The scheduling and AI-prompt logic from the original Node demo (`lib.js`, tested) is ported, not rewritten. Integrations the user will wire later (Google OAuth credentials, Stripe keys, LLM key) get working foundations with placeholder env vars.

## Users

- **Clinic owner / manager** (dental clinics first, then other private clinics and salons in Romania): evaluates the product, signs a contract, later signs up self-serve. Wants fewer missed calls and more booked appointments without hiring.
- **Receptionist**: works in the clinic panel all day: sees today's appointments per doctor, adds phone bookings so the bot never double-books, cancels, calls back people who asked for a human.
- **Patient**: talks to the chat widget on the clinic's site, often outside opening hours, in Romanian, to learn prices or book.
- **Platform operator (the founder)**: onboards clinics by contract at first, manages all clinics from an admin panel.

## Product Purpose

An AI receptionist for private clinics: a chat widget (or a generated clinic site) that answers questions from the clinic's own data and books real, conflict-free appointments per doctor, plus a reception panel to run the day. Success: clinics pay a setup fee and a monthly subscription because the bot books appointments they would have lost.

## Positioning

Built for Romanian private clinics: speaks natural Romanian with "dumneavoastră", knows each doctor's schedule and location, never invents prices or times (answers only from the clinic's sheet), and books into the same calendar the receptionist uses. Data stays with EU providers (Mistral as default LLM).

## Operating Context

- Phase 1 (now): the founder signs contracts with clinics and configures them (done-for-you). Phase 2: public self-serve signup with Google login and Stripe billing. Both must exist; self-serve can be switched on later.
- Clinic data per tenant: locations with hours, team with roles and individual schedules, services with prices (optionally limited to locations), FAQ, rules (e.g. no medical advice).
- Widget is embedded with one script tag on an existing clinic site; or the platform generates a simple clinic site.

## Capabilities and Constraints

- Existing, tested: per-doctor free-slot calculation (1-hour slots), prompt building, action codes for booking / human handoff, reception panel (phone bookings, cancel/reactivate, callback requests).
- Health data context: GDPR applies (patient names and phones). No medical advice from the bot.
- Name: **Vizzo** (domain vizzo.ro, availability checked by DNS only on 2026-12-13; confirm at registration).
- Undecided: pricing (working assumption ~1.000 lei setup + ~200 lei/month, not to be published as fact until confirmed).

## Evidence on Hand

- Demo tenants: `tenants/clinica-zambet.json`, `tenants/salon-bella.json` (fictional).
- No real customers, testimonials, logos, statistics or press yet. Do not fabricate any.

## Product Principles

1. The receptionist's calendar is the single source of truth; the bot never books what a human can't see.
2. Honest by construction: the bot only says what the clinic wrote down.
3. Setup in minutes for the clinic, whether the founder or the clinic does it.
4. Calm, premium and welcoming: it should feel like a well-run private clinic, not a tech gadget.

## Accessibility & Inclusion

Patients of all ages, many older and on phones: large readable text (never under 16px), clear contrast, keyboard and screen-reader usable widget. Romanian first.

## Brand Commitments

- Name: Vizzo. Direction chosen 2026-12-13: the category standard (medical SaaS), executed at the highest level. Reference bar set by the user: ideas from Linear, Stripe and Doctolib, executed with the look of iverson.inc and identia.com (big confident grotesk headlines, calm light ground, near-black ink, one accent, numbered rows, thin 1px rules).
