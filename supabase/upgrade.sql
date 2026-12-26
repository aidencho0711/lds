-- ============================================================
-- upgrade.sql — v28 UPGRADE 총기 스킨 단계 검증 (10_upg.js · 10_evo_gun.js)
--  · 단계는 EPSILON EVOLUTION 공통 저장 player_data.stats.evo.lv = { "<스킨 id>": 단계 } 에 있다
--    (총기 5종 up_m416_ion · up_aug_prism · up_vk9_night · v42.7 up_win94_tide · up_awm_rose. 고른 외형은 stats.upg[id].sel — 검증할 것 없음)
--  · 게임은 stats 를 통째로 저장하므로, 총기 3종의 단계를 바꾸는 쓰기는 upg_level_up() 함수 안에서만 통과시키고
--    그 밖의 저장에서는 서버에 있던 단계를 그대로 둔다 → 다른 기기·옛 버전 게임이 낮은 값이나 evo 없는 stats 를 저장해도 내려가거나 지워지지 않음
--  · 관리자 초기화(admin_reset — stats.reset 표식이 바뀜)일 때만 낮아질 수 있음 (새 값과 예전 값 중 작은 쪽, 없으면 지움)
--  · v28.9 가격이 생김(10_evo_gun.js UPG_COST) → upg_level_up 은 스킨을 가진 모든 계정 (예전: 개발자만)
--    재화·재료(stats.evo.w)는 게임이 기기에서 내고 저장한다 — 여기서 빼면 여러 기기 합치기(바뀐 양만 더함)에서 두 번 빠질 수 있어 서버는 차감하지 않음
--    (게임 재화는 상자·재료 모두 기기에서 뽑힘 · 진짜 돈 결제 없음) · 게임은 부르기 전에 기록을 한 번 저장해 서버가 보유를 알게 함
--  · 차량(AURELION GT 등) 단계와 재화·재료(stats.evo.w)는 건드리지 않음
--  · 안전: 트리거 안에서 예상 못 한 오류가 나면 저장 자체는 그대로 통과 (기록을 잃지 않게)
--  다시 실행해도 됨 (create or replace · drop trigger if exists)
-- ============================================================

create or replace function public.upg_guns() returns text[]
language sql immutable set search_path = '' as $$ select array['up_m416_ion', 'up_aug_prism', 'up_vk9_night', 'up_win94_tide', 'up_awm_rose']; $$;

create or replace function public.upg_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  k text; nl jsonb; ol jsonb; nlv int; olv int; lv int; rst boolean;
begin
  if current_setting('ldr.upg_ok', true) = '1' then return new; end if;
  if new.stats is null then return new; end if;
  nl := case when jsonb_typeof(new.stats -> 'evo' -> 'lv') = 'object' then new.stats -> 'evo' -> 'lv' else '{}'::jsonb end;
  ol := case when tg_op = 'UPDATE' and old.stats is not null and jsonb_typeof(old.stats -> 'evo' -> 'lv') = 'object' then old.stats -> 'evo' -> 'lv' else '{}'::jsonb end;
  rst := tg_op = 'UPDATE' and (new.stats ->> 'reset') is distinct from (old.stats ->> 'reset');
  foreach k in array public.upg_guns() loop
    -- numeric 인 채로 0~7 로 자른 뒤 int (큰 수 1e10 이 int 변환 오류 → 예외 처리로 빠져나가는 것을 막음)
    nlv := case when jsonb_typeof(nl -> k) = 'number' then least(greatest(floor((nl ->> k)::numeric), 0), 7)::int end;
    olv := case when jsonb_typeof(ol -> k) = 'number' then least(greatest(floor((ol ->> k)::numeric), 0), 7)::int end;
    -- 초기화: 둘 중 작은 쪽(least 는 null 을 건너뛰므로 null 을 따로) · 그 밖: 서버 값 · 서버에 없으면 새 값은 1 까지만(새로 얻음 0 · 기본 1) · 새 값도 없으면 없음
    lv := case when rst then (case when nlv is null or olv is null then null else least(nlv, olv) end)
               when olv is not null then olv when nlv is null then null else least(nlv, 1) end;
    if lv is null then nl := nl - k; else nl := jsonb_set(nl, array[k], to_jsonb(greatest(0, least(7, lv)))); end if;
  end loop;
  if nl = '{}'::jsonb and jsonb_typeof(new.stats -> 'evo') is distinct from 'object' then return new; end if;
  if jsonb_typeof(new.stats -> 'evo') is distinct from 'object' then new.stats := jsonb_set(new.stats, '{evo}', '{}'::jsonb); end if;
  new.stats := jsonb_set(new.stats, '{evo,lv}', nl);
  return new;
