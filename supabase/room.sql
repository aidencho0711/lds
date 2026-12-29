-- ============================================================
-- Last Drop Royale — 초대 방 (v45.5, Supabase SQL Editor에서 한 번 실행)
--  · 방 하나 = 6자리 숫자 코드 하나. 명단 · 모드 · 경기 신호는 여기 두지 않는다 — 방의 서버 역할 기기(hub)가 직접 연결로 나눠 준다 (src/10_room.js)
--    여기에는 '이 코드의 방이 살아 있는지 · 어디로 연결하면 되는지(door)' 만 있다
--  · 만들기는 레벨 15 이상 (서버에 저장된 경험치로 확인) · 들어가기는 레벨 제한 없음 · 최대 30명 (전원 사람)
--  · 살아 있는 방끼리는 코드가 겹치지 않는다 (ld_rooms_live_code) · 닫은 지 10분 안의 코드도 새 방에 쓰지 않는다 (옛 코드로 엉뚱한 방에 들어가지 않게)
--  · hub 가 4초마다 살아 있다고 알린다(room_beat). 9초 넘게 끊기면 남은 사람이 이어받을 수 있고(room_take), 75초 넘게 끊긴 방은 닫힌 방으로 본다
--  · 이어받기는 번호(ep)가 맞는 한 사람만 — 두 기기가 함께 hub 가 되지 않게 · 지금 방 명단(mem — hub 가 room_mem 으로 올림)에 있는 사람만 (내보낸 사람이 방 번호를 알아도 못 하게)
--  · 코드 마구 넣어 보기: 한 사람이 1분에 15번까지 · 하루 지난 닫힌 방의 줄은 새 방을 만들 때 다시 쓴다 (줄이 끝없이 늘지 않게)
--  · 모든 읽기 · 쓰기는 아래 함수로만 (RLS 켬, 정책 없음) · 여러 번 실행해도 안전
-- ============================================================

create table if not exists public.ld_rooms (
  id         uuid primary key default gen_random_uuid(),   -- 방 안 사람만 아는 번호 (이어받기 · 확인에 씀)
  code       text not null,                                -- 6자리 숫자
  owner      uuid not null references auth.users (id) on delete cascade,   -- 방장 (모드 · 시작을 정하는 사람)
  hub        uuid not null,                                -- 서버 역할 기기의 사람
  ep         int  not null default 0,                      -- hub 가 바뀐 횟수
  door       text not null,                                -- hub 의 우편함 이름 (실시간 채널 ld-room-<door>)
  ver        int  not null,                                -- 게임 버전 (NET_VER)
  n          int  not null default 1,                      -- 지금 사람 수
  st         text not null default 'lobby',                -- lobby · game
  game       text not null default '',                     -- 고른 모드
  created_at timestamptz not null default now(),
  seen_at    timestamptz not null default now(),
  closed_at  timestamptz
);
alter table public.ld_rooms add column if not exists mem uuid[];   -- 지금 방에 있는 사람들 (null = 아직 올리지 않음)
create unique index if not exists ld_rooms_live_code on public.ld_rooms (code) where closed_at is null;
create index if not exists ld_rooms_code_idx on public.ld_rooms (code, created_at desc);
create index if not exists ld_rooms_owner_idx on public.ld_rooms (owner) where closed_at is null;

create table if not exists public.ld_room_try (
  uid uuid primary key references auth.users (id) on delete cascade,
  n   int not null default 0,
  t0  timestamptz not null default now()
);

alter table public.ld_rooms enable row level security;
alter table public.ld_room_try enable row level security;

