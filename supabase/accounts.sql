-- Accounts: who is an admin (and where they work), who is a volunteer
-- (with what they can offer, their skills, and anything they typed in the
-- "other" boxes), and which shelter/service staff have claimed a listing.
--
-- Run this in the Supabase SQL Editor AFTER schema.sql and reports.sql.
-- It is safe to run again.
--
-- How sign-up works:
--   1. The app calls supabase.auth.signUp() with the person's details in
--      options.data (user metadata). Supabase sends the confirmation email.
--   2. The trigger below copies those details into public.admins or
--      public.volunteers, always with status 'pending'.
--   3. An approved admin reviews the request on the admin page, which calls
--      review_admin() / review_volunteer(). Nobody can approve themselves.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.admins (
    id uuid primary key references auth.users (id) on delete cascade,
    email text not null,
    name text not null check (char_length(name) between 1 and 120),
    -- Where they work: Fanshawe, the City, the police, or a shelter/service.
    workplace text not null check (workplace in ('fanshawe', 'city', 'police', 'shelter')),
    -- Which shelter or service, when workplace = 'shelter'.
    listing_id text references public.listings (id),
    status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
    reviewed_by uuid references auth.users (id) on delete set null,
    reviewed_at timestamptz,
    created_at timestamptz not null default now(),
    constraint admins_shelter_has_listing
        check ((workplace = 'shelter') = (listing_id is not null))
);

create table if not exists public.volunteers (
    id uuid primary key references auth.users (id) on delete cascade,
    email text not null,
    name text not null check (char_length(name) between 1 and 120),
    phone text not null default '' check (char_length(phone) <= 40),
    area text not null default '' check (char_length(area) <= 120),
    is_adult boolean not null check (is_adult),
    -- What they can offer: transport, shelter, showers, food, clothing, other
    can_offer text[] not null default '{}'
        check (can_offer <@ array['transport', 'shelter', 'showers', 'food', 'clothing', 'other']::text[]),
    has_licence boolean not null default false,
    has_vehicle boolean not null default false,
    has_check boolean not null default false,       -- they say they have a Vulnerable Sector Check
    check_verified boolean not null default false,  -- an admin has seen it
    availability text[] not null default '{}',
    skills text[] not null default '{}',
    languages text not null default '' check (char_length(languages) <= 200),
    -- Everything typed in the "other" boxes: { "offer": "...", "skills": "..." }
    other jsonb not null default '{}'::jsonb check (jsonb_typeof(other) = 'object'),
    experience text not null default '' check (char_length(experience) <= 1000),
    status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
    reviewed_by uuid references auth.users (id) on delete set null,
    reviewed_at timestamptz,
    created_at timestamptz not null default now()
);

-- Shelter and service staff. Signing up here is how a listing is claimed.
-- Approved staff can only manage their own listing.
create table if not exists public.staff (
    id uuid primary key references auth.users (id) on delete cascade,
    email text not null,
    name text not null check (char_length(name) between 1 and 120),
    job_title text not null default '' check (char_length(job_title) <= 120),
    phone text not null default '' check (char_length(phone) <= 40),
    listing_id text not null references public.listings (id),
    status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
    reviewed_by uuid references auth.users (id) on delete set null,
    reviewed_at timestamptz,
    created_at timestamptz not null default now()
);

create index if not exists staff_status_idx on public.staff (status);
create index if not exists staff_listing_idx on public.staff (listing_id);

create index if not exists admins_status_idx on public.admins (status);
create index if not exists volunteers_status_idx on public.volunteers (status);

-- ---------------------------------------------------------------------------
-- Who counts as an admin: an approved row in public.admins.
-- security definer so it can read admins without tripping its own policies.
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1 from public.admins a
        where a.id = auth.uid() and a.status = 'approved'
    );
$$;

-- ---------------------------------------------------------------------------
-- Sign-up trigger: copy the details sent with signUp() into the right table.
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
    kind text := meta ->> 'account_type';
    text_list text[];