exception when others then
  -- 실패해도 저장은 통과시키되, 단계 지도는 서버에 있던 것으로 (닫힌 쪽으로 실패)
  begin
    if tg_op = 'UPDATE' and old.stats is not null and new.stats is not null and jsonb_typeof(new.stats -> 'evo') = 'object' then
      new.stats := jsonb_set(new.stats, '{evo,lv}', coalesce(old.stats -> 'evo' -> 'lv', '{}'::jsonb));
    end if;
  exception when others then null;
  end;
  return new;
end; $$;

drop trigger if exists player_data_upg_guard on public.player_data;
create trigger player_data_upg_guard before insert or update of stats on public.player_data
  for each row execute function public.upg_guard();

-- 한 단계 올리기: 'ok' 또는 거절 사유 (게임 10_upg.js upgrade)
--  보유(stats.gskins 에 기본 id)와 현재 단계 + 1 만 허용 (v28.9 부터 모든 계정)
create or replace function public.upg_level_up(p_skin text, p_to int) returns text
language plpgsql security definer set search_path = '' as $$
declare
  st jsonb; cur int;
begin
  if auth.uid() is null then return '로그인이 필요함'; end if;
  if p_skin is null or p_to is null then return '잘못된 요청'; end if;
  if not (p_skin = any (public.upg_guns())) then return '업그레이드 총기 스킨이 아님'; end if;
  select stats into st from public.player_data where user_id = auth.uid() for update;
  if st is null then st := '{}'::jsonb; end if;
  if not coalesce((st -> 'gskins') ? p_skin, false) then return '보유하지 않은 스킨'; end if;
  -- 기록이 없으면 게임(Evo.lv)과 같이: 가진 스킨은 1
  cur := coalesce(case when jsonb_typeof(st -> 'evo' -> 'lv' -> p_skin) = 'number' then least(greatest(floor((st -> 'evo' -> 'lv' ->> p_skin)::numeric), 0), 7)::int end, 1);
  -- v30.31 단계가 어긋났는지 먼저 (서버 7 · 기기 0 이면 예전엔 '최대 단계'만 돌려줘 기기가 맞추지 못했음)
  if p_to <> cur + 1 then return 'sync:' || cur; end if;   -- 기기와 서버 단계가 다름 → 게임이 서버 값으로 맞춤
  if cur >= 7 then return '최대 단계'; end if;
  if jsonb_typeof(st -> 'evo') is distinct from 'object' then st := jsonb_set(st, '{evo}', '{}'::jsonb); end if;
  if jsonb_typeof(st -> 'evo' -> 'lv') is distinct from 'object' then st := jsonb_set(st, '{evo,lv}', '{}'::jsonb); end if;
  st := jsonb_set(st, array['evo', 'lv', p_skin], to_jsonb(p_to));
  perform set_config('ldr.upg_ok', '1', true);
  update public.player_data set stats = st where user_id = auth.uid();
  perform set_config('ldr.upg_ok', '', true);
  return 'ok';
end; $$;

revoke all on function public.upg_level_up(text, int) from public, anon;
grant execute on function public.upg_level_up(text, int) to authenticated;

-- v30.31 개발자 도구 '레벨 0'(10_dev.js → Upg.devReset): 관리자(개발자·부개발자 — public.admins)만, 자기 계정의 총기 단계를 0~7 로 바로 지정
--  예전엔 게임 기기 기록만 바뀌고 서버(upg_guard)는 단계를 지켜, 다음 업그레이드를 서버가 '최대 단계'로 거절했다
--  admins 표는 admin.sql 이 만듦 (함수 안에서만 읽으므로 이 파일을 먼저 실행해도 됨)
create or replace function public.upg_dev_set(p_skin text, p_lv int) returns text
language plpgsql security definer set search_path = '' as $$
declare
  st jsonb;
begin
  if auth.uid() is null then return '로그인이 필요함'; end if;
  if not exists (select 1 from public.admins where id = auth.uid()) then return '개발자 계정만 쓸 수 있음'; end if;
  if p_skin is null or p_lv is null or p_lv < 0 or p_lv > 7 then return '잘못된 요청'; end if;
  if not (p_skin = any (public.upg_guns())) then return '업그레이드 총기 스킨이 아님'; end if;
  select stats into st from public.player_data where user_id = auth.uid() for update;
  if not found then return '서버 기록이 없음'; end if;
  if st is null then st := '{}'::jsonb; end if;
  if jsonb_typeof(st -> 'evo') is distinct from 'object' then st := jsonb_set(st, '{evo}', '{}'::jsonb); end if;
  if jsonb_typeof(st -> 'evo' -> 'lv') is distinct from 'object' then st := jsonb_set(st, '{evo,lv}', '{}'::jsonb); end if;
  st := jsonb_set(st, array['evo', 'lv', p_skin], to_jsonb(p_lv));
  perform set_config('ldr.upg_ok', '1', true);
  update public.player_data set stats = st where user_id = auth.uid();
  perform set_config('ldr.upg_ok', '', true);
  return 'ok';
end; $$;

revoke all on function public.upg_dev_set(text, int) from public, anon;
grant execute on function public.upg_dev_set(text, int) to authenticated;
