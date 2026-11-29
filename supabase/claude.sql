-- ============================================================
-- Last Drop Royale — 클로드에게 요청 (v24.4 · Supabase SQL Editor에서 한 번 실행)
--  · 개발자·부개발자(public.admins — admin.sql)가 게임의 개발자 도구 → '클로드에게 요청' 창(src/10_dev_ask.js)에서
--    고칠 것·더할 것을 보낸다: 대상(LDR · 백룸 · 다른 게임) · 내용 · 스크린샷(3장까지) · 이어서 보낼 앞 요청
--  · 보내는 순간 이 서버가 클라우드 클로드(Claude Code 루틴 'LDR 클로드 요청')를 깨운다
--    pg_net 으로 루틴의 fire 주소에 POST — 주소와 토큰은 Vault 에만 (이름 claude_fire_url · claude_fire_token, 사용자가 직접 넣음)
--    → 게임 번들 · 이 표 · 저장소 어디에도 토큰이 없다
--  · 깨울 때마다 그 요청 하나만 다룰 수 있는 1회용 열쇠를 새로 만들어 같이 보낸다 (표에는 열쇠의 SHA-256 만)
--    클로드는 그 열쇠 + 자기가 만든 작업 열쇠의 해시로 claude_job_take 를 불러 맡는다 → 서버가 작성자가 지금도 관리자인지 다시 확인
--    → 같은 요청을 두 세션이 함께 처리할 수 없다 (두 번째는 'taken' · 다시 깨우면 앞의 열쇠는 모두 무효)
--    응답을 못 받은 같은 세션은 같은 두 열쇠로 다시 불러 같은 일을 받는다 · 작업 열쇠로 진행(note) · 스크린샷(shot) · 결과·커밋(done)
--  · 상태: queued 대기 → working 작업 중 → done 완료 / review 배포 승인 대기 / accept 개발자 수락 대기 / failed 실패 / refused 거절 / canceled 취소
--    review → (개발자가 승인) approved 배포 대기 → working(배포) → done · accept → (개발자가 수락) queued → …
--  · 길(lane): 맡을 때 서버가 정한다 — 'prod' 운영에 올려도 됨(승인된 배포 · 개발자의 LDR 요청이고 승인 안 된 앞 요청 위가 아님) · 'review' 그 밖
--    review 길의 만들기는 커밋을 달고 '완료'로 닫을 수 없다(승인 대기로) · 승인은 작업 브랜치 claude/req-<번호> 의 그 커밋(head)에 묶인다
--  · 누가 무엇을 · 어디까지 자동인지(처리 규칙)는 docs/claude-inbox.md — 클로드가 처리할 때마다 읽는다
--    서버가 지키는 것: 관리자만 보내고 읽음 · 수락·승인은 개발자만 · 승인된 커밋만 배포 · 부개발자 동시 3개 · 하루 6개 · 다시 시도 2번
--  · 두 표 모두 RLS 를 켜고 정책을 두지 않으며 anon·authenticated 의 표 권한도 거둔다 → REST 로 직접 읽거나 쓸 수 없고 아래 함수로만
--  · 연결 시험: SQL Editor 에서 select public.claude_probe(); → 계정 없이 '시험 신호'를 보내 클로드가 답만 적는다 (저장소는 건드리지 않음)
--  admin.sql 다음에 실행. 여러 번 실행해도 안전 (if not exists / or replace)
-- ============================================================

-- pg_net: 서버에서 HTTP POST (이미 켜져 있으면 그대로 — 스키마 extensions 에, 함수는 net.* )
create extension if not exists pg_net with schema extensions;
-- pg_cron: 열린 요청이 있는 동안만 1분마다 깨우기 결과 확인 · 실패한 깨우기 다시 (claude_tick — 다 끝나면 스스로 멈춤)
--  켜지 못해도 나머지는 그대로 만든다 (그때는 게임 창이 목록을 받을 때만 확인)
do $$ begin
  create extension if not exists pg_cron with schema pg_catalog;
  grant usage on schema cron to postgres;
exception when others then
  raise notice 'pg_cron 없이 계속: %', sqlerrm;
end $$;

-- 요청 대상: 게임마다 한 줄 (게임이 생기면 여기에 한 줄 + 루틴에 그 저장소 추가)
--  ship: 'auto' 개발자 요청은 끝나면 바로 운영 배포 · 'review' 개발자가 창에서 승인해야 운영 배포 · 'none' 저장소가 없어 답·계획만
create table if not exists public.claude_targets (
  key    text primary key check (key ~ '^[a-z][a-z0-9_]{0,15}$'),
  name   text not null,
  repo   text,                                   -- GitHub 'owner/name' (null = 아직 없음)
  branch text not null default 'main',           -- 운영 브랜치
  site   text,                                   -- 운영 주소
  ship   text not null default 'review' check (ship in ('auto', 'review', 'none')),
  sort   int not null default 0,
  live   boolean not null default true
);
alter table public.claude_targets enable row level security;
insert into public.claude_targets (key, name, repo, branch, site, ship, sort) values
  ('ldr', 'Last Drop Royale', 'aidencho0711/lds', 'main', 'https://lds-training.vercel.app/', 'auto', 1),
  ('br', '백룸 (THE BACKROOMS)', 'aidencho0711/The-Backrooms', 'main', 'https://backrooms-theta.vercel.app/', 'review', 2),
  ('sde', 'Sword Destiny EX', 'aidencho0711/sword-destiny-ex', 'master', null, 'review', 3),
  ('new', '새 게임 · 기타', null, 'main', null, 'none', 9)
on conflict (key) do nothing;

