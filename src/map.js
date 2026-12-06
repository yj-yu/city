// 미니맵 · 큰 지도
import { bounds, coverAt } from './world.js';

const COV = ['#d9d4ca', '#8fae7c', '#a9cc8e', '#8bbbd8', '#d4b48e', '#c8d4b8', '#bdb8b0', '#cdd6bf'];
const ROAD = ['#f7c948', '#fde68a', '#ffffff', '#ffffff', '#ffffff', '#f4f1ea', '#e9e2d6', '#b4946a', '#6fa8cf'];

export function makeMap(world, segs, coll) {
  const B = bounds(), S = 0.4; // 1 m = 0.4 px
  const W = Math.ceil((B.x1 - B.x0) * S), H = Math.ceil((B.z1 - B.z0) * S);
  const base = document.createElement('canvas'); base.width = W; base.height = H;
  const g = base.getContext('2d');
  // 땅 종류 (10 m 칸)
  const step = 10, cw = Math.ceil((B.x1 - B.x0) / step), ch = Math.ceil((B.z1 - B.z0) / step);
  const lc = document.createElement('canvas'); lc.width = cw; lc.height = ch;
  const lg = lc.getContext('2d'), img = lg.createImageData(cw, ch);
  const rgb = COV.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const c = rgb[coverAt(B.x0 + i * step, B.z0 + j * step)] || rgb[0], k = (j * cw + i) * 4;
    img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
  }
  lg.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true; g.drawImage(lc, 0, 0, W, H);
  const X = x => (x - B.x0) * S, Z = z => (z - B.z0) * S;
  // 길 (작은 길 먼저)
  g.lineCap = g.lineJoin = 'round';
  for (const c of [8, 7, 6, 5, 4, 3, 2, 1, 0]) {
    for (const s of segs) {
      if (s.c !== c) continue;
      g.strokeStyle = c <= 1 ? '#c99a2e' : '#b8b0a2'; g.lineWidth = Math.max(1, s.w * S + 1.4);
      if (c >= 6) { g.setLineDash(c === 7 ? [3, 3] : []); }
      g.beginPath(); s.pts.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.stroke();
      g.strokeStyle = ROAD[c]; g.lineWidth = Math.max(0.8, s.w * S);
      g.stroke(); g.setLineDash([]);
    }
  }
  // 건물
  g.fillStyle = '#a8a196'; g.strokeStyle = '#8f887c'; g.lineWidth = 0.5;
  for (const b of coll) {
    const P = b.pts; g.beginPath();
    for (let i = 0; i < P.length; i += 2) i ? g.lineTo(X(P[i]), Z(P[i + 1])) : g.moveTo(X(P[i]), Z(P[i + 1]));
    g.closePath(); g.fill();
  }
  // 관악구 경계
  g.strokeStyle = 'rgba(200,30,60,.75)'; g.lineWidth = 3; g.setLineDash([12, 7]);
  g.beginPath(); for (let i = 0; i < world.boundary.length; i += 2) i ? g.lineTo(X(world.boundary[i]), Z(world.boundary[i + 1])) : g.moveTo(X(world.boundary[i]), Z(world.boundary[i + 1]));
  g.closePath(); g.stroke(); g.setLineDash([]);
  // 이름
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const p of world.places) {
    if (p.kind === 'place' && !/동$/.test(p.name)) continue;
    const big = p.kind === 'place';
    g.font = `${big ? 800 : 700} ${big ? 30 : 17}px Pretendard, sans-serif`;
    const t = p.kind === 'station' ? p.name + '역' : p.kind === 'peak' ? '▲ ' + p.name : p.name;
    g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(t, X(p.x), Z(p.z));
    g.fillStyle = p.kind === 'station' ? '#1d4ed8' : p.kind === 'peak' ? '#2f5d2a' : p.kind === 'campus' ? '#555' : '#222';
    g.fillText(t, X(p.x), Z(p.z));
  }

  const mini = document.getElementById('minic'), mg = mini.getContext('2d');
  const big = document.getElementById('bigc'), bg = big.getContext('2d'), wrap = document.getElementById('bigmap');
  const api = {
    bigOpen: false, onPick: null,
    drawMini(st, camera) {
      const R = mini.width, zoom = st.mode === 'fly' ? 0.6 : st.mode === 'drive' ? 1.2 : 2.0; // 화면 px / 지도 px
      mg.fillStyle = '#d9d4ca'; mg.fillRect(0, 0, R, R);
      mg.save(); mg.translate(R / 2, R / 2);
      mg.scale(zoom, zoom);
      mg.drawImage(base, -X(st.pos.x), -Z(st.pos.z));
      mg.restore();
      // 나
      mg.save(); mg.translate(R / 2, R / 2); mg.rotate(Math.PI - st.yaw);
      mg.fillStyle = st.mode === 'drive' ? '#e11d48' : st.mode === 'fly' ? '#16a34a' : '#2563eb'; mg.strokeStyle = '#fff'; mg.lineWidth = 3;
      mg.beginPath(); mg.moveTo(0, -16); mg.lineTo(11, 12); mg.lineTo(0, 6); mg.lineTo(-11, 12); mg.closePath(); mg.stroke(); mg.fill();
      mg.restore();
      // 북쪽 표시 · 카메라가 보는 쪽 부채꼴
      mg.save(); mg.translate(R / 2, R / 2); mg.rotate(-st.camYaw);
      const gr = mg.createRadialGradient(0, 0, 0, 0, 0, 120); gr.addColorStop(0, 'rgba(37,99,235,.35)'); gr.addColorStop(1, 'rgba(37,99,235,0)');
      mg.fillStyle = gr; mg.beginPath(); mg.moveTo(0, 0); mg.arc(0, 0, 120, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); mg.closePath(); mg.fill(); mg.restore();
      mg.fillStyle = '#c81e3c'; mg.font = 'bold 26px Pretendard, sans-serif'; mg.textAlign = 'center'; mg.textBaseline = 'middle';
      mg.fillText('N', R / 2, 22);
      if (api.bigOpen) api.drawBig(st);
    },
    toggleBig(st) {
      api.bigOpen = !api.bigOpen; wrap.style.display = api.bigOpen ? 'flex' : 'none';
      if (api.bigOpen) { if (document.pointerLockElement) document.exitPointerLock(); big.width = W; big.height = H; api.drawBig(st); }
    },
    drawBig(st) {
      bg.drawImage(base, 0, 0);
      bg.fillStyle = '#2563eb'; bg.strokeStyle = '#fff'; bg.lineWidth = 5;
      bg.beginPath(); bg.arc(X(st.pos.x), Z(st.pos.z), 16, 0, 7); bg.fill(); bg.stroke();
      bg.fillStyle = '#e11d48'; bg.beginPath(); bg.arc(X(st.car.pos.x), Z(st.car.pos.z), 9, 0, 7); bg.fill(); bg.stroke();
    },
  };
  big.addEventListener('click', e => {
    const r = big.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * W / S + B.x0, z = (e.clientY - r.top) / r.height * H / S + B.z0;
    api.toggleBig(); api.onPick?.(x, z);
  });
  return api;
}
