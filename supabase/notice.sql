-- ============================================================
-- Last Drop Royale — 공지사항 (v25.1, Supabase SQL Editor 에서 실행 · 여러 번 실행해도 안전)
--  · 개발자(public.admins role 'dev' — admin.sql)가 글 · 사진(4장까지)으로 공지를 올린다 — 일반 공지 · 업데이트 공지 두 가지
--  · 누구나(로그인 없이도) 로비에서 읽는다 · 새 공지는 로비에 들어올 때 한 번 크게 뜬다(popup)
--  · 사진은 게임이 줄여서 JPEG 데이터(data:image/jpeg;base64,…)로 보낸다 — 표에 글자로 저장 (Storage 버킷 없이)
--  · 지우기는 숨김(hidden_at) — 표에서 줄을 지우지 않는다
--  · 표는 RLS 를 켜고 정책을 두지 않는다 — API 로는 표를 직접 못 읽고 못 쓴다. 아래 함수만 (security definer · 서버가 계정 확인)
--  · admin.sql 다음에 실행 (public.admins · public.profiles 를 씀)
-- ============================================================

create table if not exists public.notices (
  id           bigint generated always as identity primary key,
  kind         text not null default 'general' check (kind in ('general', 'update')),   -- 일반 공지 · 업데이트 공지
  title        text not null check (char_length(title) between 1 and 80),
  body         text not null default '' check (char_length(body) <= 4000),
  ver          text not null default '' check (char_length(ver) <= 16),                -- 업데이트 공지의 버전 표시 (예: v25.1)
  pinned       boolean not null default false,                                         -- 맨 위에 고정
  popup        boolean not null default true,                                          -- 로비에 들어올 때 한 번 크게 띄움
  thumb        text check (thumb is null or char_length(thumb) <= 60000),              -- 첫 사진의 작은 그림 (목록용)
  nimg         int not null default 0,                                                 -- 사진 수
  author       uuid references auth.users (id) on delete set null,
  author_name  text not null default '',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz,
  hidden_at    timestamptz                                                             -- 지운 공지 (숨김)
);
alter table public.notices enable row level security;   -- 정책 없음: 아래 함수로만
create index if not exists notices_new on public.notices (id desc) where hidden_at is null;
-- 사진 (공지 하나에 한 줄 · 4장까지 배열로) — 목록에는 싣지 않고 공지를 열 때만 받는다
create table if not exists public.notice_imgs (
  notice_id  bigint primary key references public.notices (id) on delete cascade,
  imgs       text[] not null default '{}'
);
alter table public.notice_imgs enable row level security;   -- 정책 없음: 아래 함수로만

-- 공지 한 줄 → 게임에 보낼 모양 (안에서만 씀 · 사진은 빼고)
create or replace function public.notice_row(n public.notices) returns jsonb
language sql security definer set search_path = '' stable as $$
  select jsonb_build_object('id', n.id, 'kind', n.kind, 'title', n.title, 'body', n.body, 'ver', n.ver, 'pinned', n.pinned, 'popup', n.popup,
    'thumb', n.thumb, 'nimg', n.nimg, 'created_at', n.created_at, 'updated_at', n.updated_at,
    'author_name', coalesce((select pr.username from public.profiles pr where pr.id = n.author), nullif(n.author_name, ''), '개발자'));
$$;

-- 바뀐 것이 있나만 가볍게 (로비에서 2분마다) — 새 공지 · 고친 공지 · 지운 공지가 있으면 값이 바뀐다
create or replace function public.notice_peek() returns text
language sql security definer set search_path = '' stable as $$
  select coalesce(max(id), 0)::text || ':' || coalesce(extract(epoch from greatest(max(created_at), max(updated_at), max(hidden_at)))::bigint, 0)::text from public.notices;
$$;

-- 목록 (로그인 없이도) — p_kind: 'all' · 'general' · 'update' · p_before: 이 번호보다 앞 공지 (더 보기)
--  돌려주는 값: { notices: [...] (새 것 먼저), pins: [...] (첫 쪽에만 · 고정 공지), more, stamp, me: { role } }
create or replace function public.notice_list(p_kind text default 'all', p_before bigint default null, p_limit int default 12) returns jsonb
language plpgsql security definer set search_path = '' stable as $$
declare
  k   text := coalesce(p_kind, 'all');
  lim int := least(greatest(coalesce(p_limit, 12), 1), 30);
  ns  jsonb; pn jsonb := '[]'::jsonb; n int;
begin
  if k not in ('all', 'general', 'update') then k := 'all'; end if;
  select coalesce(jsonb_agg(public.notice_row(q) order by q.id desc), '[]'::jsonb), count(*) into ns, n from (
    select * from public.notices x where x.hidden_at is null and (p_before is null or x.id < p_before) and (k = 'all' or x.kind = k)
     order by x.id desc limit lim + 1) q;
  if n > lim then ns := ns - lim; end if;   -- 하나 더 읽어 '더 보기'가 있는지만 확인
  if p_before is null then
    select coalesce(jsonb_agg(public.notice_row(q) order by q.id desc), '[]'::jsonb) into pn from (
      select * from public.notices x where x.hidden_at is null and x.pinned and (k = 'all' or x.kind = k) order by x.id desc limit 10) q;
  end if;
  return jsonb_build_object('notices', ns, 'pins', pn, 'more', n > lim, 'stamp', public.notice_peek(),
    'me', jsonb_build_object('role', (select a.role from public.admins a where a.id = auth.uid())));
