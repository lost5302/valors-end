-- Valor's End: схема Supabase. Выполните целиком в SQL Editor.
create table if not exists public.characters (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null check (pg_column_size(data) < 500000),
  rev int not null default 0,
  updated_at timestamptz not null default now()
);
create table if not exists public.clans (
  id text primary key check (char_length(id) <= 40),
  name text not null unique check (char_length(name) between 3 and 20),
  tag text not null unique check (char_length(tag) between 2 and 4),
  owner uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.members (
  user_id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 16),
  lvl int not null default 1 check (lvl between 1 and 99),
  cls text not null, race text not null, bosses int not null default 0,
  clan_id text references public.clans on delete set null
);
-- Деревни: хозяин пишет свою, гости видят только те, куда их позвали
create table if not exists public.villages (
  user_id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 20),
  owner_name text not null check (char_length(owner_name) between 1 and 16),
  clan_id text references public.clans on delete set null,
  clan_open boolean not null default true,
  invited uuid[] not null default '{}' check (cardinality(invited) <= 60),
  data jsonb not null check (pg_column_size(data) < 60000)
);
create index if not exists members_clan on public.members (clan_id);
-- Служебные таблицы: доступны только серверной функции
create table if not exists public.tg_links (telegram_id bigint primary key, user_id uuid not null unique references auth.users on delete cascade);
create table if not exists public.link_codes (code text primary key, user_id uuid not null references auth.users on delete cascade, expires_at timestamptz not null);

alter table public.characters enable row level security;
alter table public.clans enable row level security;
alter table public.members enable row level security;
alter table public.villages enable row level security;
alter table public.tg_links enable row level security;
alter table public.link_codes enable row level security;

drop policy if exists "own character" on public.characters;
create policy "own character" on public.characters for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "clans read" on public.clans;
create policy "clans read" on public.clans for select to authenticated using (true);
drop policy if exists "clans create" on public.clans;
create policy "clans create" on public.clans for insert to authenticated with check (owner = (select auth.uid()));
drop policy if exists "members read" on public.members;
create policy "members read" on public.members for select to authenticated using (true);
drop policy if exists "members own" on public.members;
create policy "members own" on public.members for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "villages own" on public.villages;
create policy "villages own" on public.villages for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "villages guests" on public.villages;
create policy "villages guests" on public.villages for select to authenticated using (
  (select auth.uid()) = any (invited) or (clan_open and clan_id is not null and clan_id = (select m.clan_id from public.members m where m.user_id = (select auth.uid()))));

-- Сохранение с проверкой ревизии. Возвращает null, если записано,
-- или более новую копию героя, если её уже сохранило другое устройство.
create or replace function public.save_character(p_data jsonb, p_rev int) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare cur public.characters;
begin
  select * into cur from public.characters where user_id = auth.uid() for update;
  if found and cur.rev > p_rev then return cur.data; end if;
  insert into public.characters (user_id, data, rev) values (auth.uid(), p_data, p_rev)
  on conflict (user_id) do update set data = excluded.data, rev = excluded.rev, updated_at = now();
  return null;
end $$;

-- Одноразовый код, который связывает аккаунт сайта с Telegram (живёт 10 минут)
create or replace function public.create_link_code() returns text
language plpgsql security definer set search_path = public, extensions as $$
declare c text := replace(gen_random_uuid()::text, '-', '');
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from link_codes where user_id = auth.uid() or expires_at < now();
  insert into link_codes values (c, auth.uid(), now() + interval '10 minutes');
  return c;
end $$;

-- Пустые кланы удаляются сами
create or replace function public.drop_empty_clan() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.clan_id is not null and not exists (select 1 from members where clan_id = old.clan_id) then delete from clans where id = old.clan_id; end if;
  return null;
end $$;
drop trigger if exists members_left on public.members;
create trigger members_left after update of clan_id or delete on public.members for each row execute function public.drop_empty_clan();

revoke execute on function public.save_character(jsonb, int), public.create_link_code() from public, anon;
grant execute on function public.save_character(jsonb, int), public.create_link_code() to authenticated;
revoke execute on function public.drop_empty_clan() from public, anon, authenticated;

-- Права таблиц: гостю без входа закрыто всё, вошедшему открыто только нужное, дальше решают правила выше
revoke all on public.characters, public.clans, public.members, public.villages, public.tg_links, public.link_codes from anon, authenticated;
grant select, insert, update, delete on public.characters, public.members, public.villages to authenticated;
grant select, insert on public.clans to authenticated;
grant all on public.characters, public.clans, public.members, public.villages, public.tg_links, public.link_codes to service_role;