-- 방 만들기 → { id, code, ep } · 레벨이 모자라면 { err: 'lv', xp }
create or replace function public.room_open(p_ver int, p_door text, p_game text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me  uuid := auth.uid();
  xp  numeric;
  c   text;
  rid uuid;
begin
  if me is null then raise exception 'auth'; end if;
  if p_ver is null or p_door is null or p_door !~ '^[0-9a-f]{32}$' or char_length(coalesce(p_game, '')) > 20 then raise exception 'args'; end if;
  -- 레벨 15 = 누적 경험치 10151 (게임의 levelFromXp: 250 에서 시작해 레벨마다 1.15배)
  select case when jsonb_typeof(d.stats -> 'xp') = 'number' then (d.stats ->> 'xp')::numeric else 0 end into xp from public.player_data d where d.user_id = me;
  if coalesce(xp, 0) < 10151 then return jsonb_build_object('err', 'lv', 'xp', coalesce(xp, 0)); end if;
  -- 혼자 있던 내 예전 방 · 오래 끊긴 방은 닫는다 (다른 사람이 남아 있는 방은 그대로 — 방장 기기가 꺼졌다 켜져 새 방을 만들어도 남은 사람들의 방은 이어진다)
  update public.ld_rooms set closed_at = now() where closed_at is null and ((n <= 1 and (owner = me or hub = me)) or seen_at < now() - interval '5 minutes');
  for i in 1..60 loop
    c := lpad(floor(random() * 1000000)::int::text, 6, '0');
    continue when exists (select 1 from public.ld_rooms r where r.code = c and (r.closed_at is null or r.closed_at > now() - interval '10 minutes'));
    begin
      -- 하루 지난 닫힌 줄이 있으면 그 줄을 새 방으로 (번호도 새로)
      select r.id into rid from public.ld_rooms r where r.closed_at < now() - interval '1 day' order by r.closed_at limit 1 for update skip locked;
      if rid is not null then
        update public.ld_rooms set id = gen_random_uuid(), code = c, owner = me, hub = me, ep = 0, door = p_door, ver = p_ver, n = 1, st = 'lobby', game = coalesce(p_game, ''), created_at = now(), seen_at = now(), closed_at = null, mem = null
          where id = rid returning id into rid;
      else
        insert into public.ld_rooms (code, owner, hub, door, ver, game) values (c, me, me, p_door, p_ver, coalesce(p_game, '')) returning id into rid;
      end if;
      return jsonb_build_object('id', rid, 'code', c, 'ep', 0);
    exception when unique_violation then rid := null;   -- 같은 순간에 같은 코드 → 다시 뽑기
    end;
  end loop;
  return jsonb_build_object('err', 'busy');
end $$;

-- 코드로 찾기 → { st: ok · none(없는 코드) · closed(닫힌 방) · full · game(경기 중) · ver(버전 다름) · slow(너무 자주) }
create or replace function public.room_find(p_code text, p_ver int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  k  int;
  r  public.ld_rooms%rowtype;
begin
  if me is null then raise exception 'auth'; end if;
  insert into public.ld_room_try as t (uid, n, t0) values (me, 1, now())
    on conflict (uid) do update set n = case when t.t0 < now() - interval '1 minute' then 1 else t.n + 1 end, t0 = case when t.t0 < now() - interval '1 minute' then now() else t.t0 end
    returning n into k;
  if k > 15 then return jsonb_build_object('st', 'slow'); end if;
  if p_code is null or p_code !~ '^[0-9]{6}$' then return jsonb_build_object('st', 'none'); end if;
  select * into r from public.ld_rooms x where x.code = p_code order by (x.closed_at is null) desc, x.created_at desc limit 1;
  if not found then return jsonb_build_object('st', 'none'); end if;
  if r.closed_at is not null or r.seen_at < now() - interval '75 seconds' then
    return jsonb_build_object('st', case when coalesce(r.closed_at, r.seen_at) > now() - interval '1 day' then 'closed' else 'none' end);
  end if;
  if r.ver <> p_ver then return jsonb_build_object('st', 'ver', 'ver', r.ver); end if;
  if r.st = 'game' then return jsonb_build_object('st', 'game', 'n', r.n, 'game', r.game); end if;
  if r.n >= 30 then return jsonb_build_object('st', 'full', 'n', r.n); end if;
  return jsonb_build_object('st', 'ok', 'hub', r.hub, 'door', r.door, 'ep', r.ep, 'n', r.n, 'game', r.game,
    'name', (select p.username from public.profiles p where p.id = r.owner));
end $$;

-- 방 번호로 지금 hub 확인 (방 안 사람만 번호를 안다) → { hub, door, ep, age(마지막 알림 뒤 초), closed }
create or replace function public.room_who(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' stable as $$
declare r public.ld_rooms%rowtype;
begin
  if auth.uid() is null then raise exception 'auth'; end if;
  select * into r from public.ld_rooms x where x.id = p_id;
  if not found then return jsonb_build_object('closed', true); end if;
  return jsonb_build_object('hub', r.hub, 'door', r.door, 'ep', r.ep, 'closed', r.closed_at is not null, 'age', round(extract(epoch from now() - r.seen_at)::numeric, 1));
end $$;

-- hub: 살아 있음 · 사람 수 · 상태 → { ok } (ok = false: 다른 기기가 이어받았거나 방이 닫힘)
create or replace function public.room_beat(p_id uuid, p_ep int, p_n int, p_st text, p_game text, p_owner uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k int;
begin
  if auth.uid() is null then raise exception 'auth'; end if;
  if p_n is null or p_n not between 1 and 30 or p_st is null or p_st not in ('lobby', 'game') or char_length(coalesce(p_game, '')) > 20 then raise exception 'args'; end if;
  update public.ld_rooms set seen_at = now(), n = p_n, st = p_st, game = coalesce(p_game, ''), owner = case when exists (select 1 from public.profiles p where p.id = p_owner) then p_owner else owner end
    where id = p_id and hub = auth.uid() and ep = p_ep and closed_at is null;
  get diagnostics k = row_count;
  return jsonb_build_object('ok', k = 1);
end $$;

-- hub: 지금 방에 있는 사람들 (들고 날 때마다)
create or replace function public.room_mem(p_id uuid, p_ep int, p_in uuid[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k int;
begin
  if auth.uid() is null then raise exception 'auth'; end if;
  if p_in is null or cardinality(p_in) not between 1 and 30 then raise exception 'args'; end if;
  update public.ld_rooms set mem = p_in where id = p_id and hub = auth.uid() and ep = p_ep and closed_at is null;
  get diagnostics k = row_count;
  return jsonb_build_object('ok', k = 1);
end $$;

-- 이어받기: 명단에 있고 번호가 맞고, 지금 hub 가 9초 넘게 조용하거나 스스로 넘겼을 때(p_given) → { ok, hub, door, ep, closed }
create or replace function public.room_take(p_id uuid, p_ep int, p_door text, p_given boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  k  int;
begin
  if me is null then raise exception 'auth'; end if;
  if p_door is null or p_door !~ '^[0-9a-f]{32}$' then raise exception 'args'; end if;
  update public.ld_rooms set hub = me, door = p_door, ep = ep + 1, seen_at = now()
    where id = p_id and ep = p_ep and closed_at is null and (mem is null or me = any (mem)) and (coalesce(p_given, false) or hub = me or seen_at < now() - interval '9 seconds');
  get diagnostics k = row_count;
  return public.room_who(p_id) || jsonb_build_object('ok', k = 1);
end $$;

-- 방 닫기 (hub 또는 방장)
create or replace function public.room_close(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'auth'; end if;
  update public.ld_rooms set closed_at = now() where id = p_id and closed_at is null and (hub = auth.uid() or owner = auth.uid());
end $$;

revoke execute on function public.room_open(int, text, text) from public, anon;
revoke execute on function public.room_find(text, int) from public, anon;
revoke execute on function public.room_who(uuid) from public, anon;
revoke execute on function public.room_beat(uuid, int, int, text, text, uuid) from public, anon;
revoke execute on function public.room_mem(uuid, int, uuid[]) from public, anon;
revoke execute on function public.room_take(uuid, int, text, boolean) from public, anon;
revoke execute on function public.room_close(uuid) from public, anon;
grant execute on function public.room_open(int, text, text) to authenticated;
grant execute on function public.room_find(text, int) to authenticated;
grant execute on function public.room_who(uuid) to authenticated;
grant execute on function public.room_beat(uuid, int, int, text, text, uuid) to authenticated;
grant execute on function public.room_mem(uuid, int, uuid[]) to authenticated;
grant execute on function public.room_take(uuid, int, text, boolean) to authenticated;
grant execute on function public.room_close(uuid) to authenticated;