end; $$;

-- 공지 하나 + 사진 (로그인 없이도) — 없거나 지운 공지면 null
create or replace function public.notice_get(p_id bigint) returns jsonb
language sql security definer set search_path = '' stable as $$
  select public.notice_row(n) || jsonb_build_object('imgs', coalesce((select to_jsonb(i.imgs) from public.notice_imgs i where i.notice_id = n.id), '[]'::jsonb))
    from public.notices n where n.id = p_id and n.hidden_at is null;
$$;

-- 올리기 · 고치기 (개발자만) — p_id 가 null 이면 새 공지, 아니면 그 공지를 고침 (사진은 보낸 것으로 바뀜)
--  사진: 4장까지 · 한 장 data:image/(jpeg|png|webp);base64,… 400,000자까지 · 작은 그림 60,000자까지
--  돌려주는 값: { ok: true, id } · { err: 'denied' | 'kind' | 'title' | 'body' | 'ver' | 'empty' | 'imgs' | 'thumb' | 'notfound' }
create or replace function public.notice_save(p_id bigint, p_kind text, p_title text, p_body text, p_ver text, p_pinned boolean, p_popup boolean, p_imgs text[], p_thumb text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me  uuid := auth.uid();
  t   text := btrim(regexp_replace(coalesce(p_title, ''), '[[:cntrl:]]+', ' ', 'g'));
  b   text := btrim(regexp_replace(coalesce(p_body, ''), '[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]+', '', 'g'));
  v   text := btrim(regexp_replace(coalesce(p_ver, ''), '[[:cntrl:]]+', '', 'g'));
  im  text[] := coalesce(p_imgs, '{}');
  th  text := nullif(coalesce(p_thumb, ''), '');
  re  text := '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$';
  x   text;
  nid bigint;
begin
  if me is null or not exists (select 1 from public.admins a where a.id = me and a.role = 'dev') then return jsonb_build_object('err', 'denied'); end if;
  if p_kind not in ('general', 'update') then return jsonb_build_object('err', 'kind'); end if;
  if char_length(t) < 1 or char_length(t) > 80 then return jsonb_build_object('err', 'title'); end if;
  if char_length(b) > 4000 then return jsonb_build_object('err', 'body'); end if;
  if char_length(v) > 16 then return jsonb_build_object('err', 'ver'); end if;
  if coalesce(array_length(im, 1), 0) > 4 then return jsonb_build_object('err', 'imgs'); end if;
  foreach x in array im loop
    if x is null or char_length(x) > 400000 or x !~ re then return jsonb_build_object('err', 'imgs'); end if;
  end loop;
  if th is not null and (char_length(th) > 60000 or th !~ re) then return jsonb_build_object('err', 'thumb'); end if;
  if b = '' and coalesce(array_length(im, 1), 0) = 0 then return jsonb_build_object('err', 'empty'); end if;   -- 글이나 사진 하나는 있어야
  if p_kind <> 'update' then v := ''; end if;
  if p_id is null then
    insert into public.notices (kind, title, body, ver, pinned, popup, thumb, nimg, author, author_name)
      values (p_kind, t, b, v, coalesce(p_pinned, false), coalesce(p_popup, true), th, coalesce(array_length(im, 1), 0), me,
              coalesce((select pr.username from public.profiles pr where pr.id = me), ''))
      returning id into nid;
  else
    update public.notices set kind = p_kind, title = t, body = b, ver = v, pinned = coalesce(p_pinned, false), popup = coalesce(p_popup, true),
           thumb = th, nimg = coalesce(array_length(im, 1), 0), updated_at = now()
     where id = p_id and hidden_at is null returning id into nid;
    if nid is null then return jsonb_build_object('err', 'notfound'); end if;
  end if;
  insert into public.notice_imgs (notice_id, imgs) values (nid, im) on conflict (notice_id) do update set imgs = excluded.imgs;
  return jsonb_build_object('ok', true, 'id', nid);
end; $$;

-- 지우기 (개발자만 · 숨김 — 사진도 비움) — 돌려주는 값: 'ok' · 'denied' · 'notfound'
create or replace function public.notice_hide(p_id bigint) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or not exists (select 1 from public.admins a where a.id = me and a.role = 'dev') then return 'denied'; end if;
  update public.notices set hidden_at = now(), thumb = null where id = p_id and hidden_at is null;
  if not found then return 'notfound'; end if;
  update public.notice_imgs set imgs = '{}' where notice_id = p_id;
  return 'ok';
end; $$;

-- 권한: 읽기는 손님도 · 올리기·지우기는 로그인한 계정 (함수 안에서 개발자인지 다시 확인) · notice_row 는 안에서만
revoke all on function public.notice_row(public.notices) from public, anon, authenticated;
revoke all on function public.notice_save(bigint, text, text, text, text, boolean, boolean, text[], text) from public, anon;
revoke all on function public.notice_hide(bigint) from public, anon;
grant execute on function public.notice_peek() to anon, authenticated;
grant execute on function public.notice_list(text, bigint, int) to anon, authenticated;
grant execute on function public.notice_get(bigint) to anon, authenticated;
grant execute on function public.notice_save(bigint, text, text, text, text, boolean, boolean, text[], text) to authenticated;
grant execute on function public.notice_hide(bigint) to authenticated;
