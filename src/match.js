import { POSES, spell } from './jamo.js';

// 간판에 보일 이름. 괄호 안 설명만 뺀다. 숫자와 영문은 보여 주되 손 모양에서는 건너뛴다.
export const shown = (name) => name.normalize('NFC').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim() || name;
// 손 모양으로 나타낼 수 있는 부분. 한글만 남긴다.
export const plain = (name) => shown(name).replace(/[^가-힣]/g, '');

export const place = (name, more = {}) => ({ name, sign: shown(name), key: shown(name).replace(/[^0-9a-z가-힣]/gi, '').toLowerCase(), hands: spell(shown(name)).steps, ...more });

// 처음 읽는 사람이 바꿔 보기 쉬운 손. 편 손가락과 방향이 같은 짝(ㅏ와 ㅗ, ㄱ과 ㅜ)과, 사진에서 비슷해 보이는 짝.
const CLOSE = ['ㄷㅌ', 'ㄷㄹ', 'ㄱㅋ', 'ㅈㅋ', 'ㅈㅊ', 'ㅁㅍ', 'ㅓㅔ', 'ㅕㅖ', 'ㅐㅒ'];
export const alike = (a, b) => a !== b && (POSES[a].f === POSES[b].f && POSES[a].fingers === POSES[b].fingers || CLOSE.includes(a + b) || CLOSE.includes(b + a));

const differ = (a, b) => a === b ? 0 : alike(a, b) ? 0.5 : 1.6;

// 본 손들이 이름의 손 순서에 얼마나 맞는지 잰다. 놓친 손은 조금, 잘못 보거나 더 누른 손은 많이 깎는다.
export function fit(seen, hands) {
  let row = hands.map((h, j) => ({ cost: differ(seen[0], h.pose) + (!j ? 0 : hands[j - 1].at !== h.at ? 0.3 : 0.7), hit: [j] }));
  for (const pose of seen.slice(1)) {
    let before = { cost: Infinity, hit: [] };
    const last = row;
    row = hands.map((h, j) => {
      if (j) { before = { ...before, cost: before.cost + 0.15 }; if (last[j - 1].cost <= before.cost) before = last[j - 1]; }
      // 이름을 다 맞춘 뒤에 남는 손은 '커피', '본점'처럼 목록에 빠진 뒷말일 수 있어 조금만 깎는다.
      const whole = j === hands.length - 1 && j > 3 && last[j].hit.length === hands.length;
      const cost = before.cost + differ(pose, h.pose), extra = last[j].cost + (whole ? 0.25 : 1.4);
      return cost <= extra ? { cost, hit: [...before.hit, j] } : { cost: extra, hit: last[j].hit };
    });
  }
  return row.reduce((a, b) => b.cost < a.cost ? b : a, { cost: Infinity, hit: [] });
}

// 지역 가게에 전국 이름을 더한다. 그 지역 지점이 이미 있으면(스타벅스 종로점) 전국 이름은 뺀다.
export const together = (local, chains) => [...local, ...chains.filter((c) => !local.some((p) => p.key.startsWith(c.key)))];

export function find(seen, places) {
  const had = new Set(); // 카페와 맛집 답에 함께 나온 곳은 하나로 묶는다.
  return !seen.length ? [] : places.map((p) => ({ ...p, ...fit(seen, p.hands) })).filter((p) => p.cost < Infinity)
    .sort((a, b) => a.cost - b.cost || b.count - a.count).filter((p) => !had.has(p.key) && had.add(p.key));
}

// 목록에 없는 가게를 말했을 수도 있다. 이름의 첫 손부터 거의 그대로 맞고 다음 후보와 차이가 날 때만 '하나'라고 하고,
// 네 손부터는 손마다 어긋난 정도가 크면 목록에 없다고 본다. 기준값은 test.mjs로 재서 골랐다.
export function judge(seen, got) {
  const [a, b] = got, n = seen.length;
  if (!a || a.cost > n * (n < 4 ? 0.6 : 0.3)) return 'none';
  return (n > 3 || n === a.hands.length) && a.hit[0] === 0 && a.cost <= (n < 5 ? 0.3 : 0.6) && (!b || b.cost - a.cost >= 0.45) ? 'one' : 'near';
}
