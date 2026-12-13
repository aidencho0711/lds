-- ============================================================
-- Last Drop Royale — 알림 (웹 푸시 · v36.1, Supabase SQL Editor 에서 실행 · 여러 번 실행해도 안전)
--  · 휴대폰 · PC 알림: 새 업데이트(중간 · 대규모) · 새 공지 · 내 건의 글에 답변 → 그때 / 접속 유도(보상 · 전투) → 3~4시간에 한 번 주사위(반쯤 건너뜀 · 밤 22시~10시 쉼)
--  · 구독(브라우저마다 하나): 게임이 push_save 로 저장 · 로그인했으면 계정(uid)도 — 건의 답변은 그 계정의 구독으로만
--  · 보내기는 Edge Function 'smooth-action'(코드: supabase/functions/push/index.ts — 대시보드 편집기로 올림 · Verify JWT 끔)이 — 여기서는 보낼 것을 push_jobs 에 줄 세우고 함수를 부른다(pg_net)
--    5분마다 pg_cron 'ldr-push' → push_tick(): 접속 유도 주사위 + 함수 부르기(새 버전 확인 · 줄 선 알림 보내기)
--    공지 · 건의 답변 · 시험 알림은 바로 push_kick() — 몇 초 안에
--  · 비밀값: push_cfg.secret(이 SQL 이 무작위로 만듦) · VAPID 개인 키(함수가 처음 불릴 때 만들어 넣음) — 둘 다 이 표에만 · 저장소 · 대시보드 설정에는 없음
--    표는 RLS 를 켜고 정책을 두지 않는다 — API 로는 직접 못 읽고 못 쓴다. 아래 함수만 (security definer)
--  · notice.sql · board.sql 다음에 실행 (공지 · 건의 표에 트리거를 단다)
--  · 필요한 확장: pg_cron · pg_net (아래에서 켬 — Supabase 무료 프로젝트에서도 됨)
-- ============================================================

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- 설정 한 줄 (id = 1)
create table if not exists public.push_cfg (
  id         int primary key default 1 check (id = 1),
  secret     text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),   -- 함수와 이 DB 만 아는 값
  fn_url     text not null default 'https://lkfikvavalrkznjzvepd.supabase.co/functions/v1/smooth-action',
  apikey     text not null default 'sb_publishable_JimXC4Sz5WgRsJjm1tdO6A_v_SOZFnE',                      -- 공개 키 (게임 코드에도 있는 값) — 함수가 push_* 를 부를 때
  site       text not null default 'https://lds-training.vercel.app/',                                    -- 새 버전 확인 · VAPID 연락처
  vapid_pub  text,                                                                                        -- 공개 키 (게임이 구독할 때)
  vapid_jwk  jsonb,                                                                                       -- 개인 키 — 함수만
  ver_seen   text,                                                                                        -- 운영 사이트에서 마지막으로 본 버전
  ver_sent   text,                                                                                        -- 마지막으로 알린 업데이트 (큰 자리.작은 첫 자리 — '35.1')
  site_etag  text,                                                                                        -- 첫 페이지 ETag (같으면 304 — 5분마다 다시 받지 않게)
  notes      text,                                                                                        -- 업데이트 로그 묶음 주소 (같으면 다시 받지 않음)
  kicked_at  timestamptz not null default 'epoch'
);
insert into public.push_cfg (id) values (1) on conflict (id) do nothing;
-- 대시보드 편집기로 올린 Edge Function 의 이름이 'smooth-action' (코드: supabase/functions/push/index.ts) — 이름을 바꿔 다시 올리면 여기도
update public.push_cfg set fn_url = 'https://lkfikvavalrkznjzvepd.supabase.co/functions/v1/smooth-action' where id = 1;
alter table public.push_cfg enable row level security;   -- 정책 없음
revoke all on table public.push_cfg from public, anon, authenticated;

