// ============================================================
// 10_lobbies_volcano.js — 로비 화면 「용암 요새」 (로비 상자 · 울트라레어 — 상자의 최고 보상)
//  · 활화산 옆 현무암 요새 전초기지: 멀리 화산(용암 줄기가 흘러내리는 셰이더 · 분화구 빛 · 연기 기둥)이 몇 초마다 분화 —
//    빛이 터지고 용암탄이 포물선을 그리며 날고, 하늘·안개·햇빛이 붉게 물들었다 가라앉음
//  · 흐르는 용암 강과 용암 호수(굳은 껍질 사이로 밝은 틈이 흐름 — 셰이더) · 강둑의 열기 빛 · 땅의 빛나는 균열(숨 쉬듯 맥동)
//  · 현무암 성벽·탑·성문(달아오른 쇠창살) · 금속 통로·난간 · 화로 8개(불꽃이 일렁임) · 지어낸 문장의 깃발 · 흑요석 가시 · 육각 현무암 기둥
//  · 떠오르는 불티·내려앉는 재(점 — GPU 로 움직임) · 뒤에서 비추는 붉은 윤곽 빛
//  · 정적인 조각은 재질별로 하나의 형상으로 합침 (메시 ~45개 · 점 ~1,030개 · 점광원 2개)
// ============================================================
(() => {
  // ---------- 공통 도구 ----------
  const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
  const mtx = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
  // 정적 조각 합치기: [[형상, 행렬, 색], …] → 위치·법선·색을 가진 형상 하나
  function merge(parts) {
    let n = 0; const L = parts.map(([g, m, c]) => { const q = g.index ? g.toNonIndexed() : g.clone(); if (m) q.applyMatrix4(m); n += q.attributes.position.count; return [q, c]; });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), col = new THREE.Color(); let o = 0;
    for (const [q, c] of L) { const p = q.attributes.position; if (!q.attributes.normal) q.computeVertexNormals(); P.set(p.array, o * 3); N.set(q.attributes.normal.array, o * 3); col.set(c === undefined ? 0xffffff : c); for (let i = 0; i < p.count; i++) { C[(o + i) * 3] = col.r; C[(o + i) * 3 + 1] = col.g; C[(o + i) * 3 + 2] = col.b; } o += p.count; q.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeBoundingSphere(); return g;
  }
  const jit = (hex, R, k = 0.1) => new THREE.Color(hex).multiplyScalar(1 + (R() - 0.5) * 2 * k);
  const fogU = (o) => Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), o);
  const NOISE = 'float sr(float a,float b,float x){return 1.0-smoothstep(b,a,x);}'
    + 'vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}'
    + 'float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);float a=h2(i).x,b=h2(i+vec2(1,0)).x,c=h2(i+vec2(0,1)).x,d=h2(i+vec2(1,1)).x;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}'
    + 'float fbm(vec2 p){float s=0.0,a=0.5;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=0.5;}return s;}';
  const FOG_V = '\n#include <fog_pars_vertex>\n', FOG_F = '\n#include <fog_pars_fragment>\n';

  // ---------- 용암 셰이더 (강: uv 를 따라 흐름 · 호수/웅덩이: 천천히 소용돌이) — 굳은 껍질 판 사이로 밝은 틈 ----------
  const LAVA_V = 'varying vec2 vUv; varying vec3 vW;' + FOG_V + 'void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}';
  const LAVA_F = 'uniform float uT,uMode,uHeat; varying vec2 vUv; varying vec3 vW;' + FOG_F + NOISE
    + 'void main(){ vec2 p; float edge;'
    + ' if(uMode<0.5){ p=vec2(vUv.x-uT*0.22,vUv.y*1.4); edge=abs(vUv.y-0.5)*2.0; }'
    + ' else { edge=length(vUv-0.5)*2.0; p=vW.xz*0.33+vec2(sin(uT*0.07),cos(uT*0.05))*0.8; }'
    + ' float n=fbm(p*vec2(1.0,1.2)+n2(p*0.55+vec2(uT*0.05,0.0))*1.4);'
    + ' float m=sr(0.66,0.5,n); m=max(m*(1.0-smoothstep(0.6,0.95,edge)),0.0);'
    + ' vec3 molten=mix(vec3(1.0,0.26,0.03),vec3(1.0,0.84,0.42),sr(0.48,0.3,n));'
    + ' vec3 crust=vec3(0.12,0.035,0.016)+vec3(0.7,0.12,0.0)*sr(0.78,0.62,n)*0.75;'
    + ' float pulse=0.82+0.18*sin(uT*2.3+vW.x*0.7+vW.z*0.5);'
    + ' vec3 c=mix(crust,molten*(1.55+uHeat*0.5)*pulse,m);'
    + ' float a=uMode<0.5?1.0:sr(1.0,0.9,edge);'
    + ' gl_FragColor=vec4(c,a);\n#include <fog_fragment>\n}';
  // 강둑·호숫가 열기 빛 (부드러운 띠 · 더하기)
  const HEAT_F = 'uniform float uT; varying vec2 vUv; varying vec3 vW;' + FOG_F
    + 'void main(){ float e=abs(vUv.y-0.5)*2.0; float a=pow(1.0-e,2.0)*(0.7+0.15*sin(uT*1.7+vW.x*0.4));\n#ifdef USE_FOG\n a*=1.0-smoothstep(fogNear,fogFar,fogDepth);\n#endif\n gl_FragColor=vec4(vec3(1.0,0.32,0.06)*a,1.0); }';
  // 땅의 빛나는 균열 (캔버스로 그린 균열 그림 × 맥동 · 캐릭터 둘레·카메라 앞은 흐리게)
  const CRACK_F = 'uniform sampler2D uMap; uniform float uT,uE; varying vec2 vUv; varying vec3 vW;' + FOG_F
    + 'void main(){ float k=texture2D(uMap,vUv*2.0).r;'
    + ' float pl=0.55+0.45*sin(uT*1.1+vW.x*0.33+vW.z*0.27)*sin(uT*0.63-vW.z*0.21+vW.x*0.1);'
    + ' float m=smoothstep(3.0,6.0,length(vW.xz))*(1.0-smoothstep(24.0,34.0,length(vW.xz-vec2(0.0,-12.0))))*(1.0-smoothstep(-1.0,3.0,vW.z));'
    + ' vec3 c=mix(vec3(0.85,0.1,0.02),vec3(1.0,0.62,0.18),k*k)*k*k*(0.35+0.65*pl+uE*0.5)*m*0.9;\n#ifdef USE_FOG\n c*=1.0-smoothstep(fogNear,fogFar,fogDepth);\n#endif\n gl_FragColor=vec4(c,1.0); }';
  // 화산: 거친 바위 · 흘러내리는 용암 줄기(분화 때 더 멀리·밝게) · 분화구 테두리 빛 · 아래쪽 연무
  const VOLC_V = 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }';
  const VOLC_F = 'uniform float uT,uE; uniform vec3 uHaze; varying vec3 vP;' + NOISE
    + 'void main(){ float a=atan(vP.z,vP.x), y=vP.y, h=clamp(y/19.2,0.0,1.0);'
    + ' float rock=n2(vec2(a*8.0,y*0.4))*0.6+n2(vec2(a*30.0,y*1.5))*0.4;'
    + ' vec3 c=mix(vec3(0.05,0.032,0.028),vec3(0.14,0.08,0.06),rock)*(0.55+0.7*h);'
    + ' float ch=abs(sin(a*7.0+n2(vec2(a*3.0,y*0.25))*3.0)); float line=1.0-smoothstep(0.0,0.05+0.05*h,ch);'
    + ' float reach=smoothstep(0.2+0.45*n2(vec2(floor(a*7.0/3.1416),3.0))-uE*0.3,0.95,h);'
    + ' float flow=0.55+0.45*n2(vec2(a*24.0,y*0.9+uT*1.6));'
    + ' c+=mix(vec3(1.0,0.22,0.02),vec3(1.0,0.72,0.25),flow)*line*reach*flow*(1.1+1.6*uE);'
    + ' c+=vec3(1.0,0.32,0.05)*smoothstep(0.86,1.0,h)*(0.45+0.9*uE);'
    + ' c=mix(c,uHaze,0.25+0.4*(1.0-h)); gl_FragColor=vec4(c,1.0); }';
  // 불티(위로) · 재(아래로): 위치를 셰이더에서 계산
  const EMBER_V = 'uniform float uT,uScale,uDir,uH; attribute float aP,aS; varying float vA,vK;' + FOG_V
    + 'void main(){ vec3 p=position; float k=fract(aP+uT*aS*0.06); vK=k; p.y+=uDir>0.0?k*uH:(1.0-k)*uH;'
    + ' p.x+=sin(uT*0.9+aP*31.0)*0.8*k+k*2.5; p.z+=cos(uT*0.7+aP*17.0)*0.6*k;'
    + ' vec4 mvPosition=modelViewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*mvPosition;'
    + ' gl_PointSize=min(uScale*(0.04+0.06*fract(aP*7.3))/-mvPosition.z,uScale*0.014); vA=smoothstep(0.0,0.08,k)*(1.0-smoothstep(0.7,1.0,k))*(0.6+0.4*sin(uT*7.0+aP*50.0));\n#include <fog_vertex>\n}';
  const EMBER_F = 'uniform float uDir; varying float vA,vK;' + FOG_F
    + 'void main(){ float d=length(gl_PointCoord-0.5); float a=(1.0-smoothstep(0.05,0.5,d))*vA;\n#ifdef USE_FOG\n a*=1.0-smoothstep(fogNear,fogFar,fogDepth);\n#endif\n'
    + ' vec3 c=uDir>0.0?mix(vec3(1.0,0.85,0.4),vec3(1.0,0.2,0.03),vK):vec3(0.32,0.28,0.27); gl_FragColor=vec4(c,a*(uDir>0.0?1.0:0.6)); }';
  // 화산 연기 기둥 (분화구에서 피어올라 바람 쪽으로 퍼짐 — 아래는 분화구 빛을 받음)
  const PLUME_V = 'uniform float uT,uScale,uK; uniform vec3 uO; attribute float aP; varying float vA,vK;'
    + 'void main(){ float k=fract(aP+uT*0.03); vK=k; vec3 p=uO+vec3(k*k*30.0+sin(aP*40.0)*3.0*k,k*36.0,sin(aP*23.0)*4.0*k-k*8.0)*uK;'
    + ' vec4 mv=modelViewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=uScale*(6.0+24.0*k)*uK/-mv.z; vA=smoothstep(0.0,0.1,k)*(1.0-k); }';
  const PLUME_F = 'uniform float uE; varying float vA,vK; void main(){ float d=length(gl_PointCoord-0.5); float a=(1.0-smoothstep(0.1,0.5,d))*vA*0.75;'
    + ' vec3 c=mix(vec3(0.55,0.17,0.05)*(1.0+uE*1.5),vec3(0.09,0.05,0.045),smoothstep(0.0,0.35,vK)); gl_FragColor=vec4(c,a); }';
  // 용암탄 (꼬리 4점 — 앞이 크고 밝음)
  const BOMB_V = 'uniform float uScale; attribute float aA; varying float vA; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=uScale*(0.7*aA+0.2)/-mv.z; vA=aA; }';
  const BOMB_F = 'varying float vA; void main(){ float d=length(gl_PointCoord-0.5); float a=(1.0-smoothstep(0.32,0.5,d))*(0.35+0.65*vA); vec3 c=mix(vec3(0.55,0.08,0.02),mix(vec3(1.0,0.4,0.06),vec3(1.0,0.88,0.5),vA),1.0-smoothstep(0.1,0.42,d)); gl_FragColor=vec4(c,a); }';   // 겉은 검붉고 속은 노랗게 달아오른 돌

  // 땅 균열 그림 (한 번 그림): 갈라지며 뻗는 금 — 넓은 번짐 · 중간 · 가는 심
  function crackTex() {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    const R = mulberry32(77), paths = [];
    const walk = (x, y, a, len, d) => { const pts = [[x, y]]; for (let i = 0; i < len; i++) { a += (R() - 0.5) * 0.9; x += Math.cos(a) * 7; y += Math.sin(a) * 7; pts.push([x, y]); if (d < 2 && R() < 0.12) walk(x, y, a + (R() < 0.5 ? 1 : -1) * (0.6 + R() * 0.6), (len * 0.5) | 0, d + 1); } paths.push(pts); };
    for (let i = 0; i < 22; i++) walk(R() * S, R() * S, R() * TAU, (18 + R() * 30) | 0, 0);
    g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
    for (const [w, a] of [[10, 0.07], [4, 0.22], [1.6, 0.95]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = w; for (const p of paths) for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); g.moveTo(p[0][0] + ox, p[0][1] + oy); for (const q of p) g.lineTo(q[0] + ox, q[1] + oy); g.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  // 불꽃 그림 (물방울 모양: 흰 심 → 주황 → 투명)
  function flameTex() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 92, 2, 32, 80, 50); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.25, 'rgba(255,190,70,0.95)'); gr.addColorStop(0.6, 'rgba(255,80,10,0.55)'); gr.addColorStop(1, 'rgba(255,40,0,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(32, 4); g.bezierCurveTo(46, 40, 60, 70, 56, 96); g.bezierCurveTo(52, 122, 12, 122, 8, 96); g.bezierCurveTo(4, 70, 18, 40, 32, 4); g.fill();
    return new THREE.CanvasTexture(c);
  }
  // 요새 깃발 (지어낸 문장: 고리 안의 불꽃 봉우리 · 세로 글씨 · 제비꼬리 끝)
  function bannerTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
    g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 0); g.lineTo(128, 256); g.lineTo(64, 214); g.lineTo(0, 256); g.closePath(); g.save(); g.clip();
    const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, '#3a0806'); gr.addColorStop(0.5, '#7a1410'); gr.addColorStop(1, '#3a0806'); g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
    g.strokeStyle = '#d89a3a'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#d89a3a'; g.fillRect(0, 0, 128, 14);
    g.lineWidth = 4; g.beginPath(); g.arc(64, 70, 34, 0, TAU); g.stroke();
    g.beginPath(); g.moveTo(36, 92); g.lineTo(56, 56); g.lineTo(64, 66); g.lineTo(72, 50); g.lineTo(92, 92); g.closePath(); g.fill();
    g.fillStyle = '#ffcf6a'; g.beginPath(); g.moveTo(64, 26); g.quadraticCurveTo(76, 40, 68, 52); g.quadraticCurveTo(64, 44, 60, 52); g.quadraticCurveTo(52, 40, 64, 26); g.fill();
    g.fillStyle = '#e8b25a'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; ['용', '암', '요', '새'].forEach((ch, i) => g.fillText(ch, 64, 134 + i * 24));
    g.restore(); return new THREE.CanvasTexture(c);
  }
  // 곡선을 따라 띠 형상 (uv.x = 길이(m)/6 · uv.y = 0..1 가로)
  function strip(curve, n, wFn, y, wMul = 1) {
    const pos = [], uv = [], idx = [], P = curve.getSpacedPoints(n); let len = 0;
    for (let i = 0; i <= n; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, w = wFn(i / n) * wMul / 2;
      if (i) len += P[i].distanceTo(P[i - 1]);
      for (let k = 0; k <= 4; k++) { const s = k / 4 - 0.5; pos.push(P[i].x + nx * w * 2 * s, y, P[i].z + nz * w * 2 * s); uv.push(len / 6, k / 4); }
      if (i) for (let k = 0; k < 4; k++) { const a0 = (i - 1) * 5 + k, b0 = i * 5 + k; idx.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0); /* 위를 보는 면 */ }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }

  // ---------- 장면 ----------
  LOBBIES.volcano.desc = '활화산 옆 현무암 요새 · 흐르는 용암 강 · 이따금 분화하는 화산 · 떠오르는 불티 · 흑요석 가시';
  LOBBY_FX.volcano = (sc, ctx) => {
    const root = new THREE.Group(), R = mulberry32(5150), low = SETTINGS.quality === 'low';
    const U = { uT: { value: 0 }, uScale: { value: 900 }, uE: { value: 0 } };
    const add = (o) => { root.add(o); return o; };
    const glowM = (col, op = 1) => new THREE.SpriteMaterial({ map: ctx.glowTex(), color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const glow = (col, s, x, y, z, op = 1) => { const sp = new THREE.Sprite(glowM(col, op)); sp.scale.setScalar(s); sp.position.set(x, y, z); return add(sp); };
    const ENV = { top: 0x12050a, hor: 0x6e200c, fog: 0x2e0f08, near: 18, far: 108, sun: 0xff6a30, sunI: 1.15, hemiS: 0x8a4a42, hemiG: 0x2a0c06, hemiI: 0.85, dir: [-0.35, 0.5, -0.8] };
    const stone = [], metal = [], hot = [];   // 합칠 조각: 현무암 · 금속 · 달아오른 빛(기본 재질)
    const box = new THREE.BoxGeometry(1, 1, 1), hex = new THREE.CylinderGeometry(0.5, 0.5, 1, 6), cyl8 = new THREE.CylinderGeometry(1, 1, 1, 8), ico = new THREE.IcosahedronGeometry(1, 0), dod = new THREE.DodecahedronGeometry(1, 0);

    // 화산 (오른쪽 먼 곳 · 꼭대기가 성벽 위로 보이게) — 이음매가 뒤로 가게 돌림
    const CR = new THREE.Vector3(17, 9.7, -58), VS = 0.5;   // 분화구 · 화산 크기(형상 단위의 배율)
    const volcM = new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uE: U.uE, uHaze: { value: new THREE.Color(ENV.fog).lerp(new THREE.Color(ENV.hor), 0.3) } }, vertexShader: VOLC_V, fragmentShader: VOLC_F, side: THREE.DoubleSide, fog: false });
    { const prof = [[0, 15.5], [4, 16.2], [6.5, 18.4], [7.6, 19.2], [9.5, 18.3], [14, 15.2], [20, 11.6], [28, 7.6], [38, 3.6], [50, 0.6], [62, -2]].map(([r, y]) => new THREE.Vector2(r, y));
      const v = add(new THREE.Mesh(new THREE.LatheGeometry(prof, 56), volcM)); v.position.set(CR.x, 0, CR.z); v.rotation.y = -Math.PI / 2; v.scale.setScalar(VS); }
    const crater = glow(0xff6a1a, 14, CR.x, CR.y + 0.8, CR.z, 0.85), skyG = glow(0xff3a0c, 120, CR.x, 18, CR.z - 12, 0.22), horG = glow(0xff4a14, 260, -40, 4, -150, 0.18);
    // 연기 기둥
    { const n = 48, pos = new Float32Array(n * 3), ap = new Float32Array(n); for (let i = 0; i < n; i++) ap[i] = i / n + R() * 0.01;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aP', new THREE.BufferAttribute(ap, 1));
      const p = add(new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uScale: U.uScale, uE: U.uE, uO: { value: CR.clone() }, uK: { value: 0.55 } }, vertexShader: PLUME_V, fragmentShader: PLUME_F, transparent: true, depthWrite: false, fog: false }))); p.frustumCulled = false; }

    // 먼 산줄기 실루엣 (붉게 달아오른 지평선 앞의 검은 능선)
    { const pos = [], col = [], c0 = new THREE.Color(0x070303), c1 = new THREE.Color(0x2a100a), Rr = mulberry32(91), pk = []; for (let i = 0; i < 60; i++) pk.push([-3.7 + Rr() * 4.3, 3 + Rr() * 10, 0.04 + Rr() * 0.1]);
      const H = (a) => { let h = 2; for (const [pa, ph, w] of pk) h = Math.max(h, ph * (1 - Math.abs(a - pa) / w)); return h; };
      for (let i = 0; i < 200; i++) { const a0 = -3.7 + 4.3 * i / 200, a1 = -3.7 + 4.3 * (i + 1) / 200, r = 120; const v = [[a0, -5, c0], [a0, H(a0), c1], [a1, -5, c0], [a1, H(a1), c1]].map(([a, y, c]) => [Math.cos(a) * r, y, Math.sin(a) * r, c]);
        for (const q of [v[0], v[1], v[2], v[1], v[3], v[2]]) { pos.push(q[0], q[1], q[2]); col.push(q[3].r, q[3].g, q[3].b); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const m = add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }))); m.frustumCulled = false; }
    // 중간 현무암 절벽 (화산을 양옆에서 감쌈)
    for (let i = 0; i < 26; i++) { const left = i < 13, x = left ? -60 + R() * 40 : 34 + R() * 34, z = -42 - R() * 18, h = 4 + R() * 8; stone.push([ico, mtx(x, h * 0.3, z, R() * 0.3, R() * TAU, R() * 0.3, 4 + R() * 4, h, 3 + R() * 3), jit(0x241a17, R, 0.15)]); }

    // 용암 강 · 호수 · 웅덩이
    const curve = new THREE.CatmullRomCurve3([[-50, -60], [-27, -35], [-13, -17], [-5.5, -9], [1.5, -6.9], [6.5, -8.4], [9.2, -12.2], [10.6, -16.4]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const wFn = (u) => lerp(5, 3.3, smoothstep01(clamp(u * 1.6, 0, 1))) + (u > 0.85 ? (u - 0.85) * 12 : 0);
    const lavaU = (mode) => fogU({ uT: U.uT, uMode: { value: mode }, uHeat: U.uE });
    const lavaR = new THREE.ShaderMaterial({ uniforms: lavaU(0), vertexShader: LAVA_V, fragmentShader: LAVA_F, fog: true });
    const lavaP = new THREE.ShaderMaterial({ uniforms: lavaU(1), vertexShader: LAVA_V, fragmentShader: LAVA_F, fog: true, transparent: true });
    add(new THREE.Mesh(strip(curve, 120, wFn, 0.05), lavaR));
    const heatM = new THREE.ShaderMaterial({ uniforms: fogU({ uT: U.uT }), vertexShader: LAVA_V, fragmentShader: HEAT_F, fog: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    add(new THREE.Mesh(strip(curve, 80, wFn, 0.03, 3.2), heatM));
    const pool = (x, z, sx, sz) => { const m = add(new THREE.Mesh(new THREE.CircleGeometry(1, 40), lavaP)); m.rotation.x = -Math.PI / 2; m.scale.set(sx, sz, 1); m.position.set(x, 0.055, z);
      const h = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ctx.glowTex(), color: 0xff4a10, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }))); h.rotation.x = -Math.PI / 2; h.scale.set(sx * 3.4, sz * 3.4, 1); h.position.set(x, 0.035, z); return h; };
    const lakeH = pool(11, -19.4, 5.4, 3.5); pool(5.2, -3.5, 1.0, 0.78); pool(-8.5, -4.2, 1.4, 1.0);
    // 강둑 바위 · 굳은 용암 덩이
    { const P = curve.getSpacedPoints(70); for (let i = 1; i < 70; i++) { const a = P[i - 1], b = P[i], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, w = wFn(i / 70) / 2;
      for (const s of [-1, 1]) if (R() < 0.75 && !(s > 0 && b.z > -16)) { const o = w + 0.15 + R() * 0.5, sz = 0.25 + R() * 0.55; stone.push([dod, mtx(b.x + nx * o * s, sz * 0.1, b.z + nz * o * s, R(), R() * TAU, R(), sz * 1.3, sz * 0.35, sz), jit(0x1c1412, R, 0.2)]); } } }   // 카메라 쪽 가까운 둑엔 바위를 두지 않음 (낮은 시선에서 강을 가림)
    for (let i = 0; i < 18; i++) { const a = R() * TAU, x = 11 + Math.cos(a) * 5.4 * 1.08, z = -19.4 + Math.sin(a) * 3.5 * 1.08, sz = 0.4 + R() * 0.8; stone.push([dod, mtx(x, sz * 0.2, z, R(), R() * TAU, R(), sz * 1.4, sz * 0.55, sz), jit(0x1c1412, R, 0.2)]); }
    // 흩어진 돌
    for (let i = 0; i < 46; i++) { const a = R() * TAU, r = 4 + R() * 26, x = Math.cos(a) * r, z = Math.sin(a) * r - 8; if (z > -3 && Math.abs(x) < 5) continue; const sz = 0.12 + R() * 0.4; stone.push([dod, mtx(x, sz * 0.3, z, R(), R() * TAU, R(), sz * 1.3, sz * 0.7, sz), jit(0x241a17, R, 0.2)]); }

    // 땅 균열 (넓은 판 하나)
    const crackM = new THREE.ShaderMaterial({ uniforms: fogU({ uT: U.uT, uE: U.uE, uMap: { value: crackTex() } }), vertexShader: LAVA_V, fragmentShader: CRACK_F, fog: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(72, 72), crackM)); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.02, -14); }

    // 현무암 요새: 성벽(벽돌 줄) · 양끝 탑 · 가운데 성문 · 금속 통로·난간 · 화로
    const fires = [];
    { const A = new THREE.Vector3(2.5, 0, -25), B = new THREE.Vector3(19.5, 0, -29.5), FS = 0.7, L = A.distanceTo(B) / FS, ry = -Math.atan2(B.z - A.z, B.x - A.x), F = mtx(A.x, 0, A.z, 0, ry, 0, FS);   // 요새는 0.7 배로 (화산이 성벽 위로 보이게)
      const S = (g, m, c) => stone.push([g, F.clone().multiply(m), c]), M = (g, m, c) => metal.push([g, F.clone().multiply(m), c]), Hh = (g, m, c) => hot.push([g, F.clone().multiply(m), c]);
      const W = (lx, ly, lz) => new THREE.Vector3(lx, ly, lz).applyMatrix4(F);
      S(box, mtx(L / 2, 2.1, 0, 0, 0, 0, L, 4.2, 2.2), 0x221a18);
      for (let j = 0; j < 6; j++) { let x = (j % 2) * 0.6; while (x < L - 0.3) { const w = Math.min(1.0 + R() * 0.9, L - x); S(box, mtx(x + w / 2, 0.35 + j * 0.7, 1.12, 0, 0, 0, w - 0.07, 0.63, 0.14), jit(R() < 0.15 ? 0x3e2f2a : 0x2e2421, R, 0.14)); x += w; } }
      S(box, mtx(L / 2, 4.3, 0, 0, 0, 0, L, 0.22, 2.5), 0x2a201d);
      for (let x = 0.9; x < L - 0.5; x += 1.5) { S(box, mtx(x, 4.85, 1.0, 0, 0, 0, 0.85, 0.9, 0.5), jit(0x2e2421, R, 0.1)); S(box, mtx(x, 4.7, -1.05, 0, 0, 0, 0.85, 0.6, 0.35), 0x261d1a); }
      // 성문
      const gx = L * 0.5; S(box, mtx(gx, 3.0, 0.3, 0, 0, 0, 4.6, 6.0, 3.4), 0x2a201d); for (const dx of [-1.8, -0.6, 0.6, 1.8]) S(box, mtx(gx + dx, 6.45, 1.7, 0, 0, 0, 0.8, 0.9, 0.5), 0x2e2421);
      S(box, mtx(gx, 1.5, 1.95, 0, 0, 0, 2.2, 3.0, 0.1), 0x060303); S(box, mtx(gx, 3.15, 2.02, 0, 0, 0, 2.7, 0.35, 0.25), 0x3e2f2a); for (const dx of [-1.25, 1.25]) S(box, mtx(gx + dx, 1.5, 2.02, 0, 0, 0, 0.3, 3.0, 0.25), 0x3e2f2a);
      for (let k = 0; k < 7; k++) Hh(box, mtx(gx - 0.9 + k * 0.3, 1.5, 2.06, 0, 0, 0, 0.06, 2.9, 0.06), 0xff6a1e); for (const y of [0.6, 1.5, 2.4]) Hh(box, mtx(gx, y, 2.08, 0, 0, 0, 2.0, 0.06, 0.06), 0xff6a1e);
      { const p = W(gx, 1.4, 1.4); glow(0xff5a14, 3.2, p.x, p.y, p.z, 0.8); }
      // 탑 (사각뿔대) · 꼭대기 · 총안 · 창 틈 빛 · 오른쪽 탑은 뾰족 지붕
      const towerG = new THREE.CylinderGeometry(2.1, 2.6, 8, 4);
      for (const [tx, roof] of [[0, 0], [L, 1]]) {
        S(towerG, mtx(tx, 4, 0, 0, Math.PI / 4, 0), 0x2a201d);
        S(box, mtx(tx, 8.2, 0, 0, 0, 0, 3.8, 0.5, 3.8), 0x2e2421);
        for (const [mx, mz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5], [0, 1.5], [0, -1.5], [1.5, 0], [-1.5, 0]]) S(box, mtx(tx + mx, 8.85, mz, 0, 0, 0, 0.7, 0.8, 0.7), jit(0x2e2421, R, 0.1));
        for (const y of [2.8, 5.6]) Hh(box, mtx(tx, y, 1.75, 0, 0, 0, 0.18, 0.75, 0.1), 0xff7a2a);
        if (roof) { M(new THREE.ConeGeometry(2.4, 3.6, 4), mtx(tx, 10.6, 0, 0, Math.PI / 4, 0), 0x2a2628); M(cyl8, mtx(tx, 13.2, 0, 0, 0, 0, 0.05, 1.8, 0.05), 0x3a3436); }
      }
      // 금속 통로 (성벽 앞 · 받침 · 난간)
      M(box, mtx(L * 0.5, 2.5, 1.75, 0, 0, 0, L - 3.2, 0.1, 1.1), 0x2c2826);
      for (let x = 2.2; x < L - 1.5; x += 2.0) { M(box, mtx(x, 2.05, 1.5, 0.7, 0, 0, 0.08, 0.9, 0.08), 0x3a3230); }
      for (let x = 1.8; x < L - 1.5; x += 1.1) M(box, mtx(x, 2.95, 2.27, 0, 0, 0, 0.05, 0.9, 0.05), 0x3a3230);
      M(box, mtx(L * 0.5, 3.4, 2.27, 0, 0, 0, L - 3.4, 0.06, 0.06), 0x4a3e3a); M(box, mtx(L * 0.5, 3.0, 2.27, 0, 0, 0, L - 3.4, 0.04, 0.04), 0x4a3e3a);
      // 화로 (성벽 위 4 · 왼쪽 탑 꼭대기 1)
      for (const [lx, ly, lz, s] of [[L * 0.18, 4.42, 0.4, 1], [L * 0.34, 4.42, 0.4, 1], [L * 0.66, 4.42, 0.4, 1], [L * 0.82, 4.42, 0.4, 1], [0, 8.45, 0, 1.4]]) {
        M(cyl8, mtx(lx, ly + 0.35 * s, lz, 0, 0, 0, 0.38 * s, 0.28 * s, 0.38 * s), 0x3a2e2a); M(cyl8, mtx(lx, ly + 0.1 * s, lz, 0, 0, 0, 0.08 * s, 0.3 * s, 0.08 * s), 0x2a2220);
        fires.push([W(lx, ly + 0.95 * s, lz), s * FS]);
      }
      // 깃발 3장 (흔들림)
      const bm = new THREE.MeshLambertMaterial({ map: bannerTex(), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, emissive: 0x220402 }), bg = new THREE.PlaneGeometry(1.15, 2.3); bg.translate(0, -1.15, 0);
      root.userData.banners = [[L * 0.27, 4.15, 1.24], [L * 0.73, 4.15, 1.24], [gx, 5.9, 2.02]].map(([lx, ly, lz], i) => { const m = add(new THREE.Mesh(bg, bm)); m.position.copy(W(lx, ly, lz)); m.rotation.y = ry; m.scale.setScalar(FS); if (i === 2) m.scale.set(1.15 * FS, 0.85 * FS, 1); m.userData.ph = i * 1.7; return m; });
    }
    // 용암 강 다리 (금속 격자 · 난간 · 양끝 화로 기둥)
    { const A = new THREE.Vector3(3.05, 0, -4.2), B = new THREE.Vector3(3.75, 0, -9.6), L = A.distanceTo(B), ry = -Math.atan2(B.z - A.z, B.x - A.x), F = mtx(A.x, 0, A.z, 0, ry, 0), M = (g, m, c) => metal.push([g, F.clone().multiply(m), c]);
      M(box, mtx(L / 2, 0.42, 0, 0, 0, 0, L, 0.08, 1.5), 0x34302e); for (let x = 0.2; x < L; x += 0.35) M(box, mtx(x, 0.47, 0, 0, 0, 0, 0.04, 0.03, 1.5), 0x4a403c);
      for (const z of [-0.72, 0.72]) { M(box, mtx(L / 2, 0.3, z, 0, 0, 0, L, 0.22, 0.08), 0x2a2624); for (let x = 0; x <= L + 0.01; x += L / 5) M(box, mtx(x, 0.8, z, 0, 0, 0, 0.06, 0.8, 0.06), 0x3a3230); M(box, mtx(L / 2, 1.2, z, 0, 0, 0, L, 0.05, 0.05), 0x4a3e3a); }
      for (const [x, z] of [[-0.2, -0.95], [-0.2, 0.95], [L + 0.2, -0.95], [L + 0.2, 0.95]]) { M(cyl8, mtx(x, 0.55, z, 0, 0, 0, 0.08, 1.1, 0.08), 0x2a2220); M(cyl8, mtx(x, 1.15, z, 0, 0, 0, 0.2, 0.16, 0.2), 0x3a2e2a); fires.push([new THREE.Vector3(x, 1.48, z).applyMatrix4(F), 0.5]); }
    }
    // 흑요석 가시 무리 · 육각 현무암 기둥 무리
    const spikes = [], cone5 = new THREE.ConeGeometry(1, 1, 5);
    const spike = (x, z, h, r, tx, tz) => spikes.push([cone5, mtx(x, h / 2 - 0.1, z, tx, R() * TAU, tz, r, h, r), jit(0x15121a, R, 0.3)]);
    const spikeC = (cx, cz, n, hMax, rMax) => { spike(cx, cz, hMax, rMax, 0, 0); for (let i = 1; i < n; i++) { const a = R() * TAU, d = rMax * (1 + R() * 2), k = 0.3 + R() * 0.6; spike(cx + Math.cos(a) * d, cz + Math.sin(a) * d, hMax * k, rMax * (0.4 + R() * 0.5), Math.sin(a) * (0.2 + R() * 0.4), -Math.cos(a) * (0.2 + R() * 0.4)); } };
    spikeC(12.8, -12.2, 8, 3.4, 0.42); spikeC(7.4, -5.6, 4, 1.4, 0.2); spikeC(-10, -6.2, 7, 3.4, 0.4); spikeC(-2.8, -15.5, 6, 2.4, 0.32); spikeC(17, -21.5, 6, 3.2, 0.42); spikeC(-16, -22, 6, 4.5, 0.5); spikeC(-3.6, -3.6, 3, 0.9, 0.12);
    for (let i = 0; i < 20; i++) { const a = R() * TAU, r = 5 + R() * 24, x = Math.cos(a) * r, z = Math.sin(a) * r - 9; if (z > -4 && Math.abs(x) < 5) continue; spike(x, z, 0.4 + R() * 1.0, 0.08 + R() * 0.12, (R() - 0.5) * 0.8, (R() - 0.5) * 0.8); }
    const basalt = (cx, cz, n, hMax) => { for (let i = 0; i < n; i++) { const q = i % 4, r = (i / 4) | 0, x = cx + (q - 1.5) * 0.88 + (r % 2) * 0.44, z = cz - r * 0.76, h = Math.max(0.3, hMax * (0.35 + 0.65 * R()) - r * 0.2); stone.push([hex, mtx(x, h / 2, z, 0, 0, 0, 1, h, 1), jit(0x2a201e, R, 0.15)]); stone.push([hex, mtx(x, h + 0.015, z, 0, 0, 0, 0.96, 0.03, 0.96), 0x3a2e2a]); } };
    basalt(-10.5, -11, 14, 3.4); basalt(-4.6, -13.4, 10, 2.0); basalt(-1.5, -20, 12, 2.4); basalt(5.4, -14.6, 8, 1.6);

    // 합친 메시들
    const stoneM = add(new THREE.Mesh(merge(stone), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }))); stoneM.castShadow = stoneM.receiveShadow = true;
    add(new THREE.Mesh(merge(metal), new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x6a4030, shininess: 40 }))).castShadow = true;
    const hotM = new THREE.MeshBasicMaterial({ vertexColors: true }); add(new THREE.Mesh(merge(hot), hotM));
    add(new THREE.Mesh(merge(spikes), new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0xffa080, shininess: 110, flatShading: true }))).castShadow = true;
    // 받침 둘레 달아오른 테
    const trimM = new THREE.MeshBasicMaterial({ color: 0xff5a14 }); { const t = add(new THREE.Mesh(new THREE.TorusGeometry(2.31, 0.045, 6, 64), trimM)); t.rotation.x = Math.PI / 2; t.position.y = 0.2; }

    // 화로 불꽃 (불꽃 그림 스프라이트 + 빛 번짐)
    const fT = flameTex(), FL = fires.map(([p, s], i) => { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: fT, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); f.position.copy(p); f.scale.set(0.7 * s, 1.3 * s, 1); add(f); const g = glow(0xff6a1a, 2.6 * s, p.x, p.y - 0.2 * s, p.z, 0.7); return { f, g, s, ph: i * 2.3 }; });

    // 불티 · 재 (낮은 품질이면 반)
    const pts = (n, dir, hgt, near) => { const pos = new Float32Array(n * 3), ap = new Float32Array(n), as = new Float32Array(n), CP = curve.getSpacedPoints(60);
      for (let i = 0; i < n; i++) { let x, z; if (near && R() < 0.6) { const c = R() < 0.25 ? new THREE.Vector3(11 + (R() - 0.5) * 9, 0, -19.4 + (R() - 0.5) * 6) : CP[20 + ((R() * 40) | 0)]; x = c.x + (R() - 0.5) * 3; z = c.z + (R() - 0.5) * 3; } else { x = rnd(-24, 26); z = rnd(-34, 1.5); } pos[i * 3] = x; pos[i * 3 + 1] = dir > 0 ? R() * 0.3 : 0; pos[i * 3 + 2] = z; ap[i] = R(); as[i] = 0.6 + R() * 0.8; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aP', new THREE.BufferAttribute(ap, 1)); g.setAttribute('aS', new THREE.BufferAttribute(as, 1));
      const p = add(new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: fogU({ uT: U.uT, uScale: U.uScale, uDir: { value: dir }, uH: { value: hgt } }), vertexShader: EMBER_V, fragmentShader: EMBER_F, fog: true, transparent: true, depthWrite: false, blending: dir > 0 ? THREE.AdditiveBlending : THREE.NormalBlending }))); p.frustumCulled = false; };
    pts(low ? 300 : 600, 1, 9, true); pts(low ? 120 : 240, -1, 8, false);

    // 용암탄 (분화 때 분화구에서 포물선으로)
    const NB = 36, bPos = new Float32Array(NB * 4 * 3), bA = new Float32Array(NB * 4), BS = [];
    for (let i = 0; i < NB; i++) { BS.push({ x: 0, y: -200, z: 0, vx: 0, vy: 0, vz: 0, on: false }); for (let k = 0; k < 4; k++) bA[i * 4 + k] = [1, 0.62, 0.38, 0.2][k]; }
    const bG = new THREE.BufferGeometry(); bG.setAttribute('position', new THREE.BufferAttribute(bPos, 3)); bG.setAttribute('aA', new THREE.BufferAttribute(bA, 1));
    { const p = add(new THREE.Points(bG, new THREE.ShaderMaterial({ uniforms: { uScale: U.uScale }, vertexShader: BOMB_V, fragmentShader: BOMB_F, transparent: true, depthWrite: false, fog: false }))); p.frustumCulled = false; }

    // 점광원 2개: 다리 밑 용암 빛(캐릭터 뒤 윤곽) · 용암 호수 빛(요새 벽·가시)
    const lavaL = add(new THREE.PointLight(0xff5a14, 1.6, 13, 1.5)); lavaL.position.set(2.2, 1.0, -6.2);
    const lakeL = add(new THREE.PointLight(0xff4a10, 2.2, 24, 1.5)); lakeL.position.set(11, 2.4, -18);

    // 분화: 몇 초마다 — 우르릉(분화구가 점점 밝아짐) → 폭발(빛·용암탄·하늘·안개 붉게) → 가라앉음
    const E = { next: 4, k: 0, pre: 0 }, fogBase = new THREE.Color(ENV.fog), fogHot = new THREE.Color(0x7a1e08);
    function erupt() { for (const b of BS) { const a = R() * TAU, s = 2 + R() * 6; b.x = CR.x + (R() - 0.5) * 1.5; b.y = CR.y + 0.3; b.z = CR.z + (R() - 0.5) * 1.5; b.vx = Math.cos(a) * s; b.vz = Math.sin(a) * s * 0.6; b.vy = 4.5 + R() * 5; b.on = true; } E.k = 1; }
    const surf = (x, z) => { const d = Math.hypot(x - CR.x, z - CR.z); return d < 7.6 * VS ? 18 * VS : (19.2 - (d / VS - 7.6) * 0.46) * VS; };

    const T = {
      root,
      update(dt, t) {
        U.uT.value = t; const cv = typeof G !== 'undefined' && G.renderer ? G.renderer.domElement : null; if (cv) U.uScale.value = cv.height * 0.5 / 0.3839;   // tan(21°)
        // 분화 시간표
        E.next -= dt; E.pre = clamp(1 - E.next / 1.6, 0, 1); if (E.next <= 0) { erupt(); E.next = rnd(11, 17); }
        E.k = Math.max(0, E.k - dt * 0.28); const k = E.k * E.k * (3 - 2 * E.k), pre = E.pre * E.pre * 0.35; U.uE.value = Math.min(1, k + pre * 0.5);
        crater.scale.setScalar(13 + 3 * Math.sin(t * 2.1) + pre * 8 + k * 26); crater.material.opacity = 0.75 + 0.25 * k;
        skyG.material.opacity = 0.2 + 0.08 * Math.sin(t * 0.7) + pre * 0.15 + k * 0.65; horG.material.opacity = 0.15 + 0.05 * Math.sin(t * 0.43) + k * 0.2;
        if (sc.fog) sc.fog.color.copy(fogBase).lerp(fogHot, k * 0.65 + pre * 0.15);
        // 빛·하늘도 잠깐 붉게 (Lobby.applyTime 이 로비를 바꿀 때마다 새로 만들므로 다른 로비엔 남지 않음)
        const LB = typeof Lobby !== 'undefined' && Lobby.theme === T ? Lobby : null; if (LB && LB.lights) { LB.lights.sun.intensity = ENV.sunI + k * 1.1 + pre * 0.3; LB.lights.hemi.intensity = ENV.hemiI + k * 0.35; }
        if (LB && LB.sky) LB.sky.material.color.setRGB(1 + k * 1.4, 1 + k * 0.35, 1);
        // 용암탄 (꼬리는 속도 반대쪽으로)
        for (let i = 0; i < NB; i++) { const b = BS[i]; if (b.on) { b.vy -= 8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.vy < 0 && b.y < surf(b.x, b.z)) { b.on = false; b.y = -200; } }
          for (let j = 0; j < 4; j++) { const o = (i * 4 + j) * 3, kk = j * 0.035; bPos[o] = b.x - b.vx * kk; bPos[o + 1] = b.y - b.vy * kk; bPos[o + 2] = b.z - b.vz * kk; } }
        bG.attributes.position.needsUpdate = true;
        // 불꽃 일렁임 · 빛 깜빡임
        for (const F of FL) { const w = 0.85 + 0.15 * Math.sin(t * 13 + F.ph) * Math.sin(t * 7.3 + F.ph * 2); F.f.scale.set(0.7 * F.s * (1.1 - 0.2 * w), 1.3 * F.s * w, 1); F.f.material.rotation = Math.sin(t * 3 + F.ph) * 0.08; F.g.material.opacity = 0.5 + 0.3 * w; }
        lavaL.intensity = 1.45 + 0.25 * Math.sin(t * 2.3) * Math.sin(t * 3.7) + k * 0.8; lakeL.intensity = 2.0 + 0.3 * Math.sin(t * 1.7) + k * 1.2; lakeH.material.opacity = 0.6 + 0.15 * Math.sin(t * 1.3) + k * 0.25;
        trimM.color.setRGB(1, 0.3 + 0.08 * Math.sin(t * 2), 0.06).multiplyScalar(0.75 + 0.25 * Math.sin(t * 1.6));
        hotM.color.setScalar(0.8 + 0.2 * Math.sin(t * 2.7) * Math.sin(t * 1.3) + k * 0.3);
        for (const b of root.userData.banners) b.rotation.x = Math.sin(t * 1.2 + b.userData.ph) * 0.06 + 0.04;
      },
      env: ENV, ground: 0x2a201d, hideBase: true, pad: 0x261e1c,
      erupt: () => { E.next = 0; },   // 시험용: 바로 분화
    };
    return T;
  };

  // ---------- 카드 그림 ----------
  LOBBY_PIC.volcano = (c, w, h) => {
    const A = LobbyArt; A.sky(c, w, h, ['#12050a', '#3a0c0a', '#8a2a10', '#c2501c']);
    A.glow(c, w * 0.66, h * 0.22, h * 0.55, 'rgba(255,90,20,0.55)');
    // 연기 기둥
    for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(30,14,12,${0.5 - i * 0.04})`; c.beginPath(); c.arc(w * (0.66 + i * 0.03), h * (0.2 - i * 0.03), h * (0.06 + i * 0.02), 0, TAU); c.fill(); }
    // 화산 + 용암 줄기
    c.fillStyle = '#1a0b08'; c.beginPath(); c.moveTo(w * 0.28, h * 0.62); c.lineTo(w * 0.6, h * 0.24); c.lineTo(w * 0.72, h * 0.24); c.lineTo(w * 1.05, h * 0.62); c.fill();
    c.strokeStyle = '#ff7a20'; c.lineWidth = 1.3; for (const [x0, x1] of [[0.62, 0.55], [0.66, 0.68], [0.7, 0.8]]) { c.beginPath(); c.moveTo(w * x0, h * 0.25); c.quadraticCurveTo(w * (x0 + x1) / 2 + 4, h * 0.38, w * x1, h * 0.5); c.stroke(); }
    A.glow(c, w * 0.66, h * 0.24, h * 0.18, 'rgba(255,200,90,0.95)');
    // 용암탄
    c.fillStyle = '#ffd070'; for (const [x, y] of [[0.55, 0.12], [0.6, 0.06], [0.74, 0.08], [0.79, 0.15], [0.5, 0.2]]) { c.beginPath(); c.arc(w * x, h * y, 1.6, 0, TAU); c.fill(); }
    A.hill(c, w, h, h * 0.6, 4, '#120706', 21);
    // 요새 (오른쪽)
    c.fillStyle = '#0e0606'; c.fillRect(w * 0.6, h * 0.5, w * 0.36, h * 0.14); c.fillRect(w * 0.58, h * 0.38, w * 0.06, h * 0.26); c.fillRect(w * 0.92, h * 0.4, w * 0.06, h * 0.24);
    c.beginPath(); c.moveTo(w * 0.915, h * 0.4); c.lineTo(w * 0.95, h * 0.3); c.lineTo(w * 0.985, h * 0.4); c.fill(); for (let x = 0.61; x < 0.95; x += 0.035) c.fillRect(w * x, h * 0.48, w * 0.018, h * 0.02);
    c.fillStyle = '#ff7a2a'; c.fillRect(w * 0.765, h * 0.56, w * 0.03, h * 0.08); for (const x of [0.66, 0.72, 0.84, 0.9, 0.61]) A.glow(c, w * x, h * (x === 0.61 ? 0.36 : 0.47), h * 0.05, 'rgba(255,160,50,0.95)');
    // 땅 · 용암 강 · 호수 · 균열
    c.fillStyle = '#1e1412'; c.fillRect(0, h * 0.63, w, h * 0.37);
    c.lineCap = 'round'; for (const [lw, col] of [[h * 0.12, 'rgba(255,70,10,0.3)'], [h * 0.05, '#ff6a14'], [h * 0.02, '#ffd27a']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(-5, h * 0.66); c.bezierCurveTo(w * 0.25, h * 0.7, w * 0.45, h * 0.78, w * 0.62, h * 0.72); c.quadraticCurveTo(w * 0.75, h * 0.68, w * 0.84, h * 0.67); c.stroke(); }
    c.fillStyle = '#ff6a14'; c.beginPath(); c.ellipse(w * 0.84, h * 0.67, w * 0.1, h * 0.03, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,110,30,0.75)'; c.lineWidth = 0.8; const Rc = mulberry32(9); for (let i = 0; i < 9; i++) { c.beginPath(); let x = Rc() * w, y = h * (0.8 + Rc() * 0.18); c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (Rc() - 0.5) * 20; y += (Rc() - 0.5) * 6; c.lineTo(x, y); } c.stroke(); }
    // 흑요석 가시
    c.fillStyle = '#07060a'; for (const [x, ht, wd] of [[0.12, 0.3, 0.02], [0.16, 0.2, 0.015], [0.08, 0.16, 0.013], [0.7, 0.2, 0.016], [0.74, 0.12, 0.012]]) { c.beginPath(); c.moveTo(w * (x - wd), h * 0.8); c.lineTo(w * x, h * (0.8 - ht)); c.lineTo(w * (x + wd), h * 0.8); c.fill(); }
    // 불티
    const Rs = mulberry32(33); for (let i = 0; i < 40; i++) { c.fillStyle = Rs() < 0.5 ? '#ffb040' : '#ff5a1a'; c.globalAlpha = 0.4 + Rs() * 0.6; c.fillRect(Rs() * w, Rs() * h * 0.95, 1.3, 1.3); } c.globalAlpha = 1;
    A.figure(c, w, h, 'rgba(8,4,4,0.9)');
  };
})();
