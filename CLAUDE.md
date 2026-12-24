# CLAUDE.md — Last Drop Royale 작업 지침

이 파일은 Claude Code 가 이 저장소에서 작업할 때 자동으로 읽는 프로젝트 메모리입니다.
새로 알게 된 규칙이나 자주 쓰는 명령이 생기면 여기에 추가하세요.

## 프로젝트

브라우저에서 돌아가는 배틀로얄 게임. Three.js r128, 서버 없이 단일 HTML 로 실행됩니다.
외부 에셋(이미지·모델·사운드 파일) 없이 **모든 모델·텍스처·효과음을 코드로 생성**하는 것이 이 프로젝트의 핵심 제약입니다.

> **2026-12-18 사용자 지시로 완화** — 사실감을 위해 **내려받은 에셋 파일도 써도 됨**(「굳이 코드로 만들지 않고, 파일 다운로드 받아도 돼」). 단 렉·용량을 걱정하므로:
> 재배포가 허용된 라이선스만(CC0 우선 — MakeHuman 핵심 에셋은 CC0 · AGPL/비상업 데이터는 쓰지 않음), 원본은 그대로 싣지 않고
> 오프라인에서 작은 이진 파일로 구워 `public/` 에(출처·라이선스를 옆에 적음), 로비가 뜬 뒤 늦게 받고 캐시, 받기 전에는 코드 생성 대체물,
> 그리고 봇 75~99명 경기에서 프레임 시간을 재서 확인. 그 밖의 모델·효과는 지금처럼 코드로 만든다.

- 저장소: `github.com/aidencho0711/lds`
- 배포: main 에 push 하면 Vercel 이 자동 배포 (`vercel.json`: `node build.js` → `dist/`)
- 온라인 기능(친구·파티·랭크)은 Supabase. 스키마는 `supabase/schema.sql`, `supabase/social.sql`
- 주 테스트 기기: Galaxy S26 Ultra (모바일 성능·터치 UI 를 항상 염두에 둘 것)

## 명령

```bash
node build.js        # src/*.js 를 합쳐 dist/index.html(+ dist/c/ 묶음), dist/last-drop.html 생성 (쓰기 전에 문법 검사 — 오류면 dist 를 쓰지 않고 실패)
npm install          # three (테스트용), 실행 자체는 cdnjs 에서 three 로드
```

`dist/index.html` 을 브라우저로 열면 바로 실행됩니다.

**v30.3 게임 파일 나누기** — `dist/index.html`(배포)은 HTML(~140KB)만 담고, CSS 와 게임 코드는 `dist/c/이름.해시.js|css` 묶음 10개
(core · world · body · models · guns · play · match · lobby · lobby3d · notes — `build.js` `partOf`)로 따로 받습니다.
묶음은 파일별 코드를 글자열로 `window.__LDC` 에 넣기만 하고, `src/index.html` 맨 아래 받기 코드가 모두 모이면 원래 파일 순서대로 이어 붙여
예전 한 덩어리와 똑같은 코드로 실행합니다(변수 범위 · 순서 그대로). 배포 때 바뀐 묶음만 새로 받고(이름 해시 · `vercel.json` immutable · `sw.js` 캐시 먼저),
`dist/c/` 의 옛 묶음은 빌드가 지웁니다. 코드와 CSS 를 모두 품은 한 파일이 필요하면 `dist/last-drop.html`.
새 `src/` 파일은 `partOf` 규칙대로 묶음이 정해집니다(10_ 은 기본 lobby) — 실행 순서는 묶음과 상관없이 늘 파일 이름 순서.

빌드 중 다른 프로세스가 dist 를 읽는 경우가 있으므로, 원자적으로 쓰려면:

```bash
node -e "const fs=require('fs');const w=fs.writeFileSync;fs.writeFileSync=(p,d)=>{w(p+'.tmp',d);fs.renameSync(p+'.tmp',p)};require('./build.js')"
```

빌드 결과의 문법 검사(가장 큰 `<script>` 를 떼어내 `node --check` · 한 파일판 last-drop.html 에서):

```bash
node -e "const fs=require('fs');const h=fs.readFileSync('dist/last-drop.html','utf8');let b='';const re=/<script\b[^>]*>([\s\S]*?)<\/script>/g;let m;while((m=re.exec(h)))if(m[1].length>b.length)b=m[1];fs.writeFileSync('/tmp/chk.js',b)" && node --check /tmp/chk.js
```

## 구조