begin
    if kind = 'admin' then
        insert into public.admins (id, email, name, workplace, listing_id)
        values (
            new.id,
            new.email,
            btrim(coalesce(meta ->> 'name', '')),
            meta ->> 'workplace',
            case when meta ->> 'workplace' = 'shelter' then nullif(meta ->> 'listing_id', '') end
        );

    elsif kind = 'volunteer' then
        insert into public.volunteers (
            id, email, name, phone, area, is_adult, can_offer,
            has_licence, has_vehicle, has_check,
            availability, skills, languages, other, experience
        )
        values (
            new.id,
            new.email,
            btrim(coalesce(meta ->> 'name', '')),
            btrim(coalesce(meta ->> 'phone', '')),
            btrim(coalesce(meta ->> 'area', '')),
            coalesce((meta ->> 'is_adult')::boolean, false),
            coalesce(array(select jsonb_array_elements_text(coalesce(meta -> 'can_offer', '[]'::jsonb))), '{}'),
            coalesce((meta ->> 'has_licence')::boolean, false),
            coalesce((meta ->> 'has_vehicle')::boolean, false),
            coalesce((meta ->> 'has_check')::boolean, false),
            coalesce(array(select jsonb_array_elements_text(coalesce(meta -> 'availability', '[]'::jsonb))), '{}'),
            coalesce(array(select jsonb_array_elements_text(coalesce(meta -> 'skills', '[]'::jsonb))), '{}'),
            btrim(coalesce(meta ->> 'languages', '')),
            jsonb_strip_nulls(jsonb_build_object(
                'offer', nullif(btrim(coalesce(meta -> 'other' ->> 'offer', '')), ''),
                'skills', nullif(btrim(coalesce(meta -> 'other' ->> 'skills', '')), '')
            )),
            btrim(coalesce(meta ->> 'experience', ''))
        );
    elsif kind = 'staff' then
        insert into public.staff (id, email, name, job_title, phone, listing_id)
        values (
            new.id,
            new.email,
            btrim(coalesce(meta ->> 'name', '')),
            btrim(coalesce(meta ->> 'job_title', '')),
            btrim(coalesce(meta ->> 'phone', '')),
            meta ->> 'listing_id'
        );
        -- Show the listing as "claim pending" until an admin reviews it.
        update public.listings set claim_status = 'pending'
        where id = meta ->> 'listing_id' and claim_status = 'unclaimed';
    end if;
    -- Any other sign-up (no account_type) is left alone.
    return new;
end;
$$;

drop trigger if exists on_auth_user_created_account on auth.users;
create trigger on_auth_user_created_account
    after insert on auth.users
    for each row execute function public.handle_new_account();

-- ---------------------------------------------------------------------------
-- Admin actions (called from the admin page with supabase.rpc)
-- ---------------------------------------------------------------------------

create or replace function public.review_admin(target uuid, decision text)
returns public.admins
language plpgsql
security definer
set search_path = ''
as $$
declare
    result public.admins;
begin
    if not public.is_admin() then
        raise exception 'Only approved admins can review admin requests.' using errcode = '42501';
    end if;
    if decision not in ('approved', 'declined') then
        raise exception 'Decision must be approved or declined.' using errcode = '22023';
    end if;
    if target = auth.uid() then
        raise exception 'You cannot review your own account.' using errcode = '42501';
    end if;

    update public.admins
    set status = decision, reviewed_by = auth.uid(), reviewed_at = now()
    where id = target
    returning * into result;
    if not found then
        raise exception 'No admin request for that account.' using errcode = 'P0002';
    end if;

    -- Keep the trusted JWT claim in step, for anything that still reads it.
    update auth.users
    set raw_app_meta_data = case
        when decision = 'approved' then
            coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object(
                'role', 'admin',
                'name', result.name,
                'org', case when result.workplace = 'shelter' then result.listing_id else result.workplace end)
        else coalesce(raw_app_meta_data, '{}'::jsonb) - 'role'
    end
    where id = target;

    return result;
