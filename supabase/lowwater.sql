-- ============================================================
-- Last Drop Royale × LOW WATER — 계정마다 LOW WATER 진행 기록 · 이벤트 보상 (v25)
--  · LOW WATER(별도 Vercel 배포)에는 로그인이 없다. LDR 이벤트 창의 'LOW WATER 들어가기'가
--    계정마다 하나인 연결 코드를 주소 뒤(#ldr=…)로 넘기고, LOW WATER 는 그 코드로 진행을 기록한다
--    (LOW WATER src/platform/LdrBridge.ts · docs/LDR_INTEGRATION.md)
--  · lw_links    : 연결 코드 ↔ 계정 (계정마다 하나 — 이벤트 창을 처음 열 때 만듦)
--                  백룸의 br_links 와 따로 둔다 → 한쪽 코드가 새어도 다른 게임 기록은 못 씀
--  · lw_progress : 계정이 해낸 진행 (이벤트 키마다 처음 한 번 — 예: 'chapter_complete:entry')
--  · lw_claims   : 이벤트 보상을 받은 기록 (계정마다 이벤트 하나에 한 번 — entry = CHAPTER 01 완료)
--  · 세 테이블 모두 RLS 를 켜고 정책을 두지 않는다 → 직접 읽고 쓰지 못하고 아래 함수로만
--  · p_data(플레이 시간 등)는 게임이 보낸 값이라 보상 판단에 쓰지 않는다 — 기록용
--  · 보상(골드 탄피·칭호)은 LDR 이 lw_claim 에서 'ok' 를 받은 뒤 계정 기록(player_data.stats)에 넣는다 (src/10_event_lw.js)
--  Supabase SQL Editor 에서 실행. 여러 번 실행해도 안전하다 (if not exists / or replace)
-- ============================================================

create table if not exists public.lw_links (
  code       text primary key check (code ~ '^[0-9a-f]{40}$'),
  owner      uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.lw_progress (
  owner   uuid not null references auth.users (id) on delete cascade,
  event   text not null,                       -- 진행 키, 예: 'chapter_complete:entry'
  data    jsonb not null default '{}'::jsonb,  -- 예: {"chapter": "entry", "playTime": 540} (기록용)
  done_at timestamptz not null default now(),
  primary key (owner, event)
);
create table if not exists public.lw_claims (
  owner      uuid not null references auth.users (id) on delete cascade,
  ev         text not null check (ev in ('entry')),
  claimed_at timestamptz not null default now(),
  primary key (owner, ev)
);
alter table public.lw_links    enable row level security;
alter table public.lw_progress enable row level security;
alter table public.lw_claims   enable row level security;

-- LOW WATER 가 보내는 진행 키 (LdrBridge.ts dedupeKey 와 같아야 한다 — 챕터가 늘면 여기에 추가)
create or replace function public.lw_event_ok(p text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(p = any (array['chapter_complete:entry']), false)
$$;

-- 계정의 진행 기록 [{ e, at }] (먼저 한 것부터) — 아래 security definer 함수 안에서만 의미가 있다
--  부른 사람 권한으로 돌므로(invoker) 직접 부르면 RLS 때문에 늘 빈 목록
create or replace function public.lw_list(p_owner uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('e', event, 'at', done_at) order by done_at), '[]'::jsonb)
    from public.lw_progress where owner = p_owner and public.lw_event_ok(event)
$$;
revoke execute on function public.lw_list(uuid) from public, anon, authenticated;

-- LDR 이벤트 창 (로그인한 본인): 연결 코드(없으면 만듦) · 진행 기록 · 받은 보상
create or replace function public.lw_state() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  c  text;
begin
  if me is null then raise exception 'auth'; end if;
  select code into c from public.lw_links where owner = me;
  if c is null then
    insert into public.lw_links (code, owner)
      values (substr(replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''), 1, 40), me)
      on conflict do nothing;
    select code into c from public.lw_links where owner = me;
  end if;
  return jsonb_build_object('code', c, 'ev', public.lw_list(me),
    'claims', (select coalesce(jsonb_agg(ev order by ev), '[]'::jsonb) from public.lw_claims where owner = me));
end; $$;
revoke execute on function public.lw_state() from public, anon;
grant execute on function public.lw_state() to authenticated;

-- LOW WATER (로그인 없이 연결 코드로): 진행 하나 기록 → 그 계정의 이름 · 진행 기록 · 이번에 새로 기록했는지
--  · 잘못된/모르는 코드 → 'code' · 모르는 진행 키 → 'event' · 데이터가 너무 큼 → 'data'
--  · 이미 있으면 new = false (다시 불러도 안전 — 처음 기록만 남음)
create or replace function public.lw_progress(p_code text, p_event text, p_data jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me    uuid;
  nm    text;
  isnew boolean;
begin
  if p_code is null or p_code !~ '^[0-9a-f]{40}$' then raise exception 'code'; end if;
  if not public.lw_event_ok(p_event) then raise exception 'event'; end if;
  if p_data is not null and (jsonb_typeof(p_data) <> 'object' or length(p_data::text) > 2000) then raise exception 'data'; end if;
  select owner into me from public.lw_links where code = p_code;
  if me is null then raise exception 'code'; end if;
  insert into public.lw_progress (owner, event, data) values (me, p_event, coalesce(p_data, '{}'::jsonb))
    on conflict do nothing;
  isnew := found;
  select username into nm from public.profiles where id = me;
  return jsonb_build_object('name', coalesce(nm, ''), 'ev', public.lw_list(me), 'new', isnew);
end; $$;
revoke execute on function public.lw_progress(text, text, jsonb) from public;
grant execute on function public.lw_progress(text, text, jsonb) to anon, authenticated;

-- LOW WATER: 연결 확인 (메인 메뉴에 계정 이름)
create or replace function public.lw_peek(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid;
  nm text;
begin
  if p_code is null or p_code !~ '^[0-9a-f]{40}$' then raise exception 'code'; end if;
  select owner into me from public.lw_links where code = p_code;
  if me is null then raise exception 'code'; end if;
  select username into nm from public.profiles where id = me;
  return jsonb_build_object('name', coalesce(nm, ''), 'ev', public.lw_list(me));
end; $$;
revoke execute on function public.lw_peek(text) from public;
grant execute on function public.lw_peek(text) to anon, authenticated;

-- LDR 이벤트 창: 보상 받기 — 계정마다 이벤트 하나에 한 번
--  돌려주는 값: 'ok'(지금 받음 → 게임이 보상을 넣는다) · 'already'(이미 받음) · 'not-yet'(조건 부족)
create or replace function public.lw_claim(p_ev text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'auth'; end if;
  if p_ev is null or p_ev not in ('entry') then raise exception 'ev'; end if;
  if not exists (select 1 from public.lw_progress where owner = me and event = 'chapter_complete:' || p_ev) then return 'not-yet'; end if;
  insert into public.lw_claims (owner, ev) values (me, p_ev) on conflict do nothing;
  if not found then return 'already'; end if;
  return 'ok';
end; $$;
revoke execute on function public.lw_claim(text) from public, anon;
grant execute on function public.lw_claim(text) to authenticated;