create table if not exists public.claude_requests (
  id           bigint generated always as identity primary key,
  author       uuid references auth.users (id) on delete set null,   -- 보낸 계정 (시험 신호는 null)
  author_name  text not null default '',
  author_role  text not null default '',          -- 보낼 때의 역할 'dev' · 'sub' ('' = 시험 신호)
  target       text not null references public.claude_targets (key),
  body         text not null,
  shots        jsonb not null default '[]'::jsonb,   -- 스크린샷 data URL (JPEG·PNG·WebP) 3장까지
  ref          bigint references public.claude_requests (id) on delete set null,   -- 이어서 보낸 앞 요청
  probe        boolean not null default false,       -- 연결 시험 (claude_probe)
  status       text not null default 'queued' check (status in ('queued', 'working', 'accept', 'review', 'approved', 'done', 'failed', 'refused', 'canceled')),
  job          text not null default 'work' check (job in ('work', 'ship')),   -- 다음에 깨울 때 할 일: 만들기 · 승인된 것 배포
  lane         text check (lane in ('prod', 'review')),   -- 맡을 때 서버가 정한 길 (위 머리말)
  accepted_uid uuid, accepted_by text, accepted_at timestamptz,   -- 개발자가 부개발자의 큰·이상한 요청을 수락
  approved_uid uuid, approved_by text, approved_at timestamptz,   -- 개발자가 운영 배포를 승인
  closed_by    text,                                 -- 취소·거절한 사람
  progress     text,                                 -- 작업 중 한 줄 상황
  reply        text,                                 -- 클로드의 답 (여러 번 맡으면 이어 붙음 · 새 것이 뒤)
  commits      jsonb not null default '[]'::jsonb,   -- [{ repo, sha, url, title }]
  links        jsonb not null default '[]'::jsonb,   -- [{ label, url }] 미리보기 · 운영
  branch       text,                                 -- 배포 승인을 기다리는 작업 브랜치 (claude/req-<번호>)
  head         text,                                 -- 그 브랜치에서 승인받을 커밋 (40자 sha) — 승인하면 이 커밋만 배포
  session_url  text,                                 -- 가장 최근 클로드 세션 (claude.ai — 루틴 주인만 열 수 있음)
  tok_hash     bytea,                                -- 지금 열쇠의 SHA-256 (평문은 보관하지 않음 · 깨우기 열쇠 → 맡은 뒤엔 작업 열쇠)
  take_hash    bytea,                                -- 맡을 때 쓴 깨우기 열쇠의 SHA-256 (같은 세션이 다시 맡기 확인용)
  done_hash    bytea,                                -- 결과를 적은 작업 열쇠의 SHA-256 (같은 결과를 다시 보내면 'ok')
  fire_req     bigint, fire_ok boolean, fire_retry boolean, fire_n int not null default 0, fired_at timestamptz, fire_err text,   -- 깨우기 (pg_net 요청 번호 · 성공 여부 · 다시 해 볼 실패인가 · 횟수 · 오류)
  runs         int not null default 0,               -- 클로드가 맡은 횟수
  retries      int not null default 0,               -- '다시 시도'를 누른 횟수 (부개발자는 2번까지)
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  started_at   timestamptz,
  finished_at  timestamptz
);
alter table public.claude_requests enable row level security;   -- 정책 없음: API 로는 아무도 못 읽음 (아래 함수만)
create index if not exists claude_requests_author on public.claude_requests (author, created_at desc);
create index if not exists claude_requests_pending on public.claude_requests (status) where status in ('queued', 'working', 'accept', 'review', 'approved');
revoke all on table public.claude_requests from public, anon, authenticated;
revoke all on table public.claude_targets from public, anon, authenticated;

-- ---------- 안에서만 쓰는 함수 (anon·authenticated 는 부를 수 없음) ----------
-- JSON 글 → jsonb (형식이 틀리면 null)
create or replace function public.claude_json(t text) returns jsonb
language plpgsql immutable set search_path = '' as $$
begin
  return t::jsonb;
exception when others then
  return null;
end; $$;

-- 64자 무작위 열쇠 (gen_random_uuid 두 개 — 244비트)
create or replace function public.claude_newkey() returns text
language sql volatile set search_path = '' as $$
  select replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
$$;

-- 열쇠 글 → SHA-256 (64자 소문자 16진수가 아니면 null — 엉터리 열쇠는 해시하지도 행을 잠그지도 않는다)
create or replace function public.claude_hash(p_key text) returns bytea
language sql immutable set search_path = '' as $$
  select case when p_key ~ '^[0-9a-f]{64}$' then sha256(convert_to(p_key, 'UTF8')) end;
$$;

-- Vault 값 하나 (앞뒤 공백·줄바꿈을 자름 — pg_net 은 머리글에 줄바꿈이 있으면 보내지 않는다) · 없으면 ''
create or replace function public.claude_secret(p_name text) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select btrim(s.decrypted_secret, chr(9) || chr(10) || chr(13) || ' ') from vault.decrypted_secrets s
                    where s.name = p_name order by s.updated_at desc limit 1), '');
$$;

-- 루틴 fire 주소 · 토큰이 Vault 에 있는가
create or replace function public.claude_ready() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.claude_secret('claude_fire_url') ~ '^https://' and public.claude_secret('claude_fire_token') <> '';
$$;

-- 아직 확인할 깨우기가 있는가 (응답을 기다림 · 1분 뒤 다시 깨울 것)
create or replace function public.claude_pending() returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.claude_requests q
                  where q.status in ('queued', 'approved', 'working') and q.fire_req is not null and q.fire_ok is null and q.fired_at > now() - interval '6 hours')
      or exists (select 1 from public.claude_requests q
                  where q.status in ('queued', 'approved') and q.fire_ok is false and q.fire_retry and q.fire_n < 3);
$$;

-- pg_cron 일: 켜면 1분마다 claude_check · 끄면(확인할 것이 없을 때만) 멈춤 — 같은 잠금으로 켜고 끄기가 엇갈리지 않게
--  pg_cron 이 없으면 조용히 넘어감 (그때는 게임 창이 목록을 받을 때만 확인)
create or replace function public.claude_tick(p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('ldr-claude-check'));
  if p_on then
    perform cron.schedule('ldr-claude-check', '* * * * *', 'select public.claude_check()');   -- 이름이 같으면 고쳐 씀
  elsif not public.claude_pending() and exists (select 1 from cron.job where jobname = 'ldr-claude-check') then
    perform cron.unschedule('ldr-claude-check');
  end if;
exception when others then
  null;
end; $$;