-- 구독 (브라우저 하나 = 한 줄 · 주소(ep)가 열쇠)
create table if not exists public.push_subs (
  ep          text primary key check (char_length(ep) between 20 and 1000),
  p256dh      text not null check (char_length(p256dh) between 80 and 100),
  auth        text not null check (char_length(auth) between 16 and 40),
  uid         uuid references auth.users (id) on delete set null,   -- 로그인한 계정 (건의 답변 알림)
  news        boolean not null default true,                        -- 소식: 업데이트 · 공지 · 건의 답변
  nudge       boolean not null default true,                        -- 접속 유도: 보상 · 전투
  tzo         int not null default -540 check (tzo between -840 and 840),   -- 기기 시간대 (getTimezoneOffset — 한국 -540) · 밤 시간 판단
  created_at  timestamptz not null default now(),
  seen_at     timestamptz not null default now(),                   -- 마지막으로 게임을 연 때 (방금 놀았으면 접속 유도를 건너뜀)
  next_nudge  timestamptz not null default now() + interval '3 hours',
  last_push   timestamptz,
  test_at     timestamptz,
  fails       int not null default 0
);
alter table public.push_subs enable row level security;   -- 정책 없음
revoke all on table public.push_subs from public, anon, authenticated;
create index if not exists push_subs_uid on public.push_subs (uid) where uid is not null;
create index if not exists push_subs_nudge on public.push_subs (next_nudge) where nudge;

-- 보낼 알림 (구독 하나에 한 줄 · 함수가 꺼내 가면 지움 · 이틀 넘게 남은 것은 정리)
create table if not exists public.push_jobs (
  id         bigint generated always as identity primary key,
  ep         text not null references public.push_subs (ep) on delete cascade,
  kind       text not null,                     -- 'ver' 새 업데이트 · 'notice' 공지 · 'board' 건의 답변 · 'nudge' 접속 유도 · 'test' 시험
  title      text not null,
  body       text not null default '',
  tag        text not null default '',
  url        text not null default './',
  ttl        int not null default 86400,         -- 휴대폰이 꺼져 있을 때 푸시 서비스가 들고 있는 시간 (초)
  created_at timestamptz not null default now()
);
alter table public.push_jobs enable row level security;   -- 정책 없음
revoke all on table public.push_jobs from public, anon, authenticated;
create index if not exists push_jobs_ep on public.push_jobs (ep);

-- 한 번만 알릴 것 (업데이트 버전 · 공지 번호) — 업데이트 공지와 새 버전 알림이 겹치지 않게
create table if not exists public.push_log (
  key text primary key,
  at  timestamptz not null default now()
);
alter table public.push_log enable row level security;   -- 정책 없음
revoke all on table public.push_log from public, anon, authenticated;

-- ---------- 안에서만 쓰는 도우미 ----------
-- 버전 → 알림 단위 'v35.12' → '35.1' · 'v36' → '36.0' (작은 수정 +0.01 은 같은 값 → 알리지 않음)
create or replace function public.push_verkey(v text) returns text
language sql immutable set search_path = '' as $$
  select case when m is null then null else m[1] || '.' || coalesce(m[2], '0') end
  from (select regexp_match(coalesce(v, ''), '^v?(\d{1,4})(?:\.(\d))?') as m) x;
$$;

