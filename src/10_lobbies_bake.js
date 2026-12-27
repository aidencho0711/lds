// ============================================================
// 10_lobbies_bake.js — v44.1 로비 배경 묶기 (저사양 기기 렉 줄이기)
//  로비 배경(나무 · 통나무집 · 선물 · 눈사람 · 상자 …)은 작은 물체 300여 개를 하나씩 그렸다 — 그리기 한 번마다 CPU 가 드는데 거의 다 움직이지 않는 것
//  → 움직이지 않는 물체를 재질끼리 한 덩어리로 (모양 · 색 · 그림자는 그대로). 그림 없는 보통 재질은 색을 정점에 옮겨 색이 달라도 함께 묶는다
//  · bake(root, keep): root 아래 보통 메시만 (뼈대 · 인스턴스 · 스프라이트 · 투명 · 자식 있는 것은 그대로) · keep = 매 프레임 움직이는 물체 (그 아래까지 건드리지 않음)
//  · 재질의 밝기 · 색을 매 프레임 바꾸는 것(가로등 불빛 = MeshBasic)은 색을 옮기지 않고 같은 재질끼리만 묶어 그대로 바뀐다
// ============================================================
const LobbyBake = (() => {
  const own = (m, k) => Object.prototype.hasOwnProperty.call(m, k);
  // 색을 정점으로 옮겨도 되는 재질: 그림 · 정점 색 · 셰이더 손질이 없는 Lambert / Standard
  const plain = (m) => (m.isMeshLambertMaterial || m.isMeshStandardMaterial) && !m.map && !m.alphaMap && !m.emissiveMap && !m.envMap && !m.normalMap && !m.vertexColors && !own(m, 'onBeforeCompile') && !m.transparent && !m.wireframe;
  const flags = (o) => (o.castShadow ? 1 : 0) + (o.receiveShadow ? 2 : 0) + '|' + o.renderOrder;
  function bake(root, keep) {
    const K = new Set(keep || []), B = new Map(), inv = new THREE.Matrix4(), M = new THREE.Matrix4(); root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
    const walk = (o) => {
      if (K.has(o) || !o.visible) return;
      for (const c of o.children) walk(c);
      if (o === root || !o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.children.length || Array.isArray(o.material) || o.material.transparent || own(o, 'onBeforeRender') || !o.geometry.attributes.normal || Object.keys(o.geometry.morphAttributes).length) return;
      const m = o.material, p = plain(m);
      const key = flags(o) + '|' + (p ? [m.type, m.side, m.flatShading, m.fog, m.depthWrite, m.emissive.getHex(), m.emissive.getHex() ? m.emissiveIntensity : 0, m.metalness, m.roughness].join(',') : m.uuid + Object.keys(o.geometry.attributes).sort().map((n) => n + o.geometry.attributes[n].itemSize + o.geometry.attributes[n].normalized).join());
      let b = B.get(key); if (!b) B.set(key, b = { p, L: [] }); b.L.push(o);
    };
    walk(root);
    const nm = new THREE.Matrix3(), v = new THREE.Vector3(); let n0 = 0, n1 = 0;
    for (const { p, L } of B.values()) {
      if (L.length < 2) continue; n0 += L.length; n1++;
      const names = p ? ['position', 'normal', 'color'] : Object.keys(L[0].geometry.attributes); let nv = 0, ni = 0;
      for (const o of L) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const A = {}; for (const n of names) { const s = p && n === 'color' ? null : L[0].geometry.attributes[n]; A[n] = { size: s ? s.itemSize : 3, norm: s ? s.normalized : false, a: new (s && s.array ? s.array.constructor : Float32Array)(nv * (s ? s.itemSize : 3)) }; }
      const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let vo = 0, io = 0;
      for (const o of L) {
        const g = o.geometry, c = g.attributes.position.count; M.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(M);
        for (const n of names) {
          const D = A[n], s = g.attributes[n];
          if (n === 'position') for (let i = 0; i < c; i++) { v.fromBufferAttribute(s, i).applyMatrix4(M); D.a[(vo + i) * 3] = v.x; D.a[(vo + i) * 3 + 1] = v.y; D.a[(vo + i) * 3 + 2] = v.z; }
          else if (n === 'normal') { const q = D.norm ? 127 : 1; for (let i = 0; i < c; i++) { v.fromBufferAttribute(s, i).applyMatrix3(nm).normalize(); D.a[(vo + i) * 3] = v.x * q; D.a[(vo + i) * 3 + 1] = v.y * q; D.a[(vo + i) * 3 + 2] = v.z * q; } }
          else if (p) { const k = o.material.color; for (let i = 0; i < c; i++) { D.a[(vo + i) * 3] = k.r; D.a[(vo + i) * 3 + 1] = k.g; D.a[(vo + i) * 3 + 2] = k.b; } }
          else D.a.set(s.array.subarray(0, c * s.itemSize), vo * D.size);
        }
        const fl = M.determinant() < 0, ct = g.index ? g.index.count : c;
        for (let i = 0; i < ct; i += 3) for (let k = 0; k < 3; k++) { const q = i + (fl ? 2 - k : k); idx[io++] = vo + (g.index ? g.index.getX(q) : q); }
        vo += c;
      }
      const G2 = new THREE.BufferGeometry(); for (const n of names) G2.setAttribute(n, new THREE.BufferAttribute(A[n].a, A[n].size, A[n].norm)); G2.setIndex(new THREE.BufferAttribute(idx, 1)); G2.computeBoundingSphere();
      let mat = L[0].material; if (p) { mat = mat.clone(); mat.color.setRGB(1, 1, 1); mat.vertexColors = true; }
      const m = new THREE.Mesh(G2, mat); m.castShadow = L[0].castShadow; m.receiveShadow = L[0].receiveShadow; m.renderOrder = L[0].renderOrder; m.matrixAutoUpdate = false; m.userData.baked = L.length;
      for (const o of L) o.parent.remove(o);
      root.add(m);
    }
    return [n0, n1];
  }
  return { bake };
})();