end;
$$;

create or replace function public.review_volunteer(target uuid, decision text)
returns public.volunteers
language plpgsql
security definer
set search_path = ''
as $$
declare
    result public.volunteers;
begin
    if not public.is_admin() then
        raise exception 'Only approved admins can review volunteers.' using errcode = '42501';
    end if;
    if decision not in ('approved', 'declined') then
        raise exception 'Decision must be approved or declined.' using errcode = '22023';
    end if;

    update public.volunteers
    set status = decision, reviewed_by = auth.uid(), reviewed_at = now()
    where id = target
    returning * into result;
    if not found then
        raise exception 'No volunteer with that account.' using errcode = 'P0002';
    end if;
    return result;
end;
$$;

create or replace function public.confirm_volunteer_check(target uuid)
returns public.volunteers
language plpgsql
security definer
set search_path = ''
as $$
declare
    result public.volunteers;
begin
    if not public.is_admin() then
        raise exception 'Only approved admins can confirm police checks.' using errcode = '42501';
    end if;

    update public.volunteers
    set check_verified = true, reviewed_by = auth.uid(), reviewed_at = now()
    where id = target and has_check
    returning * into result;
    if not found then
        raise exception 'That volunteer has not said they have a police check.' using errcode = 'P0002';
    end if;
    return result;
end;
$$;

create or replace function public.review_staff(target uuid, decision text)
returns public.staff
language plpgsql
security definer
set search_path = ''
as $$
declare
    result public.staff;
begin
    if not public.is_admin() then
        raise exception 'Only approved admins can review listing claims.' using errcode = '42501';
    end if;
    if decision not in ('approved', 'declined') then
        raise exception 'Decision must be approved or declined.' using errcode = '22023';
    end if;

    update public.staff
    set status = decision, reviewed_by = auth.uid(), reviewed_at = now()
    where id = target
    returning * into result;
    if not found then
        raise exception 'No staff request for that account.' using errcode = 'P0002';
    end if;

    -- The listing is claimed once anyone from it is approved, and goes back to
    -- unclaimed if nobody from it is approved or waiting.
    update public.listings l
    set claim_status = case
        when exists (select 1 from public.staff s where s.listing_id = l.id and s.status = 'approved') then 'verified'
        when exists (select 1 from public.staff s where s.listing_id = l.id and s.status = 'pending') then 'pending'
        else 'unclaimed'
    end
    where l.id = result.listing_id;

    return result;
end;
$$;

-- Approved staff of a listing.
create or replace function public.is_staff_for(listing text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1 from public.staff s
        where s.id = auth.uid() and s.listing_id = listing and s.status = 'approved'
    );
$$;