-- 함수 부르기 (pg_net · 비동기 — 이 거래가 끝난 뒤 나감) · 5초에 한 번까지
create or replace function public.push_kick(p_force boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.push_cfg;
begin
  update public.push_cfg set kicked_at = now() where id = 1 and (p_force or kicked_at < now() - interval '5 seconds') returning * into c;
  if c.id is null then return; end if;
  perform net.http_post(url := c.fn_url, body := jsonb_build_object('k', c.secret, 'a', c.apikey),
                        headers := jsonb_build_object('Content-Type', 'application/json'), timeout_milliseconds := 60000);
end; $$;

-- 소식 받는 모든 구독에 하나씩
create or replace function public.push_broadcast(p_kind text, p_title text, p_body text, p_tag text, p_ttl int) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  insert into public.push_jobs (ep, kind, title, body, tag, ttl)
    select s.ep, p_kind, left(p_title, 80), left(coalesce(p_body, ''), 240), p_tag, p_ttl from public.push_subs s where s.news;
  get diagnostics n = row_count;
  return n;
end; $$;

-- ---------- 트리거: 새 공지 · 건의 답변 ----------
create or replace function public.push_on_notice() returns trigger
language plpgsql security definer set search_path = '' as $$
declare k text := 'notice:' || new.id; vk text := public.push_verkey(new.ver);
begin
  if new.hidden_at is not null then return new; end if;
  if new.kind = 'update' and vk is not null then k := 'ver:' || vk; end if;   -- 업데이트 공지 = 그 버전의 업데이트 알림 (이미 알렸으면 건너뜀)
  insert into public.push_log (key) values (k) on conflict (key) do nothing;
  if not found then return new; end if;
  perform public.push_broadcast('notice',
    case when new.kind = 'update' then '🆕 업데이트 공지' || coalesce(' ' || nullif(new.ver, ''), '') else '📢 새 공지' end,
    new.title, 'notice', 172800);
  perform public.push_kick();
  return new;
exception when others then return new;   -- 알림이 안 돼도 공지는 올라가게
end; $$;
drop trigger if exists push_notice on public.notices;
create trigger push_notice after insert on public.notices for each row execute function public.push_on_notice();

create or replace function public.push_on_board() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.author is null or new.status = 'open' or new.decided_uid is not distinct from new.author then return new; end if;
  if new.status is not distinct from old.status and new.note is not distinct from old.note then return new; end if;
  insert into public.push_jobs (ep, kind, title, body, tag, ttl)
    select s.ep, 'board',
           case new.status when 'accepted' then '✅ 건의가 수락됐어요' else '💬 건의에 답변이 달렸어요' end,
           left('「' || new.title || '」' || coalesce(' — ' || nullif(new.note, ''), case new.status when 'accepted' then ' — 개발자가 수락했어요' else '' end), 240),
           'board-' || new.id, 172800
      from public.push_subs s where s.uid = new.author and s.news;
  if found then perform public.push_kick(); end if;
  return new;
exception when others then return new;   -- 알림이 안 돼도 답변은 저장되게
end; $$;
drop trigger if exists push_board on public.board_posts;
create trigger push_board after update of status, note on public.board_posts for each row execute function public.push_on_board();

-- ---------- 5분마다 (pg_cron) — 접속 유도 주사위 + 함수 부르기 ----------
--  구독마다 next_nudge 가 지나면: 다음 주사위는 3~4시간 뒤 · 이번에는 기기 시간 10~22시이고 · 반 확률을 통과하고 ·
--  최근 2시간 안에 게임을 열지 않았고 · 3시간 안에 다른 알림을 받지 않았고 · 30일 안에 한 번은 열었으면 → 짧은 문구 하나 (1시간 안에 못 받으면 버림)
create or replace function public.push_tick() returns int
language plpgsql security definer set search_path = '' as $$
declare
  s record; h int; n int := 0; i int;
  m text[] := array[
    '🎁 보상이 기다려요',          '접속해서 오늘의 출석 보상을 받아 가세요',
    '⚔️ 전투에 참여하세요!',        '수송기가 이륙 준비 중이에요 — 지금 강하해서 최후의 1인이 되어 보세요',
    '🪂 출격할 시간이에요',          '오늘의 첫 승리를 노려 볼까요? 한 판만 하고 가세요',
    '🛍️ 오늘의 스킨이 바뀌었어요',   '1시간마다 새 스킨 3개 — 상점에서 확인하고 보상도 받아 가세요',
    '🎯 일일 미션이 남아 있어요',     '미션을 깨고 골드 탄피를 받아 가세요',
    '🔥 전장이 기다려요',            '친구와 파티를 짜서 스쿼드로 출격해 보세요 — 전투에 참여하세요!'];
begin
  for s in select * from public.push_subs where nudge and next_nudge <= now() for update skip locked loop
    update public.push_subs set next_nudge = now() + make_interval(mins => 180 + floor(random() * 61)::int) where ep = s.ep;
    h := extract(hour from (now() at time zone 'utc') - make_interval(mins => s.tzo))::int;
    if h >= 10 and h < 22 and random() < 0.5 and s.seen_at < now() - interval '2 hours' and s.seen_at > now() - interval '30 days'
       and (s.last_push is null or s.last_push < now() - interval '3 hours') then
      i := floor(random() * (array_length(m, 1) / 2))::int * 2 + 1;
      insert into public.push_jobs (ep, kind, title, body, tag, ttl) values (s.ep, 'nudge', m[i], m[i + 1], 'nudge', 3600);
      n := n + 1;
    end if;
  end loop;
  delete from public.push_jobs where created_at < now() - interval '2 days';
  delete from public.push_log where at < now() - interval '180 days';
  perform public.push_kick(true);   -- 새 버전 확인 · 줄 선 알림 보내기
  return n;
end; $$;

-- ---------- 함수(Edge Function 'push')만 — 비밀값 p_k 가 맞아야 ----------
create or replace function public.push_ok(p_k text) returns boolean
language sql security definer set search_path = '' stable as $$
  select exists (select 1 from public.push_cfg c where c.id = 1 and p_k is not null and c.secret = p_k);
$$;
create or replace function public.push_state(p_k text) returns jsonb
language plpgsql security definer set search_path = '' stable as $$
declare c public.push_cfg;
begin
  if not public.push_ok(p_k) then return jsonb_build_object('ok', false); end if;
  select * into c from public.push_cfg where id = 1;
  return jsonb_build_object('ok', true, 'pub', c.vapid_pub, 'jwk', c.vapid_jwk, 'site', c.site, 'etag', c.site_etag, 'notes', c.notes);
end; $$;
-- VAPID 키는 처음 한 번만 (이미 있으면 그대로 — 바꾸면 모든 구독이 쓸모없어짐)
create or replace function public.push_setkeys(p_k text, p_pub text, p_jwk jsonb) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not public.push_ok(p_k) then return 'denied'; end if;
  update public.push_cfg set vapid_pub = p_pub, vapid_jwk = p_jwk where id = 1 and vapid_pub is null;
  return case when found then 'ok' else 'kept' end;
end; $$;
-- 운영 사이트에서 읽은 버전 → 중간 · 대규모 업데이트면 소식 구독 모두에 알림 (처음 본 버전은 기준으로만)
--  p_ver 가 null 이면 ETag · 묶음 주소만 적어 둠 (내용이 그대로일 때)
create or replace function public.push_ver(p_k text, p_ver text, p_title text, p_etag text default null, p_notes text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare c public.push_cfg; vk text := public.push_verkey(p_ver); n int;
begin
  if not public.push_ok(p_k) then return 'denied'; end if;
  update public.push_cfg set site_etag = coalesce(left(p_etag, 200), site_etag), notes = coalesce(left(p_notes, 200), notes) where id = 1;
  if p_ver is null then return 'kept'; end if;
  if vk is null then return 'bad'; end if;
  select * into c from public.push_cfg where id = 1 for update;
  update public.push_cfg set ver_seen = p_ver where id = 1;
  if c.ver_sent is null then update public.push_cfg set ver_sent = vk where id = 1; insert into public.push_log (key) values ('ver:' || vk) on conflict do nothing; return 'init'; end if;
  if vk::numeric <= c.ver_sent::numeric then return 'same'; end if;
  update public.push_cfg set ver_sent = vk where id = 1;
  insert into public.push_log (key) values ('ver:' || vk) on conflict (key) do nothing;
  if not found then return 'logged'; end if;   -- 업데이트 공지로 이미 알림
  n := public.push_broadcast('ver', '🆕 새 업데이트 ' || p_ver, coalesce(nullif(btrim(p_title), ''), '무엇이 바뀌었는지 확인해 보세요'), 'ver', 172800);
  return 'sent ' || n;
end; $$;
-- 보낼 것 꺼내기 (꺼낸 줄은 지움 — 한 번만 보냄)
create or replace function public.push_take(p_k text, p_n int default 300) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  if not public.push_ok(p_k) then return '[]'::jsonb; end if;
  with t as (
    delete from public.push_jobs j where j.id in (select id from public.push_jobs order by id limit least(greatest(coalesce(p_n, 300), 1), 500) for update skip locked)
    returning j.*
  )
  select coalesce(jsonb_agg(jsonb_build_object('ep', t.ep, 'p256dh', s.p256dh, 'auth', s.auth, 'kind', t.kind, 'title', t.title, 'body', t.body, 'tag', t.tag, 'url', t.url, 'ttl', t.ttl) order by t.id), '[]'::jsonb)
    into r from t join public.push_subs s on s.ep = t.ep;
  return r;
end; $$;
-- 보낸 결과: 성공 → last_push · 404/410(구독이 사라짐) → 구독 지움 · 그 밖의 실패 10번 연속 → 지움
create or replace function public.push_done(p_k text, p_res jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare x jsonb; st int; n int := 0;
begin
  if not public.push_ok(p_k) then return -1; end if;
  for x in select * from jsonb_array_elements(coalesce(p_res, '[]'::jsonb)) loop
    st := coalesce((x ->> 'st')::int, 0);
    if st between 200 and 299 then update public.push_subs set last_push = now(), fails = 0 where ep = x ->> 'ep';
    elsif st in (404, 410) then delete from public.push_subs where ep = x ->> 'ep'; n := n + 1;
    else update public.push_subs set fails = fails + 1 where ep = x ->> 'ep'; delete from public.push_subs where ep = x ->> 'ep' and fails >= 10;
    end if;
  end loop;
  return n;
end; $$;

-- ---------- 게임이 부르는 것 (로그인 없이도) ----------
-- 구독할 때 쓰는 공개 키 (아직 함수가 한 번도 안 불렸으면 null)
create or replace function public.push_vapid() returns text
language sql security definer set search_path = '' stable as $$
  select vapid_pub from public.push_cfg where id = 1;
$$;
-- 구독 저장 · 고침 (게임을 열 때마다 — seen_at · 로그인 계정 · 받을 알림 종류 · 시간대)
--  돌려주는 값: 'ok' · 'ep'(알 수 없는 푸시 서비스 주소) · 'key'(키 모양이 틀림)
create or replace function public.push_save(p_ep text, p_p256dh text, p_auth text, p_news boolean default true, p_nudge boolean default true, p_tzo int default -540) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if p_ep is null or char_length(p_ep) > 1000 or p_ep !~ '^https://(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com|web\.push\.apple\.com|[a-z0-9.-]+\.push\.apple\.com)/' then return 'ep'; end if;
  if coalesce(p_p256dh, '') !~ '^[A-Za-z0-9_-]{80,100}$' or coalesce(p_auth, '') !~ '^[A-Za-z0-9_-]{16,40}$' then return 'key'; end if;
  insert into public.push_subs (ep, p256dh, auth, uid, news, nudge, tzo)
    values (p_ep, p_p256dh, p_auth, auth.uid(), coalesce(p_news, true), coalesce(p_nudge, true), least(greatest(coalesce(p_tzo, -540), -840), 840))
  on conflict (ep) do update set p256dh = excluded.p256dh, auth = excluded.auth, uid = excluded.uid, news = excluded.news, nudge = excluded.nudge,
    tzo = excluded.tzo, seen_at = now(), fails = 0;
  return 'ok';
end; $$;
-- 알림 끄기 (이 브라우저의 구독 지움)
create or replace function public.push_drop(p_ep text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.push_subs where ep = p_ep;
  return case when found then 'ok' else 'none' end;
end; $$;
-- 시험 알림 (설정의 「알림 보내 보기」 · 구독마다 1분에 한 번) — 'ok' · 'none'(구독 없음) · 'wait'
create or replace function public.push_test(p_ep text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  update public.push_subs set test_at = now() where ep = p_ep and (test_at is null or test_at < now() - interval '1 minute');
  if not found then return case when exists (select 1 from public.push_subs where ep = p_ep) then 'wait' else 'none' end; end if;
  insert into public.push_jobs (ep, kind, title, body, tag, ttl) values (p_ep, 'test', '🔔 알림이 켜져 있어요', '새 업데이트 · 공지 · 건의 답변, 가끔 보상 · 전투 소식을 이렇게 알려 드릴게요', 'test', 600);
  perform public.push_kick();
  return 'ok';
end; $$;

revoke all on function public.push_verkey(text) from public, anon, authenticated;
revoke all on function public.push_kick(boolean) from public, anon, authenticated;
revoke all on function public.push_broadcast(text, text, text, text, int) from public, anon, authenticated;
revoke all on function public.push_on_notice() from public, anon, authenticated;
revoke all on function public.push_on_board() from public, anon, authenticated;
revoke all on function public.push_tick() from public, anon, authenticated;
revoke all on function public.push_ok(text) from public, anon, authenticated;
revoke all on function public.push_state(text) from public;
revoke all on function public.push_setkeys(text, text, jsonb) from public;
revoke all on function public.push_ver(text, text, text, text, text) from public;
revoke all on function public.push_take(text, int) from public;
revoke all on function public.push_done(text, jsonb) from public;
revoke all on function public.push_vapid() from public;
revoke all on function public.push_save(text, text, text, boolean, boolean, int) from public;
revoke all on function public.push_drop(text) from public;
revoke all on function public.push_test(text) from public;
grant execute on function public.push_state(text) to anon, authenticated;
grant execute on function public.push_setkeys(text, text, jsonb) to anon, authenticated;
grant execute on function public.push_ver(text, text, text, text, text) to anon, authenticated;
grant execute on function public.push_take(text, int) to anon, authenticated;
grant execute on function public.push_done(text, jsonb) to anon, authenticated;
grant execute on function public.push_vapid() to anon, authenticated;
grant execute on function public.push_save(text, text, text, boolean, boolean, int) to anon, authenticated;
grant execute on function public.push_drop(text) to anon, authenticated;
grant execute on function public.push_test(text) to anon, authenticated;

-- 5분마다 (같은 이름이면 바꿔 씀)
select cron.schedule('ldr-push', '*/5 * * * *', 'select public.push_tick()');