-- Мировой босс Старая Кожа: раны от всех игроков. Приползает каждые 2 часа на 30 минут (миграция world_boss_wounds)
create table if not exists public.world_boss (epoch bigint primary key, wounds int not null default 0);
create table if not exists public.world_boss_hits (epoch bigint not null, user_id uuid not null references auth.users(id) on delete cascade, n int not null default 0, last_at timestamptz not null default now(), primary key (epoch, user_id));
create index if not exists world_boss_hits_user on public.world_boss_hits (user_id);
alter table public.world_boss enable row level security;
alter table public.world_boss_hits enable row level security;
drop policy if exists "world boss read" on public.world_boss;
create policy "world boss read" on public.world_boss for select to authenticated using (true);
create or replace function public.wound_boss(p_epoch bigint) returns int
language plpgsql security definer set search_path = public as $$
declare e bigint := floor(extract(epoch from now()) / 7200); w int; ok boolean;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_epoch <> e then select wounds into w from world_boss where epoch = p_epoch; return coalesce(w, 0); end if;
  -- не чаще одной раны в 20 секунд с одного аккаунта
  insert into world_boss_hits as h (epoch, user_id, n) values (e, auth.uid(), 1)
  on conflict (epoch, user_id) do update set n = h.n + 1, last_at = now() where h.last_at < now() - interval '20 seconds' returning true into ok;
  if ok then
    insert into world_boss as b (epoch, wounds) values (e, 1) on conflict (epoch) do update set wounds = b.wounds + 1 returning wounds into w;
    delete from world_boss_hits where epoch < e - 24; delete from world_boss where epoch < e - 24;
  else select wounds into w from world_boss where epoch = e; end if;
  return coalesce(w, 0);
end $$;
revoke all on public.world_boss, public.world_boss_hits from anon, authenticated;
grant select on public.world_boss to authenticated;
grant all on public.world_boss, public.world_boss_hits to service_role;
revoke execute on function public.wound_boss(bigint) from public, anon;
grant execute on function public.wound_boss(bigint) to authenticated;

-- Один аккаунт — одно устройство. Новое устройство занимает аккаунт, сохранения со старого отклоняются.
create table if not exists public.sessions (user_id uuid primary key references auth.users on delete cascade, sess text not null check (char_length(sess) <= 64), at timestamptz not null default now());
alter table public.sessions enable row level security;
drop policy if exists "own session read" on public.sessions;
create policy "own session read" on public.sessions for select to authenticated using (user_id = (select auth.uid()));
create or replace function public.claim_session(p_sess text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or p_sess is null or char_length(p_sess) > 64 then raise exception 'bad session'; end if;
  insert into public.sessions (user_id, sess) values (auth.uid(), p_sess)
  on conflict (user_id) do update set sess = excluded.sess, at = now();
end $$;
drop function if exists public.save_character(jsonb, int);
-- Сохранение с проверкой устройства и ревизии. null — записано; {kicked:true} — аккаунт занят другим устройством; иначе более новая копия героя.
create or replace function public.save_character(p_data jsonb, p_rev int, p_sess text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cur public.characters; s text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select sess into s from public.sessions where user_id = auth.uid();
  if s is not null and p_sess is distinct from s then return jsonb_build_object('kicked', true); end if;
  select * into cur from public.characters where user_id = auth.uid() for update;
  if found and cur.rev > p_rev then return cur.data; end if;
  insert into public.characters (user_id, data, rev) values (auth.uid(), p_data, p_rev)
  on conflict (user_id) do update set data = excluded.data, rev = excluded.rev, updated_at = now();
  return null;
end $$;
-- писать героя напрямую больше нельзя, только через save_character
drop policy if exists "own character" on public.characters;
drop policy if exists "own character read" on public.characters;
drop policy if exists "own character delete" on public.characters;
create policy "own character read" on public.characters for select to authenticated using (user_id = (select auth.uid()));
create policy "own character delete" on public.characters for delete to authenticated using (user_id = (select auth.uid()));
revoke execute on function public.save_character(jsonb, int, text), public.claim_session(text) from public, anon;
grant execute on function public.save_character(jsonb, int, text), public.claim_session(text) to authenticated;
-- Доска розыска: самые опасные герои для всех вошедших. Только то, что нужно плакату, без почты и рюкзака.
create or replace function public.wanted_board() returns table(hid text, name text, lvl int, cls text, race text, look jsonb, eq jsonb, st jsonb, loc text, seen timestamptz)
language sql stable security definer set search_path = public as $$
  select c.data->>'id', left(c.data->>'name', 24), coalesce((c.data->>'lvl')::int, 1), c.data->>'cls', c.data->>'race', c.data->'look',
    jsonb_build_object('weapon', c.data->'eq'->'weapon'->>'icon', 'armor', c.data->'eq'->'armor'->>'icon', 'head', c.data->'eq'->'head'->>'icon', 'cloak', c.data->'eq'->'cloak'->>'icon', 'hands', c.data->'eq'->'hands'->>'icon', 'legs', c.data->'eq'->'legs'->>'icon'),
    jsonb_build_object('k', c.data->'kills', 'b', c.data->'bosses', 'du', c.data->'duels', 'w', c.data->'wanted', 'el', c.data->'log'->'ev'->'eliteWins', 'sk', c.data->'log'->'ev'->'sunk', 'tt', c.data->>'title'),
    c.data->'spot'->>'loc', c.updated_at
  from public.characters c
  where c.updated_at > now() - interval '30 days' and coalesce((c.data->>'lvl')::int, 1) >= 3
  order by coalesce((c.data->>'bosses')::int, 0) * 15 + coalesce((c.data->>'lvl')::int, 1) * 2 + coalesce((c.data->>'kills')::int, 0) / 10 desc
  limit 40
$$;
revoke all on function public.wanted_board() from public;
grant execute on function public.wanted_board() to authenticated;
