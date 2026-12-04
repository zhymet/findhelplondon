-- Suggestions: anyone can tell us about a place or resource that isn't in the
-- app yet. Admins review them and can add one to the app as a new listing.
--
-- Run this in the Supabase SQL Editor AFTER schema.sql and accounts.sql
-- (it uses public.is_admin() from accounts.sql). It is safe to run again.

create table if not exists public.suggestions (
    id uuid primary key default gen_random_uuid(),
    name text not null check (char_length(btrim(name)) between 1 and 200),
    -- Kinds of help, same values as data/categories.js
    kinds text[] not null default '{}' check (kinds <@ array[
        'bed', 'warmth', 'food', 'hygiene', 'clothing', 'medical', 'mental',
        'recovery', 'work', 'legal', 'transport', 'dropin', 'support'
    ]::text[]),
    address text not null default '' check (char_length(address) <= 300),
    phone text not null default '' check (char_length(phone) <= 60),
    website text not null default '' check (char_length(website) <= 300),
    hours text not null default '' check (char_length(hours) <= 300),
    who_for text not null default '' check (char_length(who_for) <= 500),
    note text not null default '' check (char_length(note) <= 1000),
    -- "I work there" (so an admin can invite them to claim it)
    from_organization boolean not null default false,
    -- Optional email or phone if they're happy to be contacted about it
    contact text not null default '' check (char_length(contact) <= 200),
    status text not null default 'open' check (status in ('open', 'added', 'dismissed')),
    listing_id text references public.listings (id) on delete set null,
    created_at timestamptz not null default now(),
    closed_by text
);

create index if not exists suggestions_created_at_idx on public.suggestions (created_at desc);
create index if not exists suggestions_status_idx on public.suggestions (status);

alter table public.suggestions enable row level security;
revoke all on public.suggestions from anon, authenticated;
grant insert (name, kinds, address, phone, website, hours, who_for, note, from_organization, contact)
    on public.suggestions to anon, authenticated;
grant select on public.suggestions to authenticated;
grant update (status, closed_by) on public.suggestions to authenticated;

drop policy if exists "Anyone can suggest a place" on public.suggestions;
create policy "Anyone can suggest a place"
    on public.suggestions for insert
    to anon, authenticated
    with check (status = 'open' and closed_by is null and listing_id is null);

drop policy if exists "Admins can read suggestions" on public.suggestions;
create policy "Admins can read suggestions"
    on public.suggestions for select
    to authenticated
    using ((select public.is_admin()));

drop policy if exists "Admins can update suggestions" on public.suggestions;
create policy "Admins can update suggestions"
    on public.suggestions for update
    to authenticated
    using ((select public.is_admin()))
    with check ((select public.is_admin()));

-- Add a suggestion to the app as a new listing. The admin picks the id and
-- whether it's a shelter (a place to sleep) or a service, and can correct the
-- name, kinds of help, address, phone and hours first. Who it serves is left
-- blank ("ask"); fill it in later in the Table Editor if you know it.
create or replace function public.add_listing_from_suggestion(
    suggestion uuid,
    new_id text,
    new_category text,
    new_name text,
    new_offers text[],
    new_address text,
    new_phone text,
    new_hours text
)
returns public.listings
language plpgsql
security definer
set search_path = ''
as $$
declare
    s public.suggestions;
    result public.listings;
    admin_name text;
begin
    if not public.is_admin() then
        raise exception 'Only approved admins can add listings.' using errcode = '42501';
    end if;
    if new_id !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
        raise exception 'The id can only use lowercase letters, numbers and dashes.' using errcode = '22023';
    end if;
    if exists (select 1 from public.listings where id = new_id) then
        raise exception 'There is already a listing with the id %.', new_id using errcode = '23505';
    end if;

    select * into s from public.suggestions where id = suggestion for update;
    if not found then
        raise exception 'No suggestion with that id.' using errcode = 'P0002';
    end if;
    if s.status <> 'open' then
        raise exception 'This suggestion has already been handled.' using errcode = '22023';
    end if;

    insert into public.listings (
        id, name, category, offers, address, phones, hours, access, access_note, source, last_checked
    )
    values (
        new_id,
        btrim(new_name),
        new_category,
        coalesce(new_offers, '{}'),
        nullif(btrim(coalesce(new_address, '')), ''),
        case when btrim(coalesce(new_phone, '')) = '' then '[]'::jsonb
             else jsonb_build_array(jsonb_build_object('label', 'Main', 'number', btrim(new_phone))) end,
        nullif(btrim(coalesce(new_hours, '')), ''),
        'call-first',
        'Added from a suggestion. Call ahead to check details.',
        coalesce(nullif(s.website, ''), 'Suggested through the app'),
        current_date
    )
    returning * into result;

    select a.name into admin_name from public.admins a where a.id = auth.uid();
    update public.suggestions
    set status = 'added', listing_id = new_id, closed_by = admin_name
    where id = suggestion;

    return result;
end;
$$;

revoke all on function public.add_listing_from_suggestion(uuid, text, text, text, text[], text, text, text) from public, anon;
grant execute on function public.add_listing_from_suggestion(uuid, text, text, text, text[], text, text, text) to authenticated;

notify pgrst, 'reload schema';
