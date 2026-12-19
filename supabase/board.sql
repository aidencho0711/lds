-- ============================================================
-- Last Drop Royale — 건의 게시판 (v24.5, Supabase SQL Editor 에서 실행 · 여러 번 실행해도 안전)
--  · 누구나 글을 읽고(로그인 없이도), 로그인한 계정은 "이런 기능을 넣어 주세요" 글을 쓴다
--  · 개발자·부개발자(public.admins — admin.sql)는 글마다 수락 · 거절(답변 한 줄 선택) · 되돌리기 · 삭제
--  · 글쓴이는 자기 글을 지울 수 있다 · 로그인한 계정은 남의 글에 공감(추천) — 계정마다 글 하나에 한 번
--  · 표는 RLS 를 켜고 정책을 두지 않는다 — API 로는 표를 직접 못 읽고 못 쓴다. 아래 함수만 (security definer · 서버가 계정 확인)
--  · admin.sql 다음에 실행 (public.admins · public.profiles 를 씀)
-- ============================================================

create table if not exists public.board_posts (
  id           bigint generated always as identity primary key,
  author       uuid references auth.users (id) on delete set null,   -- 계정을 지우면 글은 남고 글쓴이는 비움
  author_name  text not null default '',                              -- 쓸 때의 아이디 (계정이 없어진 뒤 보여 줄 이름)
  title        text not null check (char_length(title) between 2 and 60),
  body         text not null default '' check (char_length(body) <= 1000),
  status       text not null default 'open' check (status in ('open', 'accepted', 'rejected')),   -- 검토 중 · 수락 · 거절
  note         text check (char_length(note) <= 300),                -- 개발자·부개발자의 답변 한 줄
  decided_uid  uuid, decided_by text, decided_at timestamptz,
  created_at   timestamptz not null default now()
);
alter table public.board_posts enable row level security;   -- 정책 없음: 아래 함수로만
revoke all on table public.board_posts from public, anon, authenticated;
create index if not exists board_posts_new on public.board_posts (id desc);
create index if not exists board_posts_author on public.board_posts (author, created_at desc);
create index if not exists board_posts_status on public.board_posts (status, id desc);
-- 올린 기록 (하루 한도용) — 글을 지워도 남아서, 지우고 다시 올려 한도를 넘을 수 없다 (이틀 지난 기록은 글쓰기 때 정리)
create table if not exists public.board_sends (
  author     uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.board_sends enable row level security;   -- 정책 없음: 아래 함수로만
revoke all on table public.board_sends from public, anon, authenticated;
create index if not exists board_sends_author on public.board_sends (author, created_at desc);
-- v24.5 공감(추천): 계정마다 글 하나에 한 번 (다시 누르면 취소) · 글의 likes 칸은 빨리 보여 주고 정렬하려고 같이 세어 둔 수
alter table public.board_posts add column if not exists likes int not null default 0;
create table if not exists public.board_likes (
  post_id    bigint not null references public.board_posts (id) on delete cascade,   -- 글을 지우면 공감도 같이
  uid        uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, uid)
);
alter table public.board_likes enable row level security;   -- 정책 없음: 아래 함수로만
revoke all on table public.board_likes from public, anon, authenticated;
create index if not exists board_posts_top on public.board_posts (likes desc, id desc);

-- v38.1 부개발자 직함 칸 (admin.sql 과 같음 — 이 파일만 다시 실행해도 아래 board_row 가 만들어지게)
alter table public.admins add column if not exists title text;
-- 글 한 줄 → 게임에 보낼 모양 (안에서만 씀)
create or replace function public.board_row(p public.board_posts) returns jsonb
language sql security definer set search_path = '' stable as $$
  select jsonb_build_object(
    'id', p.id, 'title', p.title, 'body', p.body, 'status', p.status, 'note', p.note,
    'decided_by', p.decided_by, 'decided_at', p.decided_at, 'created_at', p.created_at,
    'author_name', coalesce((select pr.username from public.profiles pr where pr.id = p.author), nullif(p.author_name, ''), '(탈퇴한 계정)'),
    'author_role', (select a.role from public.admins a where a.id = p.author),   -- 'dev' · 'sub' · null — 글쓴이가 개발자·부개발자면 표시
    'author_title', (select a.title from public.admins a where a.id = p.author and a.role = 'sub'),   -- v38.1 부개발자 직함 (없으면 null → '부개발자')
    'likes', p.likes,
    'liked', exists (select 1 from public.board_likes l where l.post_id = p.id and l.uid = auth.uid()),
    'mine', p.author is not null and p.author = auth.uid());