-- Staff share bed availability for their own listing.
create or replace function public.staff_set_capacity(listing text, new_capacity jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
    if not public.is_staff_for(listing) then
        raise exception 'Only approved staff of this listing can update it.' using errcode = '42501';
    end if;
    if jsonb_typeof(new_capacity) <> 'object' then
        raise exception 'Capacity must be an object.' using errcode = '22023';
    end if;
    update public.listings set capacity = new_capacity where id = listing;
end;
$$;

-- Staff put up or take down a temporary closed sign (null = open).
create or replace function public.staff_set_closure(listing text, new_closure jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
    if not public.is_staff_for(listing) then
        raise exception 'Only approved staff of this listing can update it.' using errcode = '42501';
    end if;
    if new_closure is not null and jsonb_typeof(new_closure) <> 'object' then
        raise exception 'Closure must be an object or null.' using errcode = '22023';
    end if;
    update public.listings set closure = new_closure where id = listing;
end;
$$;

-- Only signed-in users can call the admin actions (they check is_admin inside).
revoke all on function public.is_admin() from public, anon;
revoke all on function public.handle_new_account() from public, anon, authenticated;
revoke all on function public.review_admin(uuid, text) from public, anon;
revoke all on function public.review_volunteer(uuid, text) from public, anon;
revoke all on function public.confirm_volunteer_check(uuid) from public, anon;
revoke all on function public.review_staff(uuid, text) from public, anon;
revoke all on function public.is_staff_for(text) from public, anon;
revoke all on function public.staff_set_capacity(text, jsonb) from public, anon;
revoke all on function public.staff_set_closure(text, jsonb) from public, anon;
grant execute on function public.review_staff(uuid, text) to authenticated;
grant execute on function public.is_staff_for(text) to authenticated;
grant execute on function public.staff_set_capacity(text, jsonb) to authenticated;
grant execute on function public.staff_set_closure(text, jsonb) to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.review_admin(uuid, text) to authenticated;
grant execute on function public.review_volunteer(uuid, text) to authenticated;
grant execute on function public.confirm_volunteer_check(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Row level security: people see their own row; approved admins see all.
-- No direct inserts or updates from the app: sign-up goes through the
-- trigger, and reviews go through the functions above.
-- ---------------------------------------------------------------------------

alter table public.admins enable row level security;
alter table public.volunteers enable row level security;
revoke all on public.admins from anon, authenticated;
revoke all on public.volunteers from anon, authenticated;
grant select on public.admins to authenticated;
grant select on public.volunteers to authenticated;

drop policy if exists "See your own admin row" on public.admins;
create policy "See your own admin row"
    on public.admins for select to authenticated
    using (id = (select auth.uid()));

drop policy if exists "Admins see all admin rows" on public.admins;
create policy "Admins see all admin rows"
    on public.admins for select to authenticated
    using ((select public.is_admin()));

alter table public.staff enable row level security;
revoke all on public.staff from anon, authenticated;
grant select on public.staff to authenticated;

drop policy if exists "See your own staff row" on public.staff;
create policy "See your own staff row"
    on public.staff for select to authenticated
    using (id = (select auth.uid()));

drop policy if exists "Admins see all staff" on public.staff;
create policy "Admins see all staff"
    on public.staff for select to authenticated
    using ((select public.is_admin()));

drop policy if exists "See your own volunteer row" on public.volunteers;
create policy "See your own volunteer row"
    on public.volunteers for select to authenticated
    using (id = (select auth.uid()));

drop policy if exists "Admins see all volunteers" on public.volunteers;
create policy "Admins see all volunteers"
    on public.volunteers for select to authenticated
    using ((select public.is_admin()));

-- Reports: use the admins table instead of the JWT claim, so a declined
-- admin loses access straight away.
drop policy if exists "Admins can read reports" on public.reports;
create policy "Admins can read reports"
    on public.reports for select to authenticated
    using ((select public.is_admin()));

drop policy if exists "Admins can update reports" on public.reports;
create policy "Admins can update reports"
    on public.reports for update to authenticated
    using ((select public.is_admin()))
    with check ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Existing admins (set up earlier with adminaccount.sql) become approved
-- rows here, so they can approve everyone else.
-- ---------------------------------------------------------------------------

insert into public.admins (id, email, name, workplace, listing_id, status, reviewed_at)
select
    u.id,
    u.email,
    coalesce(nullif(u.raw_app_meta_data ->> 'name', ''), u.email),
    case
        when u.raw_app_meta_data ->> 'org' in ('fanshawe', 'city', 'police') then u.raw_app_meta_data ->> 'org'
        when exists (select 1 from public.listings l where l.id = u.raw_app_meta_data ->> 'org') then 'shelter'
        else 'fanshawe'
    end,
    case
        when exists (select 1 from public.listings l where l.id = u.raw_app_meta_data ->> 'org')
        then u.raw_app_meta_data ->> 'org'
    end,
    'approved',
    now()
from auth.users u
where u.raw_app_meta_data ->> 'role' = 'admin'
on conflict (id) do nothing;

notify pgrst, 'reload schema';
