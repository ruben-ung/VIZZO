-- Vizzo: schema inițială. Rulează în Supabase → SQL Editor (o singură dată).
-- Ore: toate orele sunt „ora clinicii” (Europe/Bucharest), salvate ca text 'AAAA-LL-ZZ HH:MM'.
-- shortcut: un singur fus orar (România); pentru alte țări -> coloană timezone pe clinică.

create extension if not exists pgcrypto;

create table public.clinics (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,50}$'),
  name text not null,
  kind text not null default 'clinică stomatologică',
  phone text not null default '',
  email text not null default '',
  tagline text not null default '',
  greeting text not null default 'Bună ziua! Vă pot spune programul, prețurile sau vă pot face o programare.',
  accent text not null default '#1F6B52' check (accent ~ '^#[0-9A-Fa-f]{6}$'),
  slot_minutes int not null default 60 check (slot_minutes in (15, 20, 30, 45, 60, 90)),
  booking_days int not null default 14 check (booking_days between 1 and 60),
  faq jsonb not null default '[]',      -- [{ "q": "...", "a": "..." }]
  rules jsonb not null default '[]',    -- ["Nu da sfaturi medicale", ...]
  status text not null default 'trial' check (status in ('trial', 'active', 'past_due', 'paused')),
  plan text not null default 'standard',
  review_url text not null default '', -- link Google pentru recenzii; gol = nu cerem recenzii
  onboarding text not null default 'contract' check (onboarding in ('contract', 'self_serve')),
  stripe_customer_id text,
  stripe_subscription_id text,
  created_at timestamptz not null default now()
);

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics on delete cascade,
  name text not null,
  address text not null default '',
  details text not null default '',
  hours jsonb not null default '{}',    -- { "lu": "09:00-17:00", "du": null, ... }
  created_at timestamptz not null default now()
);

create table public.staff (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics on delete cascade,
  location_id uuid references public.locations on delete set null,
  name text not null,
  role text not null default '',        -- ce face; AI-ul alege medicul după asta
  hours jsonb not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.time_off (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics on delete cascade,
  staff_id uuid not null references public.staff on delete cascade,
  from_day date not null,
  to_day date not null check (to_day >= from_day),
  reason text not null default ''
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics on delete cascade,
  name text not null,
  price text not null default '',       -- text liber: „250-350 lei”
  location_ids uuid[] not null default '{}', -- gol = toate locațiile
  position int not null default 0
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics on delete cascade,
  staff_id uuid not null references public.staff on delete cascade,
  location_id uuid references public.locations on delete set null,
  starts_at text not null check (starts_at ~ '^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$'),
  service text not null,
  patient_name text not null,
  patient_phone text not null,
  notes text not null default '',
  status text not null default 'active' check (status in ('active', 'cancelled', 'done', 'no_show')),
  source text not null default 'chat' check (source in ('chat', 'reception', 'site')),
  manage_token text not null unique default encode(gen_random_bytes(18), 'hex'), -- link pacient: anulare
  reminded_at timestamptz,
  review_sent_at timestamptz,
  created_at timestamptz not null default now()
);
-- Garanția anti-dublă-programare: un medic, o oră, o singură programare activă.
create unique index appointments_one_active_per_slot on public.appointments (staff_id, starts_at)
  where status in ('active', 'done', 'no_show');
create index appointments_clinic_day on public.appointments (clinic_id, starts_at);

create table public.callbacks (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics on delete cascade,
  reason text not null default '',
  phone text not null default '',
  status text not null default 'new' check (status in ('new', 'done')),
  created_at timestamptz not null default now()
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics on delete cascade,
  messages jsonb not null default '[]',
  outcome text not null default 'info' check (outcome in ('info', 'booked', 'callback')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index conversations_clinic on public.conversations (clinic_id, updated_at desc);

create table public.members (
  clinic_id uuid not null references public.clinics on delete cascade,
  user_id uuid references auth.users on delete cascade,
  email text not null,                  -- invitațiile se leagă de cont la prima logare
  role text not null default 'reception' check (role in ('owner', 'reception')),
  created_at timestamptz not null default now(),
  primary key (clinic_id, email)
);

create table public.platform_admins (email text primary key);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  clinic_name text not null,
  person text not null,
  phone text not null,
  email text not null default '',
  city text not null default '',
  message text not null default '',
  status text not null default 'new' check (status in ('new', 'contacted', 'won', 'lost')),
  created_at timestamptz not null default now()
);

-- Leagă invitațiile (după email) de contul nou, la prima logare.
create function public.claim_invites() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.members set user_id = new.id where lower(email) = lower(new.email) and user_id is null;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.claim_invites();

-- Pentru cei invitați care aveau deja cont: leagă invitația la prima intrare în aplicație.
create function public.claim_my_invites() returns void language sql security definer set search_path = public as $$
  update members set user_id = auth.uid() where user_id is null and lower(email) = lower(auth.jwt() ->> 'email')
$$;

-- ── Securitate (RLS): fiecare utilizator vede doar clinicile lui; adminii platformei văd tot.
-- Chatul public și webhook-urile folosesc cheia service_role pe server și ocolesc RLS.
create function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from platform_admins where lower(email) = lower(auth.jwt() ->> 'email'))
$$;
create function public.is_member(c uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (select 1 from members where clinic_id = c and user_id = auth.uid())
$$;
create function public.is_owner(c uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (select 1 from members where clinic_id = c and user_id = auth.uid() and role = 'owner')
$$;

alter table public.clinics enable row level security;
alter table public.locations enable row level security;
alter table public.staff enable row level security;
alter table public.time_off enable row level security;
alter table public.services enable row level security;
alter table public.appointments enable row level security;
alter table public.callbacks enable row level security;
alter table public.conversations enable row level security;
alter table public.members enable row level security;
alter table public.platform_admins enable row level security;
alter table public.leads enable row level security;

create policy clinic_read on public.clinics for select using (public.is_member(id));
create policy clinic_write on public.clinics for update using (public.is_owner(id));

-- Datele clinicii: recepția citește, proprietarul modifică.
create policy loc_read on public.locations for select using (public.is_member(clinic_id));
create policy loc_write on public.locations for all using (public.is_owner(clinic_id)) with check (public.is_owner(clinic_id));
create policy staff_read on public.staff for select using (public.is_member(clinic_id));
create policy staff_write on public.staff for all using (public.is_owner(clinic_id)) with check (public.is_owner(clinic_id));
create policy svc_read on public.services for select using (public.is_member(clinic_id));
create policy svc_write on public.services for all using (public.is_owner(clinic_id)) with check (public.is_owner(clinic_id));

-- Lucrul zilnic: toată echipa.
create policy off_all on public.time_off for all using (public.is_member(clinic_id)) with check (public.is_member(clinic_id));
create policy appt_all on public.appointments for all using (public.is_member(clinic_id)) with check (public.is_member(clinic_id));
create policy cb_all on public.callbacks for all using (public.is_member(clinic_id)) with check (public.is_member(clinic_id));
create policy conv_read on public.conversations for select using (public.is_member(clinic_id));

create policy members_read on public.members for select using (public.is_member(clinic_id));
create policy members_write on public.members for all using (public.is_owner(clinic_id)) with check (public.is_owner(clinic_id));

create policy admins_read on public.platform_admins for select using (public.is_admin());
create policy leads_admin on public.leads for all using (public.is_admin()) with check (public.is_admin());