`src/NN_이름.js` 파일들이 **파일명 정렬 순서대로** 하나의 IIFE 로 연결됩니다.
따라서 파일 사이에 `import`/`export` 가 없고, 앞 파일의 `const`/`function` 을 뒤 파일이 그대로 씁니다.
번호는 로드 순서를 뜻하므로 새 모듈을 추가할 때 번호를 신중히 고르세요 (예: `02_world_lm.js` 는 `02_world.js` 다음).

모듈별 상세 설명은 `README.md` 의 표를 보세요. 자주 건드리는 곳:

| 파일 | 역할 |
|---|---|
| `00_core.js` | 설정 기본값, 품질 단계, `MAPS`(맵 정의), `GAME_TYPES`, 시드 난수·노이즈 |
| `02_world.js` | 절차적 월드 생성 전부 (높이맵·도로·POI·건물·식생·미니맵) |
| `05_models*.js` | 총·차량·장비 모델과 스킨 |
| `07_bot.js` | 봇 AI 상태머신 |
| `09_player.js` / `10_touch.js` | 조작 (PC / 모바일) |
| `10_hud.js` | HUD·로비·지도·설정 UI |
| `11_game.js` | 렌더러, 경기 흐름, 디버그 훅 `window.__LD` |

## 테스트

Playwright + SwiftShader(소프트웨어 GL)로 헤드리스 실행합니다. `test/*.py` 77 개.

```bash
pip install playwright && playwright install chromium
python3 test/big.py /tmp/out          # 예: 8km 맵 생성 확인
```

**⚠ 알려진 문제:** 기존 테스트들이 three.js 경로를 `/home/claude/br/node_modules/three/build/three.min.js` 로,
일부는 대상 HTML 을 `/home/claude/br/dist/index.html` 로 **하드코딩**하고 있습니다 (예전 작업 환경의 경로).
로컬에서 돌리려면 그 경로를 이 저장소 기준으로 바꿔야 합니다. 한 번에 고치려면:

```bash
grep -rl "/home/claude/br" test/ | xargs sed -i "s#/home/claude/br/node_modules#$(pwd)/node_modules#g; s#/home/claude/br/dist#$(pwd)/dist#g; s#/home/claude/br/test#$(pwd)/test#g"
```

테스트에서 쓰는 디버그 훅은 `11_game.js` 끝의 `window.__LD` 입니다
(`__LD.sim(n, dt)` 로 n 프레임 진행, `__LD.G`, `__LD.W`, `__LD.CHARS`, `__LD.states()` 등).
오래 걸리는 생성/시뮬레이션은 백그라운드로 돌리고 출력 파일을 확인하세요.

## 규칙

**저작권** — PUBG MOBILE 의 로고·공식 UI 이미지·게임 에셋을 그대로 복사하지 않습니다.
장르적 특징(강하, 자기장, 파밍 등)과 일반적인 건물 유형만 참고하고, 지명·배치·고유 디자인은 자체적으로 만듭니다.

**코드 스타일** — 주석과 UI 문자열은 한국어. 기존 파일의 들여쓰기(2칸)와 조밀한 한 줄 스타일을 따릅니다.
새 기능은 가능한 한 기존 생성기·헬퍼를 재사용하고, 외부 에셋이나 라이브러리를 새로 끌어오지 않습니다.

**Git** — 작업은 로컬 작업 브랜치(worktree)에서 합니다. **배포는 묻지 않고 바로** (2026-12-18 사용자 지시 「앞으로 모든 작업을 완료하면 바로 배포해줘 (데모는 데모에)」):
작업을 끝내고 검증했으면 같은 차례에 — 운영 수정은 main push(= 프로덕션 배포) → 운영 확인 → 버전 태그,
초대규모 개편 작업은 아래 「데모 채널」로 `node demo.js publish` (승격 전까지 운영 main 빌드에는 넣지 않음).

**출시 차례 · 번호 겹침 · 우선순위** (2026-12-25 사용자 지시, 모든 세션 — 「빌드 및 테스트가 완료되면 순서에 맞게 푸시, 커밋, 배포하며,
빌드하던 사이에 main 이 옮겨졌다면 그 다음 버전으로 내되, 겹치지 않도록 해줘, 그리고 동시에 작업이 끝나면 우선순위대로 먼저 배포해줘」):
1. 빌드 · 테스트가 통과하면 묻지 않고 같은 차례에: 커밋 → `git fetch` 로 main 확인 → main push(= 배포) → 운영 사이트가 새 빌드를 내보내는지 확인 → 버전 태그.
2. 빌드하던 사이에 main 이 옮겨졌으면 (fetch 에서 보이거나, main push 가 non-fast-forward 로 거절되면): 새 main 위로 rebase → 다시 빌드 · 테스트 →
   새 main 번호의 **다음** 번호로 낸다. main 의 `.bs-ver` · 업데이트 로그 맨 위 `v` · 이미 있는 태그(`git ls-remote --tags origin`)와 겹치는 번호는 쓰지 않는다.
