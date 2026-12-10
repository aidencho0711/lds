// ============================================================
// 10_lobbies_aurora.js — 로비 화면 「오로라 빙원」 (로비 상자 · 슈퍼레어)
//  · 극야의 얼음 벌판: 하늘을 가로지르는 오로라 커튼 4장(초록→청록→보라, 접히며 천천히 물결 — 셰이더) · 촘촘한 별(반짝임) · 가끔 떨어지는 별똥별
//  · 얼어붙은 호수(오로라가 비치고 금이 간 얼음 — 셰이더) · 반투명 얼음 수정 기둥 무리(끝이 반짝임 · 속빛이 숨 쉬듯) · 빙하 절벽 · 먼 설산 실루엣 두 겹
//  · 낮게 흩날리는 눈보라(점 — GPU 로 움직임) · 눈에 반쯤 묻힌 옛 관측소 신호기(붉은 등이 깜빡임) · 바람에 깎인 눈 둔덕
//  · 정적인 조각은 하나의 형상으로 합쳐 그림 (메시 ~26개 · 점 ~1,650개 · 점광원 2개)
// ============================================================
(() => {
  // ---------- 공통 도구 ----------
  const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
  const mtx = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
  // 정적 조각 합치기: [[형상, 행렬, 색], …] → 위치·법선·색을 가진 형상 하나 (메시 하나로 그림)
  function merge(parts) {
    let n = 0; const L = parts.map(([g, m, c]) => { const q = g.index ? g.toNonIndexed() : g.clone(); if (m) q.applyMatrix4(m); n += q.attributes.position.count; return [q, c]; });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), col = new THREE.Color(); let o = 0;
    for (const [q, c] of L) { const p = q.attributes.position; if (!q.attributes.normal) q.computeVertexNormals(); P.set(p.array, o * 3); N.set(q.attributes.normal.array, o * 3); col.set(c === undefined ? 0xffffff : c); for (let i = 0; i < p.count; i++) { C[(o + i) * 3] = col.r; C[(o + i) * 3 + 1] = col.g; C[(o + i) * 3 + 2] = col.b; } o += p.count; q.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeBoundingSphere(); return g;
  }
  const jit = (hex, R, k = 0.08) => { const c = new THREE.Color(hex); const f = 1 + (R() - 0.5) * 2 * k; return c.multiplyScalar(f); };
  const fogU = (o) => Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), o);
  // 셰이더 공통 조각: 해시·값 잡음
  const NOISE = 'float sr(float a,float b,float x){return 1.0-smoothstep(b,a,x);} float h1(float x){return fract(sin(x*91.345)*47453.5453);} float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(h1(i),h1(i+1.0),f);}'
    + 'vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}'
    + 'float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);float a=h2(i).x,b=h2(i+vec2(1,0)).x,c=h2(i+vec2(0,1)).x,d=h2(i+vec2(1,1)).x;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}';

  // 반짝이는 점 (별·수정 끝 빛): 화면 픽셀 크기 · 저마다 다른 박자 · star=1 이면 십자 빛
  function twinklePts(pos, size, phase, col, U, cross) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.BufferAttribute(size, 1)); g.setAttribute('aP', new THREE.BufferAttribute(phase, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uT: U.uT, uPx: U.uPx, uC: { value: new THREE.Color(col) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'uniform float uT,uPx; attribute float aS,aP; varying float vA; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; float s=sin(uT*(0.9+aP*1.7)+aP*40.0); vA=' + (cross ? 'pow(max(s,0.0),6.0)' : '0.55+0.45*s') + '; gl_PointSize=aS*uPx*(' + (cross ? '0.5+1.2*vA' : '0.8+0.35*vA') + '); }',
      fragmentShader: 'uniform vec3 uC; varying float vA; void main(){ vec2 d=abs(gl_PointCoord-0.5); float r=length(d); float a=1.0-smoothstep(0.0,0.5,r); a*=a;' + (cross ? ' a+=exp(-d.x*40.0)*(1.0-smoothstep(0.0,0.5,d.y))+exp(-d.y*40.0)*(1.0-smoothstep(0.0,0.5,d.x));' : '') + ' gl_FragColor=vec4(uC,clamp(a*vA,0.0,1.0)); }',
    });
    const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
  }

  // ---------- 오로라 커튼: 평면(가로 128칸)을 셰이더에서 하늘의 호(弧) 위로 펼침 · 접힘이 시간에 따라 흐름 ----------
  const AUR_V = 'uniform float uT,uA0,uA1,uR,uY0,uH,uSeed,uFold; varying vec2 vUv; varying float vEdge;'
    + 'void main(){ vUv=uv; float u=uv.x, v=uv.y; float a=mix(uA0,uA1,u);'
    + ' float p1=u*7.0+uT*0.21+uSeed, p2=u*17.0-uT*0.37+uSeed*1.7, p3=u*41.0+uT*0.6;'
    + ' float f=sin(p1)*0.6+sin(p2)*0.3+sin(p3)*0.1; vEdge=abs(cos(p1)*4.2+cos(p2)*5.1+cos(p3)*4.1)/9.0;'
    + ' float r=uR+f*uFold*(0.6+0.8*v); float y=uY0+v*uH*(0.85+0.15*sin(u*5.0+uT*0.3+uSeed))+sin(u*3.0+uSeed)*uH*0.12;'
    + ' gl_Position=projectionMatrix*modelViewMatrix*vec4(cos(a)*r,y,sin(a)*r,1.0); }';
  const AUR_F = 'uniform float uT,uSeed,uI; uniform vec3 uC0,uC1,uC2; varying vec2 vUv; varying float vEdge;' + NOISE
    + 'void main(){ float u=vUv.x, v=vUv.y;'
    + ' float rays=n1(u*90.0+uT*0.9+uSeed*13.0)*0.55+n1(u*230.0-uT*1.7+uSeed*7.0)*0.45; rays=0.25+1.2*rays*rays;'
    + ' float lo=0.04+0.1*n1(u*9.0+uT*0.15+uSeed*3.0);'
    + ' float a=smoothstep(lo,lo+0.06,v)*pow(1.0-v,1.6)*smoothstep(0.0,0.15,u)*sr(1.0,0.85,u);'
    + ' a*=rays*(0.7+0.6*clamp(vEdge,0.0,1.0))*(0.65+0.35*sin(u*11.0-uT*0.5+uSeed));'
    + ' float rim=sr(lo+0.14,lo+0.02,v)*step(lo,v);'
    + ' vec3 c=mix(uC0,uC1,smoothstep(0.08,0.45,v)); c=mix(c,uC2,smoothstep(0.45,0.95,v)); c+=vec3(0.5,1.0,0.7)*rim*0.5;'
    + ' gl_FragColor=vec4(c,clamp(a*uI,0.0,1.0)); }';
  const AUR_C = [new THREE.Color(0.25, 1.0, 0.55), new THREE.Color(0.1, 0.85, 0.85), new THREE.Color(0.62, 0.28, 1.0)];
  function curtain(U, a0, a1, R, y0, H, seed, fold, I) {
    const m = new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uA0: { value: a0 }, uA1: { value: a1 }, uR: { value: R }, uY0: { value: y0 }, uH: { value: H }, uSeed: { value: seed }, uFold: { value: fold }, uI: { value: I }, uC0: { value: AUR_C[0] }, uC1: { value: AUR_C[1] }, uC2: { value: AUR_C[2] } }, vertexShader: AUR_V, fragmentShader: AUR_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const c = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 128, 1), m); c.frustumCulled = false; c.renderOrder = 1; return c;
  }

  // ---------- 얼어붙은 호수: 짙은 얼음 · 오로라 반사(시선 반사 방향으로 근사) · 두 겹의 금 · 별빛 반짝 · 가장자리는 눈과 섞임 ----------
  const LAKE_V = 'varying vec3 vW; varying vec2 vUv;\n#include <fog_pars_vertex>\nvoid main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}';
  const LAKE_F = 'uniform float uT; varying vec3 vW; varying vec2 vUv;\n#include <fog_pars_fragment>\n' + NOISE
    + 'float vor(vec2 x){ vec2 n=floor(x),f=fract(x),mg=vec2(0.0),mr=vec2(0.0); float md=8.0;'
    + ' for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(float(i),float(j)); vec2 r=g+h2(n+g)-f; float d=dot(r,r); if(d<md){md=d;mr=r;mg=g;} }'
    + ' md=8.0; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=mg+vec2(float(i),float(j)); vec2 r=g+h2(n+g)-f; if(dot(mr-r,mr-r)>0.00001) md=min(md,dot(0.5*(mr+r),normalize(r-mr))); }'
    + ' return md; }'
    + 'void main(){ vec3 V=normalize(vW-cameraPosition); float el=-V.y; float az=atan(V.z,V.x)+(n2(vW.xz*1.5+uT*0.2)-0.5)*0.03;'
    + ' float band=smoothstep(0.004,0.03,el)*sr(0.3,0.05,el)*smoothstep(-2.9,-2.3,az)*sr(-0.1,-0.6,az);'
    + ' float st=n1(az*60.0+uT*0.9)*0.6+n1(az*150.0-uT*1.4)*0.4; vec3 refl=mix(vec3(0.15,0.9,0.55),vec3(0.45,0.3,0.95),smoothstep(0.06,0.2,el))*band*(0.25+st*st*1.4)*(0.75+0.25*sin(az*11.0-uT*0.5));'
    + ' float fr=pow(1.0-clamp(el*3.0,0.0,1.0),2.0);'
    + ' vec3 c=mix(vec3(0.02,0.055,0.1),vec3(0.05,0.12,0.2),n2(vW.xz*0.15));'
    + ' float k1=1.0-smoothstep(0.0,0.035,vor(vW.xz*0.32)), k2=1.0-smoothstep(0.0,0.025,vor(vW.xz*1.05+7.0));'
    + ' c+=vec3(0.55,0.78,0.95)*(k1*0.55+k2*0.25*n2(vW.xz*0.6));'
    + ' c+=refl*(0.55+0.6*fr);'
    + ' vec2 sc=floor(vW.xz*6.0); float sp=step(0.996,h2(sc).x)*pow(max(0.0,sin(uT*(1.0+h2(sc).y*3.0)+h2(sc).y*30.0)),8.0); c+=vec3(0.8,0.95,1.0)*sp;'
    + ' float sn=smoothstep(0.62,0.8,n2(vW.xz*0.25+3.0)); c=mix(c,vec3(0.32,0.4,0.5),sn*0.6);'
    + ' float d=length(vUv-0.5)*2.0+(n2(vW.xz*0.4)-0.5)*0.18; gl_FragColor=vec4(c,sr(1.0,0.86,d));\n#include <fog_fragment>\n}';

  // ---------- 얼음 수정 셰이더: 각진 면 · 가장자리(프레넬)가 밝게 빛남 · 위·뒤로 향한 면에 오로라가 비침 · 속빛이 천천히 숨 쉼 ----------
  const ICE_V = 'varying vec3 vN,vW,vC;\n#include <fog_pars_vertex>\nvoid main(){ vC=color; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}';
  const ICE_F = 'uniform float uT; varying vec3 vN,vW,vC;\n#include <fog_pars_fragment>\nvoid main(){ vec3 N=normalize(vN), V=normalize(cameraPosition-vW); float fr=pow(1.0-abs(dot(V,N)),2.2); vec3 Rf=reflect(-V,N);'
    + ' float aur=smoothstep(0.05,0.6,Rf.y)*(1.0-smoothstep(-0.7,0.1,Rf.z)); float up=N.y*0.5+0.5;'
    + ' vec3 c=vC*(0.42+0.3*up)+vec3(0.3,1.0,0.72)*aur*0.55+vec3(0.45,0.92,1.0)*fr*0.75;'
    + ' c+=vC*0.32*(0.6+0.4*sin(uT*0.9+vW.y*1.4+vW.x*0.7))*(1.0-up*0.5); c+=vec3(0.9,1.0,1.0)*pow(max(dot(Rf,normalize(vec3(0.42,0.72,0.55))),0.0),40.0)*0.8;'
    + ' gl_FragColor=vec4(c,0.7+0.3*fr);\n#include <fog_fragment>\n}';

  // ---------- 눈보라: 땅 가까이 바람에 날림 (위치를 셰이더에서 계산 — CPU 일 없음) ----------
  const DRIFT_V = 'uniform float uT,uScale; attribute float aP,aS; varying float vA;\n#include <fog_pars_vertex>\n'
    + 'void main(){ vec3 p=position; p.x=mod(p.x+uT*aS*2.6+24.0,48.0)-24.0;'
    + ' p.y+=sin(uT*1.1+aP*6.283)*0.15+max(0.0,sin(p.x*0.35+aP*3.0))*0.3*aS; p.z+=sin(uT*0.6+aP*12.0)*0.5;'
    + ' vec4 mvPosition=modelViewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*mvPosition;'
    + ' gl_PointSize=min(uScale*(0.035+0.05*aP)/-mvPosition.z,uScale*0.012); vA=(0.35+0.55*aP)*(1.0-smoothstep(19.0,24.0,abs(p.x)));\n#include <fog_vertex>\n}';
  const DRIFT_F = 'uniform vec3 uC; varying float vA;\n#include <fog_pars_fragment>\nvoid main(){ float d=length(gl_PointCoord-0.5); float a=(1.0-smoothstep(0.08,0.5,d))*vA;\n#ifdef USE_FOG\n a*=1.0-smoothstep(fogNear,fogFar,fogDepth);\n#endif\n gl_FragColor=vec4(uC,a); }';

  // ---------- 장면 ----------
  LOBBIES.aurora.desc = '극야의 얼음 벌판 · 춤추는 오로라 · 얼어붙은 호수 · 얼음 수정 · 깜빡이는 관측소 신호기';
  LOBBY_FX.aurora = (sc, ctx) => {
    const root = new THREE.Group(), R = mulberry32(2611), low = SETTINGS.quality === 'low';
    const U = { uT: { value: 0 }, uPx: { value: 1 }, uScale: { value: 900 } };
    const add = (o) => { root.add(o); return o; };
    const glow = (col, s, x, y, z, op = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.glowTex(), color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.scale.setScalar(s); sp.position.set(x, y, z); return add(sp); };

    // 오로라 커튼 4장 (먼 것부터) — 방위각 -π/2 가 캐릭터 정면 뒤
    const CUR = [curtain(U, -2.55, -1.25, 160, 9, 46, 1.0, 14, 0.85), curtain(U, -1.95, -0.3, 180, 13, 58, 4.3, 18, 1.0), curtain(U, -1.3, -0.62, 122, 7, 30, 7.7, 10, 0.7), curtain(U, -0.7, 0.25, 150, 10, 40, 2.2, 12, 0.6)];
    CUR.forEach(add);
    // 하늘빛: 지평선 위 오로라 번짐 (넓고 흐릿한 빛)
    const halo = [glow(0x1fd890, 150, 20, 22, -175, 0.22), glow(0x7a40ff, 120, -60, 40, -170, 0.14)];

    // 별 (위 반구) — 낮은 품질이면 반
    { const n = low ? 450 : 900, pos = new Float32Array(n * 3), sz = new Float32Array(n), ph = new Float32Array(n);
      for (let i = 0; i < n; i++) { const a = R() * TAU, el = Math.asin(0.02 + R() * R() * 0.98), r = 255; /* 화면에 보이는 낮은 하늘에 더 많이 */ pos[i * 3] = Math.cos(a) * Math.cos(el) * r; pos[i * 3 + 1] = Math.sin(el) * r; pos[i * 3 + 2] = Math.sin(a) * Math.cos(el) * r; sz[i] = R() < 0.08 ? 2.6 + R() * 1.2 : 1.0 + R() * 1.3; ph[i] = R(); }
      add(twinklePts(pos, sz, ph, 0xdfeaff, U, false)); }
    // 별똥별: 선 하나 (머리 밝고 꼬리 투명) · 몇 초마다 한 번
    const shoot = (() => { const g = new THREE.BufferGeometry(), P = new Float32Array(6); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array([1, 1, 1, 0, 0, 0]), 3));
      const l = new THREE.Line(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); l.frustumCulled = false; l.visible = false; add(l);
      const S = { next: 3, life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
      return (dt) => { S.next -= dt; if (S.next <= 0 && !l.visible) { const a = rnd(-2.0, -0.9), r = 210; S.x = Math.cos(a) * r; S.z = Math.sin(a) * r; S.y = rnd(32, 50); const d = rnd(0, 1) < 0.5 ? 1 : -1; S.vx = -Math.sin(a) * 90 * d; S.vz = Math.cos(a) * 90 * d; S.vy = -38; S.life = 0.9; l.visible = true; S.next = rnd(5, 11); }
        if (!l.visible) return; S.life -= dt; S.x += S.vx * dt; S.y += S.vy * dt; S.z += S.vz * dt; const k = 0.22; P[0] = S.x; P[1] = S.y; P[2] = S.z; P[3] = S.x - S.vx * k; P[4] = S.y - S.vy * k; P[5] = S.z - S.vz * k; g.attributes.position.needsUpdate = true; if (S.life <= 0) l.visible = false; }; })();

    // 먼 설산 두 겹: 뾰족한 봉우리 띠 (밑 어둠 → 눈선 → 오로라를 받은 눈 덮인 꼭대기)
    function ridge(r, a0, a1, seg, hBase, hAmp, cols, fog, seed) {
      const Rr = mulberry32(seed), pk = []; for (let i = 0; i < 70; i++) pk.push([lerp(a0, a1, Rr()), hBase + Rr() * hAmp * (0.4 + 0.6 * Rr()), 0.03 + Rr() * 0.09]);
      const H = (a) => { let h = hBase * 0.35; for (const [pa, ph, w] of pk) h = Math.max(h, ph * (1 - Math.abs(a - pa) / w)); return h + Math.sin(a * 37 + seed) * 0.6; };
      const pos = [], col = [], c0 = new THREE.Color(cols[0]), c1 = new THREE.Color(cols[1]), c2 = new THREE.Color(cols[2]);
      for (let i = 0; i < seg; i++) {
        const A = [lerp(a0, a1, i / seg), lerp(a0, a1, (i + 1) / seg)], row = A.map((a) => { const h = H(a), sl = h * (0.55 + 0.12 * Math.sin(a * 23 + seed)); return [[Math.cos(a) * r, -6, Math.sin(a) * r, c0], [Math.cos(a) * r, sl, Math.sin(a) * r, c1], [Math.cos(a) * r, h, Math.sin(a) * r, c2]]; });
        for (let k = 0; k < 2; k++) for (const v of [row[0][k], row[1][k], row[0][k + 1], row[1][k], row[1][k + 1], row[0][k + 1]]) { pos.push(v[0], v[1], v[2]); col.push(v[3].r, v[3].g, v[3].b); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog, side: THREE.DoubleSide })); m.frustumCulled = false; return add(m);
    }
    ridge(128, -3.7, 0.55, 220, 7, 15, [0x050b16, 0x0f1f36, 0x4f7f96], false, 31);
    ridge(86, -3.4, 0.25, 160, 2.5, 6, [0x0a1626, 0x1c3452, 0x9ab8d0], true, 57);

    // 빙하 절벽: 호수 너머 각진 얼음 덩어리를 합친 띠
    { const ico = new THREE.IcosahedronGeometry(1, 0), parts = [];
      for (let i = 0; i < 40; i++) { const x = -56 + i * 2.9 + R() * 2, z = -44 - R() * 5 - Math.abs(x) * 0.06, h = 1.8 + R() * 2.6 + (x > 6 && x < 24 ? 1.2 : 0); parts.push([ico, mtx(x, h * 0.25, z, R() * 0.3, R() * TAU, R() * 0.3, 2.5 + R() * 2.5, h * 0.75, 2 + R() * 1.5), jit(R() < 0.3 ? 0x8cb6d4 : 0x6288aa, R, 0.12)]); }
      for (let i = 0; i < 10; i++) { const x = -30 + R() * 64, z = -38 - R() * 3; parts.push([ico, mtx(x, 0.4, z, 0, R() * TAU, 0, 2 + R() * 3, 1 + R() * 1.5, 1.5 + R()), jit(0xcfe2f0, R, 0.06)]); }
      add(new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }))); }

    // 호수
    const lakeM = new THREE.ShaderMaterial({ uniforms: fogU({ uT: U.uT }), vertexShader: LAKE_V, fragmentShader: LAKE_F, transparent: true, depthWrite: false, fog: true });
    const lake = new THREE.Mesh(new THREE.CircleGeometry(1, 64), lakeM); lake.rotation.x = -Math.PI / 2; lake.scale.set(21, 11.5, 1); lake.position.set(3, 0.03, -19); lake.renderOrder = -0.5; add(lake);

    // 눈 둔덕 (바람에 깎인 길쭉한 둔덕 · 호숫가 눈 언덕 · 신호기를 묻은 더미 · 받침 둘레 서리)
    { const hs = new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI / 2), parts = [];
      const D = [[-4.6, -2.4, 2.2, 0.45, 1.1, 0.5], [4.4, -1.8, 1.8, 0.35, 0.9, 0.3], [-7.5, -6, 3.6, 0.8, 1.8, 0.4], [8.6, -5.4, 3, 0.6, 1.5, 0.6], [-2.8, -10.2, 1.9, 0.55, 1.6, 0.2], [-12, -12, 5, 1.4, 2.6, 0.3], [14, -11, 5, 1.2, 2.4, 0.5], [-18, -22, 7, 1.6, 3, 0.4], [24, -20, 7, 1.8, 3.4, 0.6], [11, -31, 6, 1.2, 2.5, 0.3], [-9, -32, 7, 1.3, 2.8, 0.2], [-3.2, -5.6, 1.4, 0.3, 0.7, 0.4], [3.4, -5.2, 1.0, 0.24, 0.5, 0.6], [-22, -8, 6, 1.5, 3, 0.4], [26, -6, 6, 1.6, 3, 0.5]];
      for (const [x, z, sx, sy, sz, ry] of D) parts.push([hs, mtx(x, -0.05, z, 0, ry, 0, sx, sy, sz), jit(0xdce8f2, R, 0.05)]);
      for (let i = 0; i < 40; i++) { const a = R() * TAU, r = 6 + R() * 26, x = Math.cos(a) * r, z = Math.sin(a) * r - 6; if (z > -3 && Math.abs(x) < 6) continue; parts.push([hs, mtx(x, -0.04, z, 0, 0.4 + R() * 0.3, 0, 0.6 + R() * 1.4, 0.08 + R() * 0.18, 0.3 + R() * 0.5), jit(0xe4eef6, R, 0.05)]); }
      const tor = new THREE.TorusGeometry(2.33, 0.07, 5, 40); parts.push([tor, mtx(0, 0.19, 0, Math.PI / 2, 0, 0, 1, 1, 0.55), 0xeaf4fb]);
      add(new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true }))).receiveShadow = true; }

    // 얼음 수정 기둥: 육각 기둥 + 뾰족한 끝 · 무리마다 바깥으로 기울어짐 · 하나로 합침 · 끝마다 반짝임
    const tips = [], cores = [];
    { const cyl = new THREE.CylinderGeometry(0.8, 1, 1, 6), cone = new THREE.ConeGeometry(0.8, 1, 6), parts = [], CC = [0x4fc8ff, 0x7fe2ff, 0x2fa8e8, 0x8a8cff, 0x4fe8d8];
      const spire = (x, z, h, r, tx, tz, ry) => { const M = mtx(x, 0, z, tx, ry, tz), c = jit(CC[(R() * CC.length) | 0], R, 0.06); parts.push([cyl, M.clone().multiply(mtx(0, h / 2, 0, 0, 0, 0, r, h, r)), c]); parts.push([cone, M.clone().multiply(mtx(0, h + r * 0.8, 0, 0, 0, 0, r, r * 1.6, r)), c]); tips.push(new THREE.Vector3(0, h + r * 1.6, 0).applyMatrix4(M)); };
      const cluster = (cx, cz, n, hMax, rMax, glowS) => { spire(cx, cz, hMax, rMax, 0, 0, R()); for (let i = 1; i < n; i++) { const a = R() * TAU, d = rMax * (1.2 + R() * 1.6), k = 0.35 + R() * 0.55; spire(cx + Math.cos(a) * d, cz + Math.sin(a) * d, hMax * k, rMax * (0.45 + R() * 0.4), Math.sin(a) * (0.25 + R() * 0.35), -Math.cos(a) * (0.25 + R() * 0.35), R() * TAU); } if (glowS) cores.push(glow(0x5ff0ff, glowS, cx, hMax * 0.35, cz, 0.5)); };
      cluster(6.6, -9.2, 11, 4.0, 0.46, 6);   // 오른쪽 뒤 큰 무리 (주인공 장식)
      cluster(9.6, -6.4, 5, 2.6, 0.32, 2.6);
      cluster(-6.8, -13.5, 7, 4.2, 0.45, 4);
      cluster(15, -21, 7, 4.6, 0.5, 5);
      cluster(-14, -24, 6, 3.6, 0.45, 0);
      cluster(3.6, -4.6, 4, 1.1, 0.16, 0);
      cluster(-3.9, -4.2, 3, 0.8, 0.13, 0);
      cluster(1.2, -13.2, 4, 1.6, 0.2, 0);
      for (let i = 0; i < 26; i++) { const a = R() * TAU, r = 4 + R() * 22, x = Math.cos(a) * r, z = Math.sin(a) * r - 8; if (z > -3.5 && Math.abs(x) < 5) continue; spire(x, z, 0.25 + R() * 0.6, 0.06 + R() * 0.1, (R() - 0.5) * 0.9, (R() - 0.5) * 0.9, R() * TAU); }
      const cg = merge(parts); cg.computeVertexNormals();   // 합친 형상은 꼭짓점을 나눠 쓰지 않음 → 면마다 각진 법선
      add(new THREE.Mesh(cg, new THREE.ShaderMaterial({ uniforms: fogU({ uT: U.uT }), vertexShader: ICE_V, fragmentShader: ICE_F, vertexColors: true, transparent: true, fog: true }))); }
    { for (let i = 0; i < 70; i++) { const x = rnd(-14, 16), z = rnd(-12, 1); if (Math.hypot(x, z) > 2.6) tips.push(new THREE.Vector3(x, 0.04, z)); }   /* 눈밭 반짝임 */
      const n = tips.length, pos = new Float32Array(n * 3), sz = new Float32Array(n), ph = new Float32Array(n); tips.forEach((v, i) => { pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; sz[i] = v.y < 0.1 ? 3 + R() * 4 : 7 + R() * 9; ph[i] = R(); }); add(twinklePts(pos, sz, ph, 0xe6fdff, U, true)); }

    // 옛 관측소 신호기: 눈에 묻힌 주황 상자 · 기울어진 격자 탑 · 접시 안테나 · 길 표시 깃대 · 붉은 등
    const bx = -2.7, bz = -10.6, tilt = 0.16;
    { const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 5), parts = [], B = mtx(bx, 0, bz, 0, 0.5, tilt);
      const P = (g, m, c) => parts.push([g, B.clone().multiply(m), c]);
      P(box, mtx(0.3, 0.25, 0.1, 0, 0.3, -0.1, 1.5, 0.9, 1.0), 0xb4532c); P(box, mtx(0.3, 0.72, 0.1, 0, 0.3, -0.1, 1.55, 0.08, 1.05), 0xd8e4ec); P(box, mtx(0.85, 0.32, 0.55, 0, 0.3, -0.1, 0.4, 0.3, 0.06), 0x2a3038);
      for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [0, 0.32]]) P(cyl, mtx(x, 2.1, z, 0, 0, 0, 0.04, 4.2, 0.04), 0x5a636e);
      for (let k = 0; k < 7; k++) { const y = 0.4 + k * 0.55; P(box, mtx(0, y, -0.3, 0, 0, (k % 2 ? 0.5 : -0.5), 0.75, 0.035, 0.035), 0x5a636e); P(box, mtx(0.15, y + 0.25, 0.01, 0, 1.05, (k % 2 ? -0.5 : 0.5), 0.75, 0.035, 0.035), 0x5a636e); }
      P(new THREE.SphereGeometry(0.5, 12, 6, 0, TAU, 0, 1.0), mtx(0.25, 2.7, 0.35, 1.2, 0.6, 0, 1, 0.5, 1), 0xc8d0d6); P(cyl, mtx(0.2, 2.65, 0.25, 1.0, 0.6, 0, 0.03, 0.5, 0.03), 0x5a636e);
      P(cyl, mtx(0, 4.25, 0, 0, 0, 0, 0.12, 0.12, 0.12), 0x2a3038);
      for (let i = 0; i < 6; i++) { const x = -4.8 - i * 2.4 + R() * 0.5, z = -7 - i * 2.8 + R(); parts.push([cyl, mtx(x, 0.7, z, (R() - 0.5) * 0.2, 0, (R() - 0.5) * 0.25, 0.025, 1.4, 0.025), 0x3a3f46]); parts.push([box, mtx(x + 0.18, 1.25, z, 0, 0.2, 0, 0.34, 0.2, 0.01), 0xc0302a]); }
      const m = new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true })); m.castShadow = true; add(m); }
    const lampP = new THREE.Vector3(0, 4.42, 0).applyMatrix4(mtx(bx, 0, bz, 0, 0.5, tilt));
    const lampM = new THREE.MeshBasicMaterial({ color: 0xff3020 }); const lamp = add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), lampM)); lamp.position.copy(lampP);
    const lampG = glow(0xff2a18, 2.2, lampP.x, lampP.y, lampP.z, 1), lampL = add(new THREE.PointLight(0xff2a18, 0, 9, 2)); lampL.position.copy(lampP);
    // 관측소 표지판 (지어낸 이름)
    { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#1d2a36'; g.fillRect(0, 0, 256, 96); g.strokeStyle = '#d8e4ec'; g.lineWidth = 5; g.strokeRect(6, 6, 244, 84); g.fillStyle = '#e8f0f6'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('극야 관측소 7', 128, 50); g.font = '20px sans-serif'; g.fillStyle = '#ff7a5a'; g.fillText('출입 주의 · 얼음 두께 확인', 128, 78);
      const s = add(new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.49), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c) }))); s.position.set(bx + 1.45, 0.62, bz + 1.0); s.rotation.set(-0.12, 0.25, 0.08); }

    // 오로라 빛 (뒤 위에서 초록빛 — 캐릭터 윤곽·수정·빙하를 물들임)
    const aurL = add(new THREE.PointLight(0x3dffb0, 0.9, 40, 1.5)); aurL.position.set(2, 10, -15);

    // 눈보라 (낮은 품질이면 반)
    { const n = low ? 350 : 700, pos = new Float32Array(n * 3), ap = new Float32Array(n), as = new Float32Array(n);
      for (let i = 0; i < n; i++) { pos[i * 3] = rnd(-24, 24); pos[i * 3 + 1] = 0.05 + Math.pow(R(), 2.2) * 2.6; pos[i * 3 + 2] = rnd(-30, 0.5); ap[i] = R(); as[i] = 0.5 + R(); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aP', new THREE.BufferAttribute(ap, 1)); g.setAttribute('aS', new THREE.BufferAttribute(as, 1));
      const p = add(new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: fogU({ uT: U.uT, uScale: U.uScale, uC: { value: new THREE.Color(0xeef6ff) } }), vertexShader: DRIFT_V, fragmentShader: DRIFT_F, transparent: true, depthWrite: false, fog: true }))); p.frustumCulled = false; }

    const curI = CUR.map((c) => c.material.uniforms.uI.value);
    return {
      root,
      update(dt, t) {
        U.uT.value = t;
        const r = typeof G !== 'undefined' && G.renderer ? G.renderer.domElement : null; if (r) { U.uPx.value = Math.max(1, r.height / 720); U.uScale.value = r.height * 0.5 / 0.3839; }   // tan(21°)
        // 오로라 세기가 천천히 밀려왔다 빠짐 (커튼마다 다른 박자)
        for (let i = 0; i < CUR.length; i++) CUR[i].material.uniforms.uI.value = curI[i] * (0.75 + 0.25 * Math.sin(t * 0.13 + i * 1.9) + 0.12 * Math.sin(t * 0.41 + i));
        const ak = 0.8 + 0.2 * Math.sin(t * 0.13 + 1.9); aurL.intensity = 0.75 * ak + 0.15; halo[0].material.opacity = 0.16 + 0.1 * ak; halo[1].material.opacity = 0.1 + 0.06 * Math.sin(t * 0.2);
        for (let i = 0; i < cores.length; i++) cores[i].material.opacity = 0.35 + 0.2 * Math.sin(t * 0.9 + i * 1.3);
        // 신호기: 2초마다 두 번 깜빡
        const bt = t % 2.2, on = bt < 0.12 || (bt > 0.3 && bt < 0.42) ? 1 : 0; lampM.color.setHex(on ? 0xff3020 : 0x3a0806); lampG.material.opacity = on; lampL.intensity = on * 1.4;
        shoot(dt);
      },
      env: { top: 0x020713, hor: 0x113044, fog: 0x0c1a2a, near: 22, far: 120, sun: 0xa8c4ff, sunI: 0.5, hemiS: 0x4a6f96, hemiG: 0x141c2a, hemiI: 0.55, dir: [0.42, 0.72, 0.55] },
      ground: 0x8298b0, hideBase: true, pad: 0x4c6278, pale: true,
    };
  };

  // ---------- 카드 그림 ----------
  LOBBY_PIC.aurora = (c, w, h) => {
    const A = LobbyArt; A.sky(c, w, h, ['#020611', '#06142a', '#123046', '#1b3a4c']); A.stars(c, w, h, 90, 26, 0.65);
    // 오로라 커튼: 세로 빛줄기를 휘어진 띠 위에 더하기로
    c.globalCompositeOperation = 'lighter';
    const band = (y0, amp, len, ph, x0, x1) => { for (let x = x0; x < x1; x += 1.5) { const u = (x - x0) / (x1 - x0), yb = y0 + Math.sin(u * 5 + ph) * amp + Math.sin(u * 13 + ph * 2) * amp * 0.3, k = Math.sin(u * Math.PI) * (0.5 + 0.5 * Math.abs(Math.sin(u * 40 + ph * 3))), g = c.createLinearGradient(0, yb, 0, yb - len); g.addColorStop(0, `rgba(80,255,150,${0.55 * k})`); g.addColorStop(0.35, `rgba(30,220,210,${0.35 * k})`); g.addColorStop(1, 'rgba(150,70,255,0)'); c.fillStyle = g; c.fillRect(x, yb - len, 1.6, len); } };
    band(h * 0.42, h * 0.06, h * 0.36, 0.5, w * 0.05, w * 0.7); band(h * 0.36, h * 0.07, h * 0.3, 2.6, w * 0.35, w * 1.0);
    c.globalCompositeOperation = 'source-over';
    A.hill(c, w, h, h * 0.5, 9, '#14284a', 41); A.hill(c, w, h, h * 0.57, 6, '#5d7c98', 13);
    // 얼어붙은 호수 (오로라 반사 · 금)
    c.fillStyle = '#0a1a2c'; c.beginPath(); c.ellipse(w * 0.5, h * 0.66, w * 0.44, h * 0.07, 0, 0, TAU); c.fill();
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const x = w * (0.15 + i * 0.027); c.fillStyle = `rgba(60,230,150,${0.12 + 0.1 * Math.sin(i * 1.7)})`; c.fillRect(x, h * 0.6, 1.4, h * 0.11); } c.globalCompositeOperation = 'source-over';
    c.strokeStyle = 'rgba(190,225,245,0.45)'; c.lineWidth = 0.7; const Rc = mulberry32(5); for (let i = 0; i < 6; i++) { c.beginPath(); let x = w * (0.2 + Rc() * 0.6), y = h * (0.62 + Rc() * 0.06); c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (Rc() - 0.5) * 22; y += (Rc() - 0.5) * 4; c.lineTo(x, y); } c.stroke(); }
    c.fillStyle = '#c4d6e6'; c.fillRect(0, h * 0.7, w, h * 0.3); A.hill(c, w, h, h * 0.72, 3, '#d6e3ee', 8);
    // 얼음 수정 무리 (오른쪽 뒤)
    const crystal = (x, y, ht, wd, lean) => { c.beginPath(); c.moveTo(x - wd, y); c.lineTo(x - wd * 0.8 + lean, y - ht); c.lineTo(x + lean, y - ht - wd * 1.6); c.lineTo(x + wd * 0.8 + lean, y - ht); c.lineTo(x + wd, y); c.closePath(); const g = c.createLinearGradient(x - wd, 0, x + wd, 0); g.addColorStop(0, 'rgba(140,225,255,0.9)'); g.addColorStop(0.5, 'rgba(215,248,255,0.95)'); g.addColorStop(1, 'rgba(90,170,230,0.85)'); c.fillStyle = g; c.fill(); };
    A.glow(c, w * 0.79, h * 0.6, h * 0.22, 'rgba(90,240,255,0.45)');
    for (const [x, ht, wd, l] of [[0.79, 0.42, 0.022, 0], [0.75, 0.26, 0.016, -6], [0.84, 0.3, 0.017, 7], [0.72, 0.15, 0.011, -6], [0.88, 0.17, 0.012, 7], [0.81, 0.12, 0.01, 3]]) crystal(w * x, h * 0.74, h * ht, w * wd, l);
    c.fillStyle = '#fff'; for (const [x, y] of [[0.79, 0.27], [0.84, 0.41], [0.75, 0.44]]) { c.fillRect(w * x - 3, h * y, 6, 0.8); c.fillRect(w * x - 0.4, h * y - 3, 0.8, 6); }
    // 관측소 신호기 (왼쪽 뒤 · 붉은 등)
    c.strokeStyle = '#3d4650'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(w * 0.34, h * 0.72); c.lineTo(w * 0.355, h * 0.46); c.moveTo(w * 0.37, h * 0.72); c.lineTo(w * 0.36, h * 0.46); c.stroke();
    c.fillStyle = '#b4532c'; c.fillRect(w * 0.325, h * 0.68, w * 0.06, h * 0.05); A.glow(c, w * 0.357, h * 0.455, h * 0.06, 'rgba(255,50,30,0.9)');
    // 눈보라
    const Rs = mulberry32(17); c.fillStyle = '#eef6ff'; for (let i = 0; i < 40; i++) { c.globalAlpha = 0.3 + Rs() * 0.5; c.fillRect(Rs() * w, h * (0.62 + Rs() * 0.36), 1.6 + Rs() * 2, 0.8); } c.globalAlpha = 1;
    A.figure(c, w, h, 'rgba(8,14,24,0.88)');
  };
})();
