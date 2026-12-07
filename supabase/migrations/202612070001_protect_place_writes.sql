-- Deploy the new admin-tools and frontend before applying these permissions.
begin;
alter table public.place enable row level security;
revoke insert, update, delete, truncate, references, trigger on public.place from public, anon, authenticated;
-- Also remove any pre-existing column-level write grants.
do $$
declare column_list text;
begin
  select string_agg(quote_ident(column_name), ', ') into column_list from information_schema.columns where table_schema = 'public' and table_name = 'place';
  execute 'revoke insert (' || column_list || '), update (' || column_list || ') on public.place from public, anon, authenticated';
end;
$$;
grant select on public.place to anon, authenticated;
grant insert (title, category, description, extra_info, author, lat, lng, is_approved) on public.place to anon, authenticated;
grant all on public.place to service_role;
-- Restrictive policies limit existing permissive policies without deleting them.
create policy "Public approved places only" on public.place as restrictive for select to anon, authenticated using (is_approved = true);
create policy "Read approved places" on public.place for select to anon, authenticated using (is_approved = true);
create policy "Public pending submissions only" on public.place as restrictive for insert to anon, authenticated with check (is_approved = false);
create policy "Submit pending places" on public.place for insert to anon, authenticated with check (is_approved = false);
commit;