3. 여러 작업이 동시에 끝나면 우선순위가 높은 것부터 내고, 나머지는 그 위로 rebase 해 다음 번호로. 사용자가 따로 정하지 않았을 때의 차례:
   경기를 못 하게 하는 버그(시작 안 됨 · 튕김 · 검은 화면 · 멈춤) 고침 → 그 밖의 버그 고침 → 작은 수정 → 기능 · 큰 업데이트. 같은 등급이면 사용자가 먼저 부탁한 것부터.

GitHub 에는 **브랜치를 `main` 하나만** 둡니다 (2026-12-14 사용자 지시 — 그때까지의 버전 브랜치 103개를 같은 이름의 태그로 바꾸고 지움,
버전이 아닌 옛 기능 브랜치는 `archive/<이름>` 태그). 출시 표시는 브랜치가 아니라 **태그**.

**버전 번호** (v24 부터 · 2026-11-25 사용자 지시) — 출시할 때마다 크기에 따라 올린다:
작은 수정 +0.01 · 중간 업데이트 +0.1 또는 +0.5 · 대규모 업데이트 +1. 큰 단위를 올리면 작은 자리는 0 으로
(v24 → v24.01 → v24.02 → 중간 v24.1 → v24.11 → 대규모 v25). 지금 번호는 main 의 `src/index.html` `.bs-ver` 와
업데이트 로그 맨 위 `v` 에서 읽고, 새 번호를 업데이트 로그 `v` · `.bs-ver` · 커밋 제목 앞머리(`v24.42 — …`) ·
버전 태그 이름에 똑같이 쓴다. main 을 먼저 올리고 운영 사이트가 새 빌드를 내보낸 뒤 그 이름의 태그를 올린다
(`git push origin <커밋>:refs/tags/v24.42` — 버전 브랜치는 만들지 않는다).
다른 세션이 같은 번호를 먼저 쓸 수 있으니 rebase 뒤 다시 확인.

> **중요:** 끝나지 않은 작업은 **하루 작업이 끝날 때마다 `git push -u origin <브랜치>`** 로 백업해 두세요.
> 2026-11-08 에 작업 환경이 초기화되면서 푸시하지 않은 v20 작업 전체가 사라진 적이 있습니다.
> 그 작업이 main 에 들어가면 올렸던 브랜치는 지웁니다 (`git push origin :<브랜치>`) — GitHub 에 main 하나만 남게.

**커밋 메시지 꼬리말** (Claude 가 작성한 커밋에 붙임):

```
Co-Authored-By: Claude <noreply@anthropic.com>
```

## 데모 채널 (개발자 · 부개발자 전용 · 2026-12-18 사용자 지시)

아주 큰 작업(초대규모 개편)은 **전부 끝날 때까지 데모에만** 올리고, 완성되면 한 번에 메인(운영)으로 옮긴다.
그동안 운영 사이트(`/`)는 지금처럼 main 의 작은 수정(핫픽스)만 받는다.

- **주소** https://lds-training.vercel.app/demo/ — 운영과 같은 사이트의 하위 경로. main 에 커밋된 `dist/demo/` 를 Vercel 이 그대로 내준다
  (`build.js` 는 `dist/demo/` 를 지우지 않음). **`dist/demo/` 는 손으로 고치지 않는다** — `node demo.js publish` 만.
- **소스** 로컬 브랜치 `demo` (워크트리 `.claude/worktrees/demo`). GitHub 에는 브랜치를 두지 않고(main 하나만 규칙), 올릴 때마다 태그 `demo-wip` 를 그 커밋으로 옮겨 백업.
- **빌드** `node build.js --demo` → `dist-demo/` (묶음 주소 `/demo/c/…` · 운영 `dist/` 는 건드리지 않음 · gitignore).
  `src/00_channel.js` 의 `LD_DEMO` 에 빌드 정보가 들어가고(운영 빌드는 `null` → 데모 코드는 모두 꺼짐), 부팅 화면이 `src/demo/boot.html`(데모 부팅 화면 「시험장 출입」 + 출입 확인)로,
  `<head>` 는 검색 제외만(앱 설치 manifest 없음 → 서비스 워커를 등록 · 해제하지 않음).
