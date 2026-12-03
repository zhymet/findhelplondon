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
    with check (status = 'open' and closed_by is null);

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

notify pgrst, 'reload schema';
