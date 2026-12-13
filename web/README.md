# Vizzo

Asistent AI pentru clinici: răspunde pacienților în română, 24/7, și face programări reale pe fiecare medic. Are panou pentru recepție, panou de admin pentru tine, plăți Stripe și pagină publică pentru fiecare clinică.

Tehnologie: Next.js 16, Supabase (bază de date + login), Stripe, Vercel.

## Ce e unde

| Adresă | Pentru cine | Ce face |
|---|---|---|
| `/` `/preturi` `/demo` | clinici interesate | site de prezentare, cerere de demonstrație |
| `/login` | clinici | intrare cu Google sau link pe email |
| `/app` | recepție, administrator clinică | orarul zilei, programări, apeluri, conversații, rapoarte, date clinică, echipă, abonament |
| `/admin` | tu | toate clinicile, creare clinică după contract (cu date exemplu pentru demo), cereri de demo |
| `/c/<clinica>` | pacienți | pagina clinicii generată automat, cu chat |
| `/p/<cod>` | pacienți | vede și anulează programarea (linkul vine în chat și în SMS) |
| `/widget.js` | site-urile clinicilor | chatul, cu un singur rând de cod |

## Pornire (o singură dată)

### 1. Baza de date (Supabase)
1. Pe supabase.com: proiect nou, regiunea **Frankfurt (eu-central-1)**.
2. **SQL Editor** → lipești tot conținutul din `supabase/migrations/0001_init.sql` → Run.
3. Te faci admin al platformei (în SQL Editor, cu emailul tău):
   ```sql
   insert into platform_admins (email) values ('emailul-tau@exemplu.ro');
   ```
4. **Authentication → URL Configuration**: Site URL = adresa site-ului (local: `http://localhost:3000`), iar la Redirect URLs adaugi `http://localhost:3000/auth/callback` și, după publicare, `https://vizzo.ro/auth/callback`.

### 2. Variabilele
Copiezi `.env.example` cu numele `.env.local` și completezi:
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`: din Supabase → Project Settings → API.
- `LLM_API_KEY`: de pe console.mistral.ai → API Keys.

### 3. Rulare locală
```
npm install
npm run dev
```
Deschizi http://localhost:3000/login, intri cu emailul pe care l-ai pus la admin, mergi la `/admin` → „Clinică nouă” → bifezi „Încarcă date exemplu”. Ai un demo complet în 10 secunde.

## Le adaugi tu, când vrei

- **Login cu Google**: Google Cloud Console → OAuth client (Web) → redirect `https://<proiect>.supabase.co/auth/v1/callback`; apoi Supabase → Authentication → Providers → Google, unde pui Client ID și Secret. Până atunci merge logarea cu link pe email.
- **Stripe** (plata cu cardul): un produs cu preț lunar recurent → `STRIPE_PRICE_ID`; cheia secretă → `STRIPE_SECRET_KEY`; webhook către `https://vizzo.ro/api/stripe/webhook` cu evenimentele `checkout.session.completed`, `customer.subscription.updated` și `customer.subscription.deleted` → `STRIPE_WEBHOOK_SECRET`. Activează și Customer Portal în Stripe.
- **Email la clinică pentru fiecare programare**: cont Resend → `RESEND_API_KEY` + domeniul vizzo.ro verificat.
- **SMS de reamintire** cu o zi înainte: furnizor SMS (SMSLink, SMSO, Twilio) → `SMS_API_URL`, `SMS_API_KEY`. Funcția `sendSms` din `src/app/api/cron/reminders/route.ts` se adaptează la API-ul ales. `CRON_SECRET` = orice text lung aleator.
- **Înscriere online** (self-serve): `SELF_SERVE=true`. Până atunci doar tu creezi clinici din `/admin`.

## Publicare pe Vercel
1. Urci proiectul pe GitHub (folderul `web`).
2. vercel.com → Add New Project → alegi repo-ul, Root Directory: `web`.
3. Pui toate variabilele din `.env.local` la Settings → Environment Variables, cu `NEXT_PUBLIC_SITE_URL=https://vizzo.ro`.
4. Deploy. Jobul zilnic de remindere (`vercel.json`) pornește singur.

## Teste
```
npm test
```
Verifică orele libere (pe medic, concedii, sloturi de 15–90 de minute), fusul orar al României, codurile de programare și validarea telefonului.

## De făcut înainte de primul client
- Prețurile din `src/lib/pricing.ts` (acum 1.000 lei instalare + 200 lei/lună, valori de lucru).
- Termenii și politica de confidențialitate (`/termeni`, `/confidentialitate`) sunt modele: verificate de un avocat și completate cu datele firmei.
- Acordul de prelucrare a datelor (DPA) cu fiecare clinică, pentru că site-ul promite asta la Prețuri.
