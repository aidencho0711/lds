-- ============================================================
-- 알림(push.sql) 점검 — Supabase SQL Editor 에서 실행. 맨 끝에서 일부러 오류를 내서 이 블록이 한 모든 일을 되돌린다
--  (시험 공지 · 건의 글 · 구독 · 줄 선 알림 · 버전 기록 · 함수 부르기(pg_net 은 거래가 끝나야 나감) 모두 남지 않음)
--  결과는 오류 문구로 나온다: 'CHECK ok …' 이면 통과, 'CHECK FAIL …' 이면 어느 항목이 틀렸는지
-- ============================================================
do $$
declare
  ep1 text := 'https://fcm.googleapis.com/fcm/send/zz-check-' || gen_random_uuid();
  u uuid; pid bigint; uh int; dh int; nh int; r text; n int; i int;
  got jsonb := '{}'; bad text := '';
begin
  select author into u from public.board_posts where author is not null order by id desc limit 1;   -- 실제 계정 하나 (건의 답변 대상)
  insert into public.push_subs (ep, p256dh, auth, uid, seen_at, next_nudge) values (ep1, repeat('A', 87), repeat('B', 22), u, now() - interval '5 hours', now() + interval '1 day');

  -- 1 새 공지 → 1개
  insert into public.notices (kind, title, body) values ('general', '알림 점검 공지', '점검');
  select count(*) into n from public.push_jobs where ep = ep1 and kind = 'notice'; got := got || jsonb_build_object('notice', n); if n <> 1 then bad := bad || ' notice'; end if;
  -- 2 같은 버전의 업데이트 공지 두 번 → 1개만 더
  insert into public.notices (kind, title, body, ver) values ('update', '점검 업데이트', '점검', 'v99.1');
  insert into public.notices (kind, title, body, ver) values ('update', '점검 업데이트 2', '점검', 'v99.1');
  select count(*) into n from public.push_jobs where ep = ep1 and kind = 'notice'; got := got || jsonb_build_object('upd_notice', n); if n <> 2 then bad := bad || ' upd_notice'; end if;
  -- 3 새 버전 v99.2 → 1개 · 작은 수정 v99.21 → 그대로 · 이미 업데이트 공지로 알린 v99.1 보다 낮음 → 그대로
  r := public.push_ver((select secret from public.push_cfg where id = 1), 'v99.2', '점검 버전'); got := got || jsonb_build_object('ver', r);
  r := public.push_ver((select secret from public.push_cfg where id = 1), 'v99.21', '점검 작은 수정'); got := got || jsonb_build_object('ver_small', r);
  select count(*) into n from public.push_jobs where ep = ep1 and kind = 'ver'; got := got || jsonb_build_object('ver_jobs', n); if n <> 1 then bad := bad || ' ver'; end if;
  -- 4 건의 답변 (글쓴이의 구독으로만) · 같은 답변을 다시 저장하면 더 보내지 않음 · 되돌리기(open) 도 보내지 않음
  if u is not null then
    insert into public.board_posts (author, author_name, title, body) values (u, '점검', '알림 점검 건의', '') returning id into pid;
    update public.board_posts set status = 'accepted', note = '좋은 생각이에요', decided_uid = null where id = pid;
    update public.board_posts set note = '좋은 생각이에요' where id = pid;
    update public.board_posts set status = 'open', note = null where id = pid;
    select count(*) into n from public.push_jobs where ep = ep1 and kind = 'board'; got := got || jsonb_build_object('board', n); if n <> 1 then bad := bad || ' board'; end if;
    select title || ' / ' || body into r from public.push_jobs where ep = ep1 and kind = 'board' limit 1; got := got || jsonb_build_object('board_msg', r);
  else got := got || jsonb_build_object('board', 'skip (글쓴이 있는 건의 글 없음)'); end if;
  -- 5 접속 알림: 낮(기기 시간 15시) 구독 40개 → 대략 절반 · 밤(3시) 40개 → 0 · 방금 논(seen 30분 전) 낮 40개 → 0 · 모두 다음 주사위는 3~4시간 뒤
  uh := extract(hour from now() at time zone 'utc')::int;
  dh := uh - 15; if dh < -14 then dh := dh + 24; end if;
  nh := uh - 3;  if nh > 14 then nh := nh - 24; end if;
  for i in 1..40 loop
    insert into public.push_subs (ep, p256dh, auth, tzo, seen_at, next_nudge) values (ep1 || '-d' || i, repeat('A', 87), repeat('B', 22), dh * 60, now() - interval '5 hours', now() - interval '1 minute');
    insert into public.push_subs (ep, p256dh, auth, tzo, seen_at, next_nudge) values (ep1 || '-n' || i, repeat('A', 87), repeat('B', 22), nh * 60, now() - interval '5 hours', now() - interval '1 minute');
    insert into public.push_subs (ep, p256dh, auth, tzo, seen_at, next_nudge) values (ep1 || '-p' || i, repeat('A', 87), repeat('B', 22), dh * 60, now() - interval '30 minutes', now() - interval '1 minute');
  end loop;
  perform public.push_tick();
  select count(*) into n from public.push_jobs where ep like ep1 || '-d%' and kind = 'nudge'; got := got || jsonb_build_object('nudge_day', n); if n < 8 or n > 32 then bad := bad || ' nudge_day'; end if;
  select count(*) into n from public.push_jobs where ep like ep1 || '-n%' and kind = 'nudge'; got := got || jsonb_build_object('nudge_night', n); if n <> 0 then bad := bad || ' nudge_night'; end if;
  select count(*) into n from public.push_jobs where ep like ep1 || '-p%' and kind = 'nudge'; got := got || jsonb_build_object('nudge_played', n); if n <> 0 then bad := bad || ' nudge_played'; end if;
  select count(*) into n from public.push_subs where ep like ep1 || '-%' and next_nudge between now() + interval '179 minutes' and now() + interval '241 minutes'; got := got || jsonb_build_object('next_3to4h', n); if n <> 120 then bad := bad || ' next'; end if;
  select title into r from public.push_jobs where ep like ep1 || '-d%' and kind = 'nudge' limit 1; got := got || jsonb_build_object('nudge_msg', r);
  -- 6 바깥에서 부를 수 없는 것
  got := got || jsonb_build_object('anon_tick', has_function_privilege('anon', 'public.push_tick()', 'execute'), 'anon_table', has_table_privilege('anon', 'public.push_subs', 'select'));
  if has_function_privilege('anon', 'public.push_tick()', 'execute') or has_table_privilege('anon', 'public.push_subs', 'select') then bad := bad || ' grants'; end if;
  raise exception 'CHECK % %', case when bad = '' then 'ok' else 'FAIL:' || bad end, got;
end $$;