-- 클로드 깨우기: 새 1회용 열쇠(앞 열쇠는 무효) → 루틴 fire 주소에 POST (pg_net — 이 트랜잭션이 끝난 뒤 보냄 · 응답은 claude_check 가 확인)
--  보내는 글(text): {"ldr_request": 번호, "key": 열쇠, "job": "work"|"ship", "target": 대상, "probe": 참·거짓} — 내용은 보내지 않는다 (클로드가 열쇠로 받아 감)
--  Vault 가 비어 있으면 fire_err 'setup' 으로 남겨 두고, Vault 를 채운 뒤 claude_check 가 다시 깨운다
create or replace function public.claude_fire(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r   public.claude_requests;
  u   text := public.claude_secret('claude_fire_url');
  k   text := public.claude_secret('claude_fire_token');
  t   text := public.claude_newkey();
  rid bigint;
begin
  select * into r from public.claude_requests where id = p_id for update;
  if not found or r.status not in ('queued', 'approved') then return; end if;
  if u !~ '^https://' or k = '' then
    update public.claude_requests
       set tok_hash = null, take_hash = null, fire_err = 'setup', fire_ok = null, fire_retry = null, fire_req = null, fired_at = now(), updated_at = now()
     where id = p_id;
    return;
  end if;
  select net.http_post(
      url := u,
      body := jsonb_build_object('text', jsonb_build_object('ldr_request', r.id, 'key', t, 'job', r.job, 'target', r.target, 'probe', r.probe)::text),
      headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || k,
                                    'anthropic-version', '2023-06-01', 'anthropic-beta', 'experimental-cc-routine-2026-04-01'),
      timeout_milliseconds := 20000)
    into rid;
  update public.claude_requests
     set tok_hash = sha256(convert_to(t, 'UTF8')), take_hash = null, session_url = null, fire_req = rid, fire_ok = null, fire_retry = null, fire_err = null,
         fire_n = fire_n + 1, fired_at = now(), updated_at = now()
   where id = p_id;
  perform public.claude_tick(true);
end; $$;

-- 깨우기 결과 확인 (pg_cron 1분마다 · 목록을 받을 때마다): pg_net 응답이 오면 성공(세션 주소 기록) · 실패(오류 기록)
--  다시 깨우기(1분 뒤 · 3번까지)는 다시 해 볼 만한 실패만: 연결 실패 · 429 · 5xx — 시간 초과는 이미 닿았을 수 있어 하지 않음 (10분 뒤 '다시 시도')
--  400·401·403·404 는 설정 문제라 하지 않음 (fire_err 에 답을 남김) · Vault 가 비어 있던 것('setup')은 채워졌으면 바로
--  여럿이 동시에 불러도: 다른 쪽이 잡고 있는 행은 건너뛰고(skip locked), 이미 다시 깨운 행은 조건이 바뀌어 빠진다 · 옛 응답은 새 깨우기를 덮지 않는다
--  더 확인할 것이 없으면 pg_cron 일을 끈다
create or replace function public.claude_check() returns void
language plpgsql security definer set search_path = '' as $$
declare
  r   record;
  s   int;
  c   text;
  e   text;
  tmo boolean;
begin
  --  작업 중(working)인 것도 본다: 응답을 확인하기 전에 클로드가 이미 맡았으면 세션 주소만 적는다 (다시 깨우기는 대기 · 배포 대기만)
  for r in select q.id, q.fire_req from public.claude_requests q
            where q.status in ('queued', 'approved', 'working') and q.fire_req is not null and q.fire_ok is null and q.fired_at > now() - interval '6 hours'
            for update of q skip locked loop
    select h.status_code, h.content, h.error_msg, coalesce(h.timed_out, false) into s, c, e, tmo from net._http_response h where h.id = r.fire_req;
    if not found then continue; end if;
    tmo := tmo or coalesce(e, '') ~* 'time(d)? ?out';   -- pg_net 판에 따라 timed_out 이 비고 오류 글에만 남는다
    if s between 200 and 299 then
      update public.claude_requests
         set fire_ok = true, fire_retry = null, fire_err = null,
             session_url = coalesce(nullif(public.claude_json(c) ->> 'claude_code_session_url', ''), session_url), updated_at = now()
       where id = r.id and fire_req = r.fire_req and fire_ok is null;
    else
      update public.claude_requests
         set fire_ok = false, fire_retry = (not tmo and (s is null or s = 429 or s >= 500)), updated_at = now(),
             fire_err = left(btrim(coalesce(s::text, '') || ' ' || coalesce(e, '') || case when tmo then ' timeout' else '' end || ' ' || coalesce(left(c, 200), '')), 300)
       where id = r.id and fire_req = r.fire_req and fire_ok is null;
    end if;
  end loop;
  for r in select q.id from public.claude_requests q
            where q.status in ('queued', 'approved') and q.fire_ok is false and q.fire_retry and q.fire_n < 3 and q.fired_at < now() - interval '1 minute'
            for update of q skip locked loop
    perform public.claude_fire(r.id);
  end loop;
  if public.claude_ready() then
    for r in select q.id from public.claude_requests q where q.status in ('queued', 'approved') and q.fire_err = 'setup' for update of q skip locked loop
      perform public.claude_fire(r.id);
    end loop;
  end if;
  perform public.claude_tick(false);
end; $$;

-- 요청 한 줄 → 게임 창에 보낼 모양 (열쇠 해시 · pg_net 번호는 빼고)
--  목록(p_full 거짓): 내용은 앞 1500자 · 답은 뒤 2000자(새 것이 뒤) + 원래 길이 — 펼치면 claude_req_get(p_full 참)으로 전부 · 스크린샷 내용까지
create or replace function public.claude_row(r public.claude_requests, p_full boolean) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
      'id', r.id, 'author', r.author, 'author_name', r.author_name, 'author_role', r.author_role, 'target', r.target,
      'body', case when p_full then r.body else left(r.body, 1500) end, 'body_len', char_length(r.body),
      'reply', case when p_full or r.reply is null then r.reply else right(r.reply, 2000) end, 'reply_len', coalesce(char_length(r.reply), 0),
      'shots_n', jsonb_array_length(r.shots), 'ref', r.ref, 'probe', r.probe, 'status', r.status, 'job', r.job, 'lane', r.lane,
      'accepted_by', r.accepted_by, 'accepted_at', r.accepted_at, 'approved_by', r.approved_by, 'approved_at', r.approved_at, 'closed_by', r.closed_by,
      'progress', r.progress, 'commits', r.commits, 'links', r.links, 'branch', r.branch, 'head', r.head, 'session_url', r.session_url,
      'fire_ok', r.fire_ok, 'fire_retry', r.fire_retry, 'fire_err', r.fire_err, 'fire_n', r.fire_n, 'fired_at', r.fired_at, 'runs', r.runs, 'retries', r.retries,
      'created_at', r.created_at, 'updated_at', r.updated_at, 'started_at', r.started_at, 'finished_at', r.finished_at)
    || case when p_full then jsonb_build_object('shots', r.shots) else '{}'::jsonb end;
