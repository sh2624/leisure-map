-- Copy the actual place.id type instead of assuming bigint or uuid.
create table public.place_change_requests as
  select id as place_id, title as place_title from public.place with no data;
alter table public.place_change_requests
  add column id uuid primary key default gen_random_uuid(),
  add column content text not null check (char_length(btrim(content)) between 1 and 2000),
  add column status text not null default 'open' check (status in ('open', 'resolved')),
  add column created_at timestamptz not null default now(),
  add column resolved_at timestamptz,
  alter column place_title set not null,
  add foreign key (place_id) references public.place(id) on delete set null;
create index place_change_requests_created_at_idx on public.place_change_requests(created_at desc);
create index place_change_requests_status_idx on public.place_change_requests(status);

create function public.prepare_place_change_request() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  select title into new.place_title from public.place where id = new.place_id and is_approved = true;
  if not found then raise exception 'Approved place not found'; end if;
  return new;
end;
$$;
revoke all on function public.prepare_place_change_request() from public, anon, authenticated;
create trigger prepare_place_change_request before insert on public.place_change_requests
  for each row execute function public.prepare_place_change_request();
alter table public.place_change_requests enable row level security;
revoke all on public.place_change_requests from anon, authenticated;
grant insert (place_id, content) on public.place_change_requests to anon, authenticated;
grant all on public.place_change_requests to service_role;
create policy "Visitors can submit requests" on public.place_change_requests
  for insert to anon, authenticated with check (status = 'open' and resolved_at is null and place_id is not null);
-- Reading requests or changing their status is only allowed through admin-tools.
