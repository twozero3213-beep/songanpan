// 손가락 마디를 3차원으로 놓고 SVG로 그린다. 보는 사람은 마주 앉은 상대다.
import { POSES } from './jamo.js';

const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const rad = Math.PI / 180;

const FINGERS = [ // 뿌리 위치(엄지 쪽, 손끝 쪽), 마디 길이, 굵기
  { at: [0.31, 0.93], len: [0.46, 0.29, 0.2], r: 0.112 },
  { at: [0.1, 0.98], len: [0.52, 0.33, 0.21], r: 0.115 },
  { at: [-0.11, 0.94], len: [0.47, 0.3, 0.2], r: 0.109 },
  { at: [-0.31, 0.84], len: [0.36, 0.22, 0.18], r: 0.096 },
];
const BEND = { o: [4, 5, 3], c: [84, 102, 58], h: [26, 66, 40], k: [8, 88, 52] };
const RING = [[0.31, 0.93, 0], [0.45, 1.27, 0.2], [0.68, 1.27, 0.4], [0.8, 1.05, 0.5]]; // ㅇ: 검지가 엄지와 맞닿는 네 점
const THUMB = { // 뿌리에서 끝까지 네 점(엄지 쪽, 손끝 쪽, 손바닥 쪽)
  o: [[0.2, 0.2, 0.04], [0.5, 0.42, 0.06], [0.77, 0.5, 0.06], [1.02, 0.53, 0.05]],
  c: [[0.22, 0.16, 0.08], [0.42, 0.4, 0.24], [0.26, 0.6, 0.38], [-0.04, 0.66, 0.42]],
  r: [[0.2, 0.2, 0.05], [0.54, 0.38, 0.2], [0.76, 0.6, 0.38], [0.82, 0.92, 0.5]],
  u: [[0.2, 0.2, 0.1], [0.5, 0.35, 0.3], [0.77, 0.3, 0.36], [1.02, 0.28, 0.36]],
  h: [[0.2, 0.2, 0.06], [0.5, 0.36, 0.26], [0.56, 0.6, 0.46], [0.4, 0.8, 0.6]],
};

function chains(pose) {
  const { f, n } = pose, t = cross(f, n);
  const put = ([a, b, c]) => add(add(add([0, 0, 0], t, a), f, b), n, c);
  const fingers = FINGERS.map((g, i) => {
    const kind = pose.fingers[i];
    if (kind === 'r') return { pts: RING.map(put), dorsal: add(f, n, -0.4) };
    const pair = !/^..o/.test(pose.fingers); // 검지·중지만 펴면 V자로 똑같이 벌린다
    const lean = 'oh'.includes(kind) ? (pose.spread === 2 ? (i === 0 ? 34 : -5) : pose.spread * (pair && kind === 'o' ? [13, -9, 0, -13] : [12, 0, -12, -20])[i]) : 0;
    const dir = unit(add(f.map((v) => v * Math.cos(lean * rad)), t, Math.sin(lean * rad)));
    let p = put([...g.at, 0]), a = 0; const pts = [p];
    BEND[kind].forEach((deg, k) => { a += deg; p = add(add(p, dir, g.len[k] * Math.cos(a * rad)), n, g.len[k] * Math.sin(a * rad)); pts.push(p); });
    return { pts, dorsal: add(dir.map((v) => v * Math.sin(a * rad)), n, -Math.cos(a * rad)) };
  });
  return { fingers, thumb: THUMB[pose.thumb].map(put), put };
}

const INK = '#2a2320', SKIN = '#f3c9a5', SHADE = '#e3ac84', NAIL = '#fdeee2', CUFF = '#d8432f';