$$;

-- ---------- 게임 창 (로그인한 개발자·부개발자) ----------
-- 창 정보: { role: 'dev'|'sub', ready: 루틴 연결 설정이 끝났는가, targets: [{ key, name, repo, branch, site, ship }], daily: 24시간에 보낼 수 있는 수, used: 쓴 수 }
create or replace function public.claude_req_info() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  my text;
begin
  select a.role into my from public.admins a where a.id = me;
  if me is null or my is null then raise exception 'not admin'; end if;
  return jsonb_build_object(
    'role', my, 'ready', public.claude_ready(),
    'daily', case when my = 'dev' then 40 else 6 end,
    'used', (select count(*) from public.claude_requests q where q.author = me and q.created_at > now() - interval '24 hours'),
    'targets', coalesce((select jsonb_agg(jsonb_build_object('key', t.key, 'name', t.name, 'repo', t.repo, 'branch', t.branch, 'site', t.site, 'ship', t.ship) order by t.sort, t.key)
                          from public.claude_targets t where t.live), '[]'::jsonb));
end; $$;

-- 요청 보내기 → { id } 또는 { err } — 보내자마자 클로드를 깨운다
--  err: 'denied' 관리자 아님 · 'target' 없는 대상 · 'body' 내용 2~6000자 · 'shots' 3장까지(장마다 data:image/jpeg|png|webp;base64 · 40만 자 · 모두 100만 자)
--       'ref' 없거나 볼 수 없는 앞 요청 · 'busy' 아직 끝나지 않은 내 요청이 많음(개발자 5 · 부개발자 3) · 'daily' 24시간에 개발자 40 · 부개발자 6
--  같은 사람의 보내기는 한 줄로 세운다 (동시에 여러 번 불러도 수 제한을 넘지 못하게)
create or replace function public.claude_req_send(p_target text, p_body text, p_shots jsonb default '[]'::jsonb, p_ref bigint default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me  uuid := auth.uid();
  my  text;
  nm  text;
  b   text := btrim(coalesce(p_body, ''));
  sh  jsonb := coalesce(p_shots, '[]'::jsonb);
  x   jsonb;
  tot int := 0;
  nid bigint;
begin
  select a.role into my from public.admins a where a.id = me;
  if me is null or my is null then return jsonb_build_object('err', 'denied'); end if;
  perform pg_advisory_xact_lock(hashtextextended('claude_req:' || me::text, 0));
  if not exists (select 1 from public.claude_targets t where t.key = p_target and t.live) then return jsonb_build_object('err', 'target'); end if;
  if char_length(b) < 2 or char_length(b) > 6000 then return jsonb_build_object('err', 'body'); end if;
  if jsonb_typeof(sh) <> 'array' or jsonb_array_length(sh) > 3 then return jsonb_build_object('err', 'shots'); end if;
  for x in select v from jsonb_array_elements(sh) as e(v) loop
    if jsonb_typeof(x) <> 'string' or char_length(x #>> '{}') > 400000 or (x #>> '{}') !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$' then
      return jsonb_build_object('err', 'shots');
    end if;
    tot := tot + char_length(x #>> '{}');
  end loop;
  if tot > 1000000 then return jsonb_build_object('err', 'shots'); end if;
  if p_ref is not null and not exists (select 1 from public.claude_requests q where q.id = p_ref and (q.author = me or my = 'dev')) then return jsonb_build_object('err', 'ref'); end if;
  if (select count(*) from public.claude_requests q where q.author = me and q.status in ('queued', 'working', 'approved')) >= (case when my = 'dev' then 5 else 3 end) then
    return jsonb_build_object('err', 'busy');
  end if;
  if (select count(*) from public.claude_requests q where q.author = me and q.created_at > now() - interval '24 hours') >= (case when my = 'dev' then 40 else 6 end) then
    return jsonb_build_object('err', 'daily');
  end if;
  select p.username into nm from public.profiles p where p.id = me;
  insert into public.claude_requests (author, author_name, author_role, target, body, shots, ref)
    values (me, coalesce(nm, ''), my, p_target, b, sh, p_ref)
    returning id into nid;
  perform public.claude_fire(nid);
  return jsonb_build_object('id', nid);
end; $$;

-- 요청 목록 (최근 것부터 · p_before 보다 앞 번호 · 50개까지): 개발자는 모두 · 부개발자는 자기 것 — 먼저 깨우기 결과를 확인 (claude_check)
--  첫 쪽(p_before 없음)에는 오래돼도 아직 손이 필요한 요청(대기·작업 중·수락 대기·승인 대기·배포 대기)을 50개까지 함께
create or replace function public.claude_req_list(p_limit int default 30, p_before bigint default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  my text;
begin
  select a.role into my from public.admins a where a.id = me;
  if me is null or my is null then raise exception 'not admin'; end if;
  perform public.claude_check();
  return coalesce((
    select jsonb_agg(public.claude_row(q, false) order by q.id desc)
      from public.claude_requests q
     where q.id in ((select r.id from public.claude_requests r
                      where (my = 'dev' or r.author = me) and (p_before is null or r.id < p_before)
                      order by r.id desc
                      limit least(greatest(coalesce(p_limit, 30), 1), 50))
                    union
                    (select r.id from public.claude_requests r
                      where p_before is null and (my = 'dev' or r.author = me) and r.status in ('queued', 'working', 'accept', 'review', 'approved')
                      order by r.id desc
                      limit 50))), '[]'::jsonb);
end; $$;

-- 요청 하나 (내용·답 전부 · 스크린샷 내용까지) · 볼 수 없으면 null
create or replace function public.claude_req_get(p_id bigint) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  my text;
  q  public.claude_requests;
begin
  select a.role into my from public.admins a where a.id = me;
  if me is null or my is null then raise exception 'not admin'; end if;
  select * into q from public.claude_requests r where r.id = p_id and (my = 'dev' or r.author = me);
  if not found then return null; end if;
  return public.claude_row(q, true);
end; $$;

-- 취소 · 거절: 보낸 사람 또는 개발자 — 대기 · 수락 대기 · 승인 대기 · 배포 대기 · (3시간 넘게 소식 없는) 작업 중
--  개발자가 남의 수락·승인 대기를 닫으면 '거절'(refused — 보낸 사람에게 알림) · 그 밖은 '취소'
--  열쇠를 지운다 → 이미 깨운 세션이 늦게 와도 맡지 못하고, 멈췄던 세션이 늦게 결과를 적지도 못함 · 돌려주는 값: 'ok' · 'denied' · 'notfound' · 'state'
create or replace function public.claude_req_cancel(p_id bigint) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  my text;
  nm text;
  q  public.claude_requests;
begin
  select a.role into my from public.admins a where a.id = me;
  if me is null or my is null then return 'denied'; end if;
  select * into q from public.claude_requests r where r.id = p_id for update;
  if not found or (my <> 'dev' and q.author is distinct from me) then return 'notfound'; end if;
  if not (q.status in ('queued', 'accept', 'review', 'approved') or (q.status = 'working' and q.updated_at < now() - interval '3 hours')) then return 'state'; end if;
  select p.username into nm from public.profiles p where p.id = me;
  update public.claude_requests
     set status = case when my = 'dev' and q.author is distinct from me and q.status in ('accept', 'review') then 'refused' else 'canceled' end,
         tok_hash = null, take_hash = null, closed_by = coalesce(nm, ''), progress = null, finished_at = now(), updated_at = now()
   where id = p_id;
  return 'ok';
end; $$;

-- 수락 (개발자만): 부개발자의 큰·이상한 요청(accept)을 진행 → 다시 대기 + 깨움 · 'ok' · 'denied' · 'notfound' · 'state'
create or replace function public.claude_req_accept(p_id bigint) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  nm text;
  q  public.claude_requests;
begin
  if me is null or not exists (select 1 from public.admins a where a.id = me and a.role = 'dev') then return 'denied'; end if;
  select * into q from public.claude_requests r where r.id = p_id for update;
  if not found then return 'notfound'; end if;
  if q.status <> 'accept' then return 'state'; end if;
  select p.username into nm from public.profiles p where p.id = me;
  update public.claude_requests
     set status = 'queued', job = 'work', accepted_uid = me, accepted_by = coalesce(nm, ''), accepted_at = now(), progress = null, fire_n = 0, updated_at = now()
   where id = p_id;
  perform public.claude_fire(p_id);
  return 'ok';
end; $$;

-- 배포 승인 (개발자만): 승인 대기(review — 작업 브랜치와 그 커밋 head 가 있는 것)를 운영에 배포 → 배포 대기 + 깨움 · 'ok' · 'denied' · 'notfound' · 'state'
--  head 는 승인 대기인 동안 바뀌지 않는다 (claude_job_done 만 쓰고, 그것도 작업 중일 때만) → 배포 세션은 이 커밋만 올린다
create or replace function public.claude_req_approve(p_id bigint) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  nm text;
  q  public.claude_requests;
begin
  if me is null or not exists (select 1 from public.admins a where a.id = me and a.role = 'dev') then return 'denied'; end if;
  select * into q from public.claude_requests r where r.id = p_id for update;
  if not found then return 'notfound'; end if;
  if q.status <> 'review' or coalesce(q.branch, '') = '' or coalesce(q.head, '') = '' then return 'state'; end if;
  select p.username into nm from public.profiles p where p.id = me;
  update public.claude_requests
     set status = 'approved', job = 'ship', approved_uid = me, approved_by = coalesce(nm, ''), approved_at = now(), progress = null, fire_n = 0, updated_at = now()
   where id = p_id;
  perform public.claude_fire(p_id);
  return 'ok';
end; $$;

-- 다시 시도: 보낸 사람 또는 개발자 (배포는 개발자만) — 새 열쇠로 다시 깨운다 (앞 세션의 열쇠는 무효)
--  · 실패(failed) → 대기(만들기) · 배포 대기(배포)로 되돌려 다시
--  · 대기 · 배포 대기인데 깨우기가 실패했거나 10분 넘게 아무도 맡지 않음
--  · 작업 중인데 3시간 넘게 소식이 없음 (세션이 멈춤 — 마지막 진행 줄을 답에 남김)
--  부개발자: 한 요청에 2번까지 · 끝나지 않은 요청이 3개면 'busy' (같은 사람의 보내기·다시 시도는 한 줄로)
--  돌려주는 값: 'ok' · 'denied' · 'notfound' · 'state' · 'wait'(아직 기다릴 때) · 'limit'(다시 시도 횟수) · 'busy'
create or replace function public.claude_req_retry(p_id bigint) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  my text;
  q  public.claude_requests;
begin
  select a.role into my from public.admins a where a.id = me;
  if me is null or my is null then return 'denied'; end if;
  perform pg_advisory_xact_lock(hashtextextended('claude_req:' || me::text, 0));
  select * into q from public.claude_requests r where r.id = p_id for update;
  if not found or (my <> 'dev' and q.author is distinct from me) then return 'notfound'; end if;
  if q.job = 'ship' and my <> 'dev' then return 'denied'; end if;
  if q.probe then return 'state'; end if;
  if q.status = 'failed' then null;
  elsif q.status in ('queued', 'approved') then
    if not coalesce(q.fire_ok is false or q.fire_err is not null or q.fired_at is null or q.fired_at < now() - interval '10 minutes', false) then return 'wait'; end if;
  elsif q.status = 'working' then
    if q.updated_at > now() - interval '3 hours' then return 'wait'; end if;
  else return 'state';
  end if;
  if my <> 'dev' then
    if q.retries >= 2 then return 'limit'; end if;
    if q.status = 'failed' and (select count(*) from public.claude_requests r where r.author = me and r.status in ('queued', 'working', 'approved')) >= 3 then return 'busy'; end if;
  end if;
  update public.claude_requests
     set status = case when q.job = 'ship' then 'approved' else 'queued' end, progress = null, fire_n = 0, retries = retries + 1, updated_at = now(),
         reply = case when q.status = 'working'
                      then right(coalesce(reply || E'\n\n', ''), 15800) || '(앞 세션이 결과를 적지 못하고 멈춤 · 마지막 진행: ' || coalesce(left(q.progress, 120), '없음') || ')'
                      else reply end
   where id = p_id;
  perform public.claude_fire(p_id);
  return 'ok';
end; $$;

-- ---------- 클로드 쪽 (루틴 세션 — 로그인 없이 공개 키(anon) + 열쇠) ----------
-- 맡기: 깨울 때 받은 열쇠(p_key) + 세션이 직접 만든 작업 열쇠의 SHA-256(p_run_hash, 64자 16진수)
--  · 대기(만들기) · 배포 대기(배포)인 요청을 '작업 중'으로 바꾸고, 이후 열쇠는 작업 열쇠 (서버는 해시만 안다)
--  · 같은 두 열쇠로 다시 부르면(응답을 못 받은 같은 세션) 10분 안에는 같은 일을 다시 준다 — 다른 세션은 'taken' · 엉터리 열쇠는 행을 잠그지도 않는다
--  · 작성자가 지금도 관리자인지 다시 확인 → 아니면 거절(refused)로 닫고 'author' · 배포는 승인한 계정이 지금도 개발자인지 ('approver' → 승인 대기로)
--  · 길(lane): 'prod' = 배포(job ship) · 또는 지금 개발자가 보낸 운영 바로 배포 대상(ship auto) 요청이면서 앞 요청이 승인 안 된 남의 작업 브랜치가 아닌 것 · 그 밖 'review'
--  돌려주는 것: { id, job, lane, probe, target{ key, name, repo, branch, site, ship }, body(배포 때는 null), shots_n, ref{ … }, runs, prev_started_at,
--                author{ name, role(지금), role_then }, accepted{ by, at }, approved{ by, at }, branch, head, reply(앞서 적은 답), commits, links, created_at }
--             또는 { err: 'key' | 'taken' | 'author' | 'approver' | 'bad' }
create or replace function public.claude_job_take(p_id bigint, p_key text, p_run_hash text, p_session text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  fh  bytea := public.claude_hash(p_key);
  rh  bytea;
  q   public.claude_requests;
  t   public.claude_targets;
  f   public.claude_requests;
  rn  text;
  ln  text;
  again boolean := false;
  su  text := nullif(left(btrim(coalesce(p_session, '')), 300), '');
begin
  if fh is null then return jsonb_build_object('err', 'key'); end if;
  if coalesce(p_run_hash, '') !~ '^[0-9a-f]{64}$' then return jsonb_build_object('err', 'bad'); end if;
  rh := decode(p_run_hash, 'hex');
  select * into q from public.claude_requests r where r.id = p_id and (r.tok_hash = fh or r.take_hash = fh) for update;
  if not found then return jsonb_build_object('err', 'key'); end if;
  if q.status = 'working' and q.take_hash = fh then
    if q.tok_hash is distinct from rh or q.started_at < now() - interval '10 minutes' then return jsonb_build_object('err', 'taken', 'status', q.status); end if;
    again := true;   -- 같은 세션이 다시 맡음 (응답을 못 받음) — 바꾸지 않고 같은 일을 다시 준다
  elsif q.tok_hash is distinct from fh then return jsonb_build_object('err', 'key');
  elsif q.status not in ('queued', 'approved') then return jsonb_build_object('err', 'taken', 'status', q.status);
  end if;
  if su is not null and su !~ '^https://claude\.ai/[A-Za-z0-9/_.?=&-]+$' then su := null; end if;
  if q.ref is not null then select * into f from public.claude_requests where id = q.ref; end if;
  select * into t from public.claude_targets where key = q.target;
  if not q.probe then
    select a.role into rn from public.admins a where a.id = q.author;
    if not again then
      if rn is null then
        update public.claude_requests
           set status = 'refused', tok_hash = null, take_hash = null, progress = null, finished_at = now(), updated_at = now(),
               reply = right(coalesce(reply || E'\n\n', ''), 15800) || '보낸 계정이 지금은 개발자·부개발자가 아니어서 처리하지 않았습니다 (서버 확인)'
         where id = p_id;
        return jsonb_build_object('err', 'author');
      end if;
      if q.job = 'ship' and not exists (select 1 from public.admins a where a.id = q.approved_uid and a.role = 'dev') then
        update public.claude_requests
           set status = 'review', tok_hash = null, take_hash = null, progress = null, updated_at = now(),
               reply = right(coalesce(reply || E'\n\n', ''), 15800) || '승인한 계정이 지금은 개발자가 아니어서 배포하지 않았습니다 — 개발자가 다시 승인해 주세요 (서버 확인)'
         where id = p_id;
        return jsonb_build_object('err', 'approver');
      end if;
    end if;
  end if;
  ln := case when again then q.lane
             when q.job = 'ship' then 'prod'
             when not q.probe and rn = 'dev' and t.ship = 'auto'
                  and not (f.id is not null and (   -- 앞 요청이 승인 안 된 작업일 수 있으면 review: 지금 개발자가 아닌 사람의 요청(승인을 거쳐 운영에 오른 것 빼고) · 승인 대기 중인 브랜치
                       (coalesce((select a.role from public.admins a where a.id = f.author), '') <> 'dev' and not (f.status = 'done' and (f.approved_at is not null or jsonb_array_length(f.commits) = 0)))
                       or (f.branch is not null and f.status in ('accept', 'review', 'approved')))) then 'prod'
             else 'review' end;
  if not again then
    update public.claude_requests
       set status = 'working', lane = ln, tok_hash = rh, take_hash = fh, runs = runs + 1, started_at = now(), updated_at = now(),
           progress = case when job = 'ship' then '클로드가 배포를 맡았습니다' else '클로드가 맡았습니다' end, session_url = coalesce(su, session_url)
     where id = p_id;
  end if;
  return jsonb_build_object(
    'id', q.id, 'job', q.job, 'lane', ln, 'probe', q.probe, 'again', again,
    'target', jsonb_build_object('key', t.key, 'name', t.name, 'repo', t.repo, 'branch', t.branch, 'site', t.site, 'ship', t.ship),
    'body', case when q.job = 'ship' then null else q.body end, 'shots_n', case when q.job = 'ship' then 0 else jsonb_array_length(q.shots) end,
    'author', jsonb_build_object('name', q.author_name, 'role', coalesce(rn, ''), 'role_then', q.author_role),
    'accepted', case when q.accepted_uid is null then null else jsonb_build_object('by', q.accepted_by, 'at', q.accepted_at) end,
    'approved', case when q.approved_uid is null then null else jsonb_build_object('by', q.approved_by, 'at', q.approved_at) end,
    'branch', q.branch, 'head', q.head, 'reply', q.reply, 'commits', q.commits, 'links', q.links, 'created_at', q.created_at,
    'runs', case when again then q.runs - 1 else q.runs end, 'prev_started_at', case when again then null else q.started_at end,
    'ref', case when f.id is null then null else jsonb_build_object('id', f.id, 'target', f.target, 'status', f.status, 'author_role', f.author_role, 'approved_at', f.approved_at,
                                                                     'body', case when q.job = 'ship' then null else f.body end, 'reply', f.reply, 'commits', f.commits, 'links', f.links, 'branch', f.branch, 'head', f.head) end);
end; $$;

-- 스크린샷 한 장 (0부터 · 작업 중일 때만) → data URL 글 · 열쇠가 틀리거나 없는 장이면 null
create or replace function public.claude_job_shot(p_id bigint, p_key text, p_i int) returns text
language plpgsql stable security definer set search_path = '' as $$
declare q public.claude_requests;
begin
  select * into q from public.claude_requests r where r.id = p_id and r.status = 'working' and r.tok_hash = public.claude_hash(p_key);
  if not found or p_i is null or p_i < 0 or p_i >= jsonb_array_length(q.shots) then return null; end if;
  return q.shots ->> p_i;
end; $$;

-- 진행 한 줄 (작업 중일 때만 · 300자) → 'ok' · 'key' · 'state'
create or replace function public.claude_job_note(p_id bigint, p_key text, p_text text) returns text
language plpgsql security definer set search_path = '' as $$
declare q public.claude_requests;
begin
  select * into q from public.claude_requests r where r.id = p_id and r.tok_hash = public.claude_hash(p_key) for update;
  if not found then return 'key'; end if;
  if q.status <> 'working' then return 'state'; end if;
  update public.claude_requests set progress = nullif(left(btrim(coalesce(p_text, '')), 300), ''), updated_at = now() where id = p_id;
  return 'ok';
end; $$;

-- 결과 적기 (작업 중일 때만) — 열쇠는 여기서 사라진다 (같은 열쇠 · 같은 상태로 다시 보내면 'ok' — 응답을 못 받은 재시도)
--  p_status: 'done' 끝남(운영 반영 · 답만) · 'review' 배포 승인 대기 · 'accept' 개발자 수락 대기(만들기 · 부개발자 요청 · 아직 수락 전만) · 'failed' 실패 · 'refused' 규칙상 거절
--   - review: 만들기 일 때만 · 저장소가 있는 대상만 · p_branch = 'claude/req-<번호>' · p_head = 그 브랜치에 올린 커밋 40자 (승인은 이 커밋에 묶임)
--   - review 길(lane)의 만들기는 커밋을 달고 'done' 으로 닫을 수 없다 → 'bad' (운영 배포는 승인을 거쳐야 하므로)
--  p_reply 8000자(앞서 적은 답 뒤에 · 넘치면 오래된 앞부분을 자름) · p_commits [{ repo, sha, url(https://github.com/…), title }] 20개 (뒤의 40개만 남김)
--  p_links [{ label(40자), url(https · 300자) }] 10개 (비어 있으면 앞 것 그대로)
--  p_close_ref: 이 요청이 운영에 올라가며 앞 요청(ref)의 승인 대기 커밋까지 함께 올렸으면 그 앞 요청도 '완료'로 닫음
--  돌려주는 값: 'ok' · 'key' · 'state' · 'bad'
create or replace function public.claude_job_done(p_id bigint, p_key text, p_status text, p_reply text,
                                                  p_commits jsonb default '[]'::jsonb, p_links jsonb default '[]'::jsonb,
                                                  p_branch text default null, p_head text default null, p_close_ref boolean default false) returns text
language plpgsql security definer set search_path = '' as $$
declare
  kh bytea := public.claude_hash(p_key);
  q  public.claude_requests;
  t  public.claude_targets;
  x  jsonb;
  cm jsonb := coalesce(p_commits, '[]'::jsonb);
  lk jsonb := coalesce(p_links, '[]'::jsonb);
  rp text := left(btrim(coalesce(p_reply, '')), 8000);
  br text := nullif(btrim(coalesce(p_branch, '')), '');
  hd text := nullif(btrim(coalesce(p_head, '')), '');
begin
  if kh is null then return 'key'; end if;
  select * into q from public.claude_requests r where r.id = p_id and (r.tok_hash = kh or r.done_hash = kh) for update;
  if not found then return 'key'; end if;
  if q.tok_hash is distinct from kh then return case when q.status = p_status then 'ok' else 'state' end; end if;   -- 이미 적은 결과를 다시 보냄
  if q.status <> 'working' then return 'state'; end if;
  if p_status is null or p_status not in ('done', 'review', 'accept', 'failed', 'refused') then return 'bad'; end if;
  select * into t from public.claude_targets where key = q.target;
  if p_status = 'review' and (q.job <> 'work' or q.probe or t.ship = 'none' or br is distinct from ('claude/req-' || q.id) or coalesce(hd, '') !~ '^[0-9a-f]{40}$') then return 'bad'; end if;
  if p_status = 'accept' and (q.job <> 'work' or q.probe or q.accepted_uid is not null
                              or not exists (select 1 from public.admins a where a.id = q.author and a.role = 'sub')) then return 'bad'; end if;
  if jsonb_typeof(cm) <> 'array' or jsonb_array_length(cm) > 20 or jsonb_typeof(lk) <> 'array' or jsonb_array_length(lk) > 10 then return 'bad'; end if;
  if p_status = 'done' and q.job = 'work' and q.lane is distinct from 'prod' and jsonb_array_length(cm) > 0 then return 'bad'; end if;
  for x in select v from jsonb_array_elements(cm) as e(v) loop
    if jsonb_typeof(x) <> 'object' or coalesce(x ->> 'sha', '') !~ '^[0-9a-f]{7,40}$' or coalesce(x ->> 'url', '') !~ '^https://github\.com/[A-Za-z0-9._/-]+$'
       or char_length(coalesce(x ->> 'url', '')) > 300 or char_length(coalesce(x ->> 'repo', '')) > 100 or char_length(coalesce(x ->> 'title', '')) > 200 then return 'bad'; end if;
  end loop;
  for x in select v from jsonb_array_elements(lk) as e(v) loop
    if jsonb_typeof(x) <> 'object' or coalesce(x ->> 'url', '') !~ '^https://[^\s<>"]+$' or char_length(coalesce(x ->> 'url', '')) > 308
       or char_length(coalesce(x ->> 'label', '')) not between 1 and 40 then return 'bad'; end if;
  end loop;
  update public.claude_requests
     set status = p_status, tok_hash = null, take_hash = null, done_hash = kh, progress = null, updated_at = now(),
         finished_at = case when p_status in ('done', 'failed', 'refused') then now() else finished_at end,
         reply = case when coalesce(reply, '') = '' then rp else right(reply, greatest(0, 16000 - char_length(rp) - 9)) || E'\n\n──────\n' || rp end,
         commits = (select coalesce(jsonb_agg(c order by o), '[]'::jsonb)
                      from (select c, o from jsonb_array_elements(q.commits || cm) with ordinality as e(c, o) order by o desc limit 40) z),
         links = case when jsonb_array_length(lk) > 0 then lk else links end,
         branch = case when p_status = 'review' then br when p_status = 'done' then null else branch end,
         head = case when p_status = 'review' then hd when p_status = 'done' then null else head end
   where id = p_id;
  if p_close_ref and p_status = 'done' and q.ref is not null and (q.job = 'ship' or q.lane = 'prod') then
    update public.claude_requests
       set status = 'done', branch = null, head = null, progress = null, finished_at = now(), updated_at = now(),
           reply = right(coalesce(reply || E'\n\n', ''), 15800) || '#' || q.id || ' 과 함께 운영에 올라갔습니다'
     where id = q.ref and status = 'review';
  end if;
  return 'ok';
end; $$;

-- ---------- 연결 시험 (SQL Editor 에서 postgres 로만 — 게임·anon 은 부를 수 없음) ----------
--  select public.claude_probe();  → 요청 번호. 1~3분 뒤:
--  select public.claude_check(); select id, status, fire_ok, fire_err, session_url, reply from public.claude_requests where id = <번호>;
--  클로드는 저장소를 건드리지 않고 환경(네트워크 · node · 브라우저 · 렌더 스모크 · push 권한)을 확인해 답만 적는다
create or replace function public.claude_probe(p_note text default '연결 시험') returns bigint
language plpgsql security definer set search_path = '' as $$
declare nid bigint;
begin
  insert into public.claude_requests (author, author_name, author_role, target, body, probe)
    values (null, '연결 시험', '', 'ldr', left(btrim(coalesce(p_note, '연결 시험')), 200), true)
    returning id into nid;
  perform public.claude_fire(nid);
  return nid;
end; $$;

-- ---------- 권한 ----------
revoke execute on function public.claude_json(text) from public, anon, authenticated;
revoke execute on function public.claude_newkey() from public, anon, authenticated;
revoke execute on function public.claude_hash(text) from public, anon, authenticated;
revoke execute on function public.claude_secret(text) from public, anon, authenticated;
revoke execute on function public.claude_ready() from public, anon, authenticated;
revoke execute on function public.claude_pending() from public, anon, authenticated;
revoke execute on function public.claude_tick(boolean) from public, anon, authenticated;
revoke execute on function public.claude_fire(bigint) from public, anon, authenticated;
revoke execute on function public.claude_check() from public, anon, authenticated;
revoke execute on function public.claude_row(public.claude_requests, boolean) from public, anon, authenticated;
revoke execute on function public.claude_probe(text) from public, anon, authenticated;
revoke execute on function public.claude_req_info() from public, anon;
revoke execute on function public.claude_req_send(text, text, jsonb, bigint) from public, anon;
revoke execute on function public.claude_req_list(int, bigint) from public, anon;
revoke execute on function public.claude_req_get(bigint) from public, anon;
revoke execute on function public.claude_req_cancel(bigint) from public, anon;
revoke execute on function public.claude_req_accept(bigint) from public, anon;
revoke execute on function public.claude_req_approve(bigint) from public, anon;
revoke execute on function public.claude_req_retry(bigint) from public, anon;
grant execute on function public.claude_req_info() to authenticated;
grant execute on function public.claude_req_send(text, text, jsonb, bigint) to authenticated;
grant execute on function public.claude_req_list(int, bigint) to authenticated;
grant execute on function public.claude_req_get(bigint) to authenticated;
grant execute on function public.claude_req_cancel(bigint) to authenticated;
grant execute on function public.claude_req_accept(bigint) to authenticated;
grant execute on function public.claude_req_approve(bigint) to authenticated;
grant execute on function public.claude_req_retry(bigint) to authenticated;
-- 클로드 쪽: 로그인 없이 부른다 — 열쇠가 맞을 때만 동작 (열쇠는 이 서버가 루틴에만 보냄)
revoke execute on function public.claude_job_take(bigint, text, text, text) from public;
revoke execute on function public.claude_job_shot(bigint, text, int) from public;
revoke execute on function public.claude_job_note(bigint, text, text) from public;
revoke execute on function public.claude_job_done(bigint, text, text, text, jsonb, jsonb, text, text, boolean) from public;
grant execute on function public.claude_job_take(bigint, text, text, text) to anon, authenticated;
grant execute on function public.claude_job_shot(bigint, text, int) to anon, authenticated;
grant execute on function public.claude_job_note(bigint, text, text) to anon, authenticated;
grant execute on function public.claude_job_done(bigint, text, text, text, jsonb, jsonb, text, text, boolean) to anon, authenticated;

-- ---------- 루틴 연결 (사용자가 직접 — 한 번만) ----------
--  claude.ai/code/routines → 'LDR 클로드 요청' → 트리거 추가 → API → 토큰 만들기 → 화면의 Fire URL 과 토큰을 아래 블록의 < > 자리에 붙여 넣고 실행
--  (토큰은 한 번만 보임 · 게임·저장소에 넣지 말 것 · 실행한 뒤 SQL Editor 의 그 글을 지울 것)
--  (다시 만들면 앞 토큰은 바로 무효 → select vault.update_secret((select id from vault.secrets where name = 'claude_fire_token'), '<새 토큰>');)
--  begin;
--  set local log_statement = 'none';
--  set local log_min_error_statement = 'panic';
--  select vault.create_secret('<Fire URL>', 'claude_fire_url', 'LDR 클로드 요청 — 루틴 fire 주소');
--  select vault.create_secret('<토큰 sk-ant-oat01-…>', 'claude_fire_token', 'LDR 클로드 요청 — 루틴 API 토큰');
--  commit;
