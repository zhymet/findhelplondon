create table if not exists public.listings (
    id text primary key,
    name text not null,
    category text not null check (category in ('shelter', 'service')),
    offers text[] not null default '{}',
    address text,
    phones jsonb not null default '[]'::jsonb,
    hours text,
    serves jsonb,
    couples boolean,
    pets boolean,
    requirements text[] not null default '{}',
    access text,
    access_note text,
    source text,
    hide_address boolean not null default false,
    helpline_only boolean not null default false,
    last_checked date,
    claim_status text not null default 'unclaimed'
        check (claim_status in ('unclaimed', 'pending', 'verified')),
    capacity jsonb not null default
        '{"mode":"none","updatedAt":null,"strained":false,"staleAfterHours":8,"byType":null}'::jsonb,
    closure jsonb
);

alter table public.listings enable row level security;
revoke all on public.listings from anon, authenticated;

create or replace view public.public_listings as
select
    id,
    name,
    category,
    offers,
    case when hide_address then null else address end as address,
    phones,
    hours,
    serves,
    couples,
    pets,
    requirements,
    access,
    access_note,
    source,
    hide_address,
    helpline_only,
    last_checked,
    claim_status,
    capacity,
    closure
from public.listings;

grant usage on schema public to anon, authenticated;
grant select on public.public_listings to anon, authenticated;

create table if not exists public.reports (
    id uuid primary key default gen_random_uuid(),
    listing_id text not null references public.listings(id),
    reason text not null check (reason in ('closed', 'hours', 'phone', 'address', 'rules', 'other')),
    note text not null default '' check (char_length(note) <= 1000),
    status text not null default 'open' check (status in ('open', 'fixed', 'dismissed')),
    created_at timestamptz not null default now(),
    closed_by text
);

create index if not exists reports_created_at_idx on public.reports (created_at desc);
create index if not exists reports_status_idx on public.reports (status);

alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;
grant insert (listing_id, reason, note) on public.reports to anon, authenticated;
grant select on public.reports to authenticated;
grant update (status, closed_by) on public.reports to authenticated;

drop policy if exists "Anyone can submit a report" on public.reports;
create policy "Anyone can submit a report"
    on public.reports for insert
    to anon, authenticated
    with check (
        status = 'open'
        and closed_by is null
    );

drop policy if exists "Admins can read reports" on public.reports;
create policy "Admins can read reports"
    on public.reports for select
    to authenticated
    using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update reports" on public.reports;
create policy "Admins can update reports"
    on public.reports for update
    to authenticated
    using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
    with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