export function drawHand(key, { size = 320, label = true } = {}) {
  const pose = POSES[key], { fingers, thumb, put } = chains(pose);
  // 손끝이 보는 사람을 향하면 겹쳐 보이므로 손바닥 쪽에서 비스듬히 본다. 주먹(ㅎ)은 정면이 더 분명하다.
  const turned = pose.f[2] && key !== 'ㅎ', yaw = turned ? 56 * rad : 0, tilt = turned ? 14 * rad : 0;
  const view = ([x, y, z]) => {
    const x1 = x * Math.cos(yaw) - z * Math.sin(yaw), z1 = x * Math.sin(yaw) + z * Math.cos(yaw);
    return [x1, y * Math.cos(tilt) - z1 * Math.sin(tilt), y * Math.sin(tilt) + z1 * Math.cos(tilt)];
  };
  // 상대를 가리키는 손은 팔이 화면 뒤로 숨으므로 사진처럼 아래에서 올라오게 그린다.
  const wrist = view(put([0, 0.15, 0]));
  const arm = (d) => key === 'ㅎ' ? [-0.12 - d * 0.25, -0.3 - d, -0.4] : turned ? [wrist[0] + d * 0.12, wrist[1] - 0.1 - d, wrist[2] - 0.5] : view(put([0, -d, 0]));
  const all = [...[...fingers.flatMap((x) => x.pts), ...thumb].map(view), arm(0.34)];
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), k = size / 2.76;
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const X = (p) => ((p[0] - cx) * k + size / 2).toFixed(1), Y = (p) => ((cy - p[1]) * k + size / 2).toFixed(1);
  const straight = (ps) => 'M' + ps.map((p) => `${X(p)} ${Y(p)}`).join('L');
  const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  const soft = (ps) => `M${X(ps[0])} ${Y(ps[0])}L${X(mid(ps[0], ps[1]))} ${Y(mid(ps[0], ps[1]))}` + ps.slice(1, -1).map((p, i) => `Q${X(p)} ${Y(p)} ${X(mid(p, ps[i + 2]))} ${Y(mid(p, ps[i + 2]))}`).join('') + `L${X(ps.at(-1))} ${Y(ps.at(-1))}`;
  const line = 0.036 * k;
  const limb = (d, r, fill = SKIN) => `<path d="${d}" stroke="${INK}" stroke-width="${(2 * r * k + line * 2).toFixed(1)}"/><path d="${d}" stroke="${fill}" stroke-width="${(2 * r * k).toFixed(1)}"/>`;
  const zed = (ps) => ps.reduce((s, p) => s + p[2], 0) / ps.length;
  const nail = (a, b, dorsal) => {
    const d = unit(add(b, a, -1)), up = view(dorsal), face = up[2] / Math.hypot(...up);
    if (face < 0.3) return '';
    const c = add(b, up, 0.03);
    return `<path d="${straight([add(c, d, -0.05), add(c, d, 0.03)])}" stroke="${NAIL}" stroke-width="${(0.115 * k * Math.min(1, face + 0.25)).toFixed(1)}"/>`;
  };
  const shapes = [];
  fingers.forEach(({ pts, dorsal }, i) => {
    const c = pts.map(view), r = FINGERS[i].r, kind = pose.fingers[i];
    if ('or'.includes(kind)) shapes.push([zed(c), limb(soft(c), r) + nail(c[2], c[3], dorsal)]);
    else [0, 1, 2].forEach((s) => shapes.push([zed(c.slice(s, s + 2)), limb(straight(c.slice(s, s + 2)), r, kind === 'c' && !s ? SHADE : SKIN) + (s === 2 ? nail(c[2], c[3], dorsal) : '')]));
  });
  const th = thumb.map(view);
  shapes.push([zed(th.slice(1)) + 0.02, limb(soft(th), 0.12) + `<path d="${straight([th[0], mid(th[0], th[1])])}" stroke="${SKIN}" stroke-width="${(0.24 * k + line * 2.2).toFixed(1)}"/>` + nail(th[2], th[3], pose.thumb === 'c' || pose.thumb === 'h' ? pose.n : pose.n.map((v) => -v))]);

  const palm = [[0.17, 0.06], [0.33, 0.45], [0.31, 0.93], [0.1, 0.98], [-0.11, 0.94], [-0.31, 0.84], [-0.32, 0.42], [-0.17, 0.06]].map(([a, b]) => view(put([a, b, 0])));
  const ring = palm.map((p, i) => [p, mid(p, palm[(i + 1) % palm.length])]);
  const round = `M${X(mid(palm.at(-1), palm[0]))} ${Y(mid(palm.at(-1), palm[0]))}` + ring.map(([p, m]) => `Q${X(p)} ${Y(p)} ${X(m)} ${Y(m)}`).join('') + 'Z';
  const pw = 0.24 * k;
  const sleeve = straight([arm(0.24), arm(4)]);
  const body = limb(straight([arm(0.3), view(put([0, 0.2, 0]))]), 0.2)
    + `<path d="${round}" fill="${INK}" stroke="${INK}" stroke-width="${(pw + line * 2).toFixed(1)}"/><path d="${round}" fill="${SKIN}" stroke="${SKIN}" stroke-width="${pw.toFixed(1)}"/>`
    + `<g stroke-linecap="butt"><path d="${straight([arm(0.2), arm(4)])}" stroke="${INK}" stroke-width="${(0.58 * k + line * 2).toFixed(1)}"/><path d="${sleeve}" stroke="${CUFF}" stroke-width="${(0.58 * k).toFixed(1)}"/></g>`;
  shapes.push([zed(palm), body]);
  shapes.sort((a, b) => a[0] - b[0]);
  return `<svg viewBox="0 0 ${size} ${size}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${label ? `role="img" aria-label="지문자 ${key} 손 모양"` : 'aria-hidden="true"'}>${shapes.map((s) => s[1]).join('')}</svg>`;
}