$$;

-- 목록 (로그인 없이도) — p_filter: 'all' · 'open' · 'accepted' · 'rejected' · 'mine' · 'top'(공감 많은 순 50개 · 더 보기 없음) · p_before: 이 번호보다 앞 글 (더 보기)
--  돌려주는 값: { posts: [...], more: 더 있나, me: { login, role, used, daily } , counts: { open, accepted, rejected } }
create or replace function public.board_list(p_filter text default 'all', p_before bigint default null, p_limit int default 30) returns jsonb
language plpgsql security definer set search_path = '' stable as $$
declare
  me  uuid := auth.uid();
  rl  text := (select a.role from public.admins a where a.id = auth.uid());
  lim int := least(greatest(coalesce(p_limit, 30), 1), 50);
  f   text := coalesce(p_filter, 'all');
  ps  jsonb;
  n   int;
begin
  if f not in ('all', 'open', 'accepted', 'rejected', 'mine', 'top') then f := 'all'; end if;
  if f = 'top' then   -- 공감 많은 순 (같으면 새 글 먼저) · 공감 1개 이상만
    select coalesce(jsonb_agg(public.board_row(q) order by q.likes desc, q.id desc), '[]'::jsonb) into ps from (
      select * from public.board_posts b where b.likes > 0 order by b.likes desc, b.id desc limit 50) q;
    n := 0; lim := 50;
  else
    select coalesce(jsonb_agg(public.board_row(q) order by q.id desc), '[]'::jsonb), count(*) into ps, n from (
      select * from public.board_posts b
       where (p_before is null or b.id < p_before)
         and (f = 'all' or (f = 'mine' and me is not null and b.author = me) or b.status = f)
       order by b.id desc limit lim + 1) q;
  end if;
  if n > lim then ps := ps - lim; end if;   -- 하나 더 읽어 '더 보기'가 있는지만 확인
  return jsonb_build_object('posts', ps, 'more', n > lim,
    'me', jsonb_build_object('login', me is not null, 'role', rl,
      'used', case when me is null then 0 else (select count(*) from public.board_sends s where s.author = me and s.created_at > now() - interval '24 hours') end,
      'daily', case when rl is not null then 20 else 3 end),
    'counts', (select jsonb_build_object('open', count(*) filter (where status = 'open'), 'accepted', count(*) filter (where status = 'accepted'), 'rejected', count(*) filter (where status = 'rejected')) from public.board_posts));
end; $$;

