// 오리지널 파워 슈트 '스카이 슈트': 남색 장갑 + 은색 판 + 가로 바이저 + 등 제트팩
import * as THREE from 'three';

export function makeSuit() {
  const g = new THREE.Group();
  const navy = new THREE.MeshStandardMaterial({ color: 0x1d2b4a, roughness: 0.35, metalness: 0.75 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xb9c2cc, roughness: 0.25, metalness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x14161b, roughness: 0.6, metalness: 0.4 });
  const glow = new THREE.MeshStandardMaterial({ color: 0x5ff3ff, emissive: 0x38e8ff, emissiveIntensity: 2.2 });
  const M = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; return m; };

  // 몸통: 남색 바탕 + 은색 가슴판(각진 육각) + 허리띠
  g.add(M(new THREE.CapsuleGeometry(0.27, 0.48, 4, 12), navy, 0, 1.15, 0));
  const chest = M(new THREE.CylinderGeometry(0.25, 0.2, 0.34, 6), silver, 0, 1.3, 0.06); chest.scale.z = 0.75; g.add(chest);
  g.add(M(new THREE.BoxGeometry(0.22, 0.04, 0.02), glow, 0, 1.36, 0.27));   // 가슴 가로 빛줄
  g.add(M(new THREE.BoxGeometry(0.16, 0.03, 0.02), glow, 0, 1.28, 0.25));
  g.add(M(new THREE.TorusGeometry(0.26, 0.04, 6, 16), dark, 0, 0.92, 0)).rotation.x = Math.PI / 2;
  // 어깨 견갑
  for (const s of [-1, 1]) { const p = M(new THREE.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), silver, s * 0.33, 1.44, 0); p.scale.set(1.1, 0.8, 1.1); g.add(p); }
  // 머리: 둥근 투구 + 앞을 가로지르는 바이저 + 볏
  g.add(M(new THREE.SphereGeometry(0.19, 18, 14), navy, 0, 1.7, 0));
  const visor = M(new THREE.CylinderGeometry(0.192, 0.192, 0.07, 20, 1, true, -1.1, 2.2), glow, 0, 1.72, 0); g.add(visor);
  g.add(M(new THREE.BoxGeometry(0.04, 0.08, 0.3), silver, 0, 1.87, -0.02));
  // 등 제트팩: 몸통 판 + 원통 둘 + 불꽃
  g.add(M(new THREE.BoxGeometry(0.42, 0.48, 0.14), dark, 0, 1.2, -0.3));
  const flames = [];
  for (const s of [-1, 1]) {
    g.add(M(new THREE.CylinderGeometry(0.08, 0.1, 0.5, 12), silver, s * 0.14, 1.15, -0.4));
    g.add(M(new THREE.TorusGeometry(0.085, 0.02, 6, 12), glow, s * 0.14, 0.9, -0.4)).rotation.x = Math.PI / 2;
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.08, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0x9ff8ff, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
    f.geometry.rotateX(Math.PI); f.geometry.translate(0, -0.5, 0); // 노즐(y=0)에서 넓고 아래로 가늘게
    f.position.set(s * 0.14, 0.88, -0.4);
    g.add(f); flames.push(f);
  }
  const light = new THREE.PointLight(0x5ff3ff, 0, 12); light.position.set(0, 0.6, -0.4); g.add(light);

  // 팔다리 (어깨·엉덩이에서 돈다) — 남색 + 은색 팔뚝·정강이 보호대 + 빛나는 손목·발목 띠
  const limb = (len, rad, guard) => {
    const p = new THREE.Group();
    p.add(M(new THREE.CapsuleGeometry(rad, len, 3, 10), navy, 0, -len / 2 - rad, 0));
    p.add(M(new THREE.CylinderGeometry(rad * 1.25, rad * 1.1, len * 0.45, 10), silver, 0, -len * 0.75, 0));
    p.add(M(new THREE.TorusGeometry(rad * 1.15, 0.015, 6, 12), glow, 0, -len - rad * 0.4, 0)).rotation.x = Math.PI / 2;
    if (guard) p.add(M(new THREE.BoxGeometry(rad * 2.4, 0.1, rad * 3.2), dark, 0, -len - rad * 2 + 0.03, 0.04));
    return p;
  };
  const la = limb(0.48, 0.08, false), ra = limb(0.48, 0.08, false), ll = limb(0.6, 0.105, true), rl = limb(0.6, 0.105, true);
  la.position.set(-0.36, 1.42, 0); ra.position.set(0.36, 1.42, 0); ll.position.set(-0.14, 0.86, 0); rl.position.set(0.14, 0.86, 0);
  g.add(la, ra, ll, rl);
  g.userData = { la, ra, ll, rl, flames, light, suit: true };
  setThrust(g, 0);
  return g;
}

// 0 = 꺼짐, 1 = 최대. 날 때 등 불꽃 길이·빛
export function setThrust(g, k, t = 0) {
  const u = g.userData; if (!u.flames) return;
  for (const f of u.flames) {
    f.visible = k > 0.02;
    const L = (0.25 + k * 1.3) * (0.9 + 0.1 * Math.sin(t * 40 + f.position.x * 50));
    f.scale.set(0.8 + k * 0.6, L, 0.8 + k * 0.6);
  }
  u.light.intensity = k * 6;
}
