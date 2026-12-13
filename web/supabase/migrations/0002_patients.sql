-- Pagina pentru pacienți: orașul clinicii și dacă apare în căutare.
alter table public.clinics add column if not exists city text not null default '';
alter table public.clinics add column if not exists listed boolean not null default false; -- implicit ascunsă (clinicile demo nu apar la pacienți)
