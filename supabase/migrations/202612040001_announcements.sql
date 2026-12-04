create table public.announcements (
  id integer primary key check (id = 1),
  content text not null check (char_length(btrim(content)) between 1 and 5000),
  updated_at timestamptz not null default now()
);
alter table public.announcements enable row level security;
revoke all on public.announcements from anon, authenticated;
grant select on public.announcements to anon, authenticated;
grant all on public.announcements to service_role;
create policy "Anyone can read the announcement" on public.announcements for select to anon, authenticated using (true);
insert into public.announcements (id, content) values (1, E'''누누맵: 누구나 누리는 모두의 여가맵''은 느린학습자를 위한 여가활동 지도입니다.\n개인이 추천한 장소이니 정확한 정보는 재차 확인해주시기 바랍니다.\n위 내용의 책임소재가 없음을 알립니다.');
