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