-- 글쓰기 (로그인한 계정) — 제목 2~60자 · 내용 1000자까지 · 24시간에 3개(개발자·부개발자 20개) · 같은 계정은 1분에 한 번
--  돌려주는 값: { ok: true, id } · { err: 'auth' | 'title' | 'body' | 'daily' | 'wait' }
create or replace function public.board_post(p_title text, p_body text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me  uuid := auth.uid();
  t   text := btrim(regexp_replace(coalesce(p_title, ''), '[[:cntrl:]]+', ' ', 'g'));
  b   text := btrim(regexp_replace(coalesce(p_body, ''), '[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]+', '', 'g'));
  lim int;
  nid bigint;
begin
  if me is null then return jsonb_build_object('err', 'auth'); end if;
  if char_length(t) < 2 or char_length(t) > 60 then return jsonb_build_object('err', 'title'); end if;
  if char_length(b) > 1000 then return jsonb_build_object('err', 'body'); end if;
  perform pg_advisory_xact_lock(hashtext('ldr-board:' || me::text));   -- 같은 계정이 동시에 보내도 한도를 넘지 않게
  lim := case when exists (select 1 from public.admins a where a.id = me) then 20 else 3 end;
  if (select count(*) from public.board_sends s where s.author = me and s.created_at > now() - interval '24 hours') >= lim then return jsonb_build_object('err', 'daily'); end if;
  if exists (select 1 from public.board_sends s where s.author = me and s.created_at > now() - interval '1 minute') then return jsonb_build_object('err', 'wait'); end if;
  insert into public.board_posts (author, author_name, title, body)
    values (me, coalesce((select pr.username from public.profiles pr where pr.id = me), ''), t, b) returning id into nid;
  insert into public.board_sends (author) values (me);
  delete from public.board_sends s where s.author = me and s.created_at < now() - interval '2 days';   -- 오래된 기록 정리
  return jsonb_build_object('ok', true, 'id', nid);
end; $$;

-- 수락 · 거절 · 되돌리기 (개발자·부개발자만) — p_status: 'accepted' · 'rejected' · 'open'(검토 중으로 되돌림 · 답변도 지움)
--  돌려주는 값: 'ok' · 'denied' · 'notfound' · 'status' · 'note'
create or replace function public.board_decide(p_id bigint, p_status text, p_note text default '') returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  nt text := btrim(regexp_replace(coalesce(p_note, ''), '[[:cntrl:]]+', ' ', 'g'));
begin
  if me is null or not exists (select 1 from public.admins a where a.id = me) then return 'denied'; end if;
  if p_status not in ('accepted', 'rejected', 'open') then return 'status'; end if;
  if char_length(nt) > 300 then return 'note'; end if;
  if p_status = 'open' then
    update public.board_posts set status = 'open', note = null, decided_uid = null, decided_by = null, decided_at = null where id = p_id;
  else
    update public.board_posts set status = p_status, note = nullif(nt, ''), decided_uid = me,
           decided_by = coalesce((select pr.username from public.profiles pr where pr.id = me), ''), decided_at = now() where id = p_id;
  end if;
  if not found then return 'notfound'; end if;
  return 'ok';
end; $$;

-- 글 지우기 — 개발자·부개발자는 아무 글이나 · 글쓴이는 자기 글
--  돌려주는 값: 'ok' · 'denied' · 'notfound' · 'auth'
create or replace function public.board_delete(p_id bigint) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  au uuid;
begin
  if me is null then return 'auth'; end if;
  select author into au from public.board_posts where id = p_id;
  if not found then return 'notfound'; end if;
  if au is distinct from me and not exists (select 1 from public.admins a where a.id = me) then return 'denied'; end if;
  delete from public.board_posts where id = p_id;
  return 'ok';
end; $$;

-- v24.5 공감 누르기 · 다시 누르면 취소 (로그인한 계정 · 자기 글에는 못 누름)
--  돌려주는 값: { ok: true, liked, likes } · { err: 'auth' | 'notfound' | 'self' }
create or replace function public.board_like(p_id bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  au uuid;
  on_ boolean;
  n  int;
begin
  if me is null then return jsonb_build_object('err', 'auth'); end if;
  select author into au from public.board_posts where id = p_id for update;   -- 같은 글을 동시에 눌러도 수가 맞게
  if not found then return jsonb_build_object('err', 'notfound'); end if;
  if au = me then return jsonb_build_object('err', 'self'); end if;
  delete from public.board_likes where post_id = p_id and uid = me;
  if found then on_ := false; else insert into public.board_likes (post_id, uid) values (p_id, me); on_ := true; end if;
  select count(*) into n from public.board_likes where post_id = p_id;
  update public.board_posts set likes = n where id = p_id;
  return jsonb_build_object('ok', true, 'liked', on_, 'likes', n);
end; $$;

-- 권한: 목록은 손님도 · 쓰기·결정·지우기는 로그인한 계정 (함수 안에서 다시 확인) · board_row 는 안에서만
revoke all on function public.board_row(public.board_posts) from public, anon, authenticated;
revoke all on function public.board_list(text, bigint, int) from public;
revoke all on function public.board_post(text, text) from public, anon;
revoke all on function public.board_decide(bigint, text, text) from public, anon;
revoke all on function public.board_delete(bigint) from public, anon;
revoke all on function public.board_like(bigint) from public, anon;
grant execute on function public.board_list(text, bigint, int) to anon, authenticated;
grant execute on function public.board_post(text, text) to authenticated;
grant execute on function public.board_decide(bigint, text, text) to authenticated;
grant execute on function public.board_delete(bigint) to authenticated;
grant execute on function public.board_like(bigint) to authenticated;