- **올리기** (묻지 않고 — 끝내고 검증한 조각마다 바로 · 2026-12-18 사용자 지시) `node demo.js publish -m "무엇을" -m "Co-Authored-By: …"` — origin/main 위에 `dist/demo/` 만 바꾼 커밋을 임시 인덱스로 만들어 main 에 push
  (작업 폴더 · 로컬 main 은 그대로 · dist/demo 밖이 바뀌면 멈춤 · 커밋 제목 `demo — …` · 버전 번호 · 버전 태그 없음). `--dry` 는 커밋만 만들어 보여 줌.
  main push 라 Vercel 운영 배포가 한 번 돌지만 루트 운영 게임은 바이트까지 같아 운영 플레이어에게 새 버전 알림도 뜨지 않는다 (Vercel ETag = 내용 MD5).
  올린 뒤 /demo/ 부팅 화면의 BUILD 커밋 · 화면 아래 DEMO 표시로 확인.
- **출입** 데모 부팅 화면에서 로그인 → 서버 `is_admin`(supabase/admin.sql — 개발자 · 부개발자)이 참일 때만 게임 코드를 돌린다 (`window.LDGate`).
  게임 안에서 다른 계정 로그인 · 로그아웃 · 권한 회수도 다시 출입 확인으로. **한계**: 클라이언트 검사라 주소를 아는 사람은 코드 파일을 받을 수 있다 (막는 것은 플레이 · 온라인).
- **운영 데이터 보호** (`DemoBox` — 00_channel.js): 운영과 같은 Supabase 를 쓰되 계정 기록은 **읽기만** — 표 쓰기 막음 · 서버 함수는 `READ` 목록(읽기 · 매칭)만 ·
  실시간 채널 `ld-demo-…` · 매칭 `NET_VER + 1000` · 저장소 `lastdrop-demo.` · 가입 · 비밀번호 · 아이디 변경 막음 · 로그아웃은 local · 서버 동기화(pushNow · pull) 끔.
  데모에서 얻은 기록은 그 기기의 데모 저장소에만 남는다. 새 서버 함수를 데모에서 써야 하면 **읽기만 하는 것만** `READ` 에 넣는다 (쓰는 함수를 넣으면 운영 계정이 바뀜).
  개편이 DB 구조(표 · 칸 · 함수)를 바꿔야 하면 운영 DB 를 건드리게 되므로 먼저 사용자와 상의 (별도 Supabase 프로젝트 등).
- **표시** 화면 아래 가운데 `DEMO v38.04+abc1234` (바탕 버전 + 소스 커밋 · `*` = 커밋하지 않은 고침), 탭 제목 `DEMO ·`, 부팅 화면 BUILD 판.
  업데이트 로그는 맨 위에 `v: '데모'` 항목으로 쌓는다 (`.bs-ver` 는 바탕 버전 그대로).
- **main 의 수정 받기** 데모 작업 중 main 에 핫픽스가 올라가면 `demo` 브랜치에 `git fetch && git merge origin/main` 해 둔다 (승격 때 한꺼번에 하면 충돌이 커짐).
- **시험** 로컬 서버에서 `/` = 운영 dist · `/demo/` = dist-demo 로 내주고, 가짜 Supabase(is_admin · admin_role 있는 것)를 페이지 맨 앞에 넣어 출입 확인을 시험한다 (진짜 비밀번호를 넣지 말 것).
- **메인으로 옮기기 (승격)** — 개편이 전부 끝나고 사용자가 원할 때:
  1. `demo` 에서 `git fetch && git merge origin/main` → 충돌 해결 → 운영 빌드(`node build.js`)로도 데모 빌드로도 시험 (운영 빌드: 출입 확인 · DEMO 표시가 없고 `NET_VER` 가 원래 값인지)
  2. 대규모 업데이트라 버전 +1 (예: v38.xx → **v39**): `.bs-ver` · 업데이트 로그 — `v: '데모'` 항목들을 v39 한 항목으로 합쳐 플레이어용으로 다시 씀
  3. `git rm -r dist/demo` (데모 내림) · `node build.js` · 커밋 `v39 — …` — 여러 커밋을 하나로 합칠 때는 merge-base 위에서 (갓 받은 main 으로 reset --soft 하지 말 것)
  4. 평소 출시처럼: main push → 운영이 새 빌드를 내주는지 확인 → 태그 `v39` → `demo-wip` 태그는 `archive/demo-v39` 로 바꿔 두고 지움
     (`git push origin demo-wip:refs/tags/archive/demo-v39 :refs/tags/demo-wip`)
  5. 데모 장치(00_channel.js · demo.js · build.js --demo · src/demo/)는 그대로 둔다 — 운영 빌드에선 꺼져 있고 다음 큰 작업 때 다시 쓴다

## 지금 할 일

`docs/v20-roadmap.md` 에 v20 에서 만들려던 기능 8 가지가 정리되어 있습니다. 거기서 이어가면 됩니다.
