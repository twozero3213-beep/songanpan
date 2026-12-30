import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spell, POSES } from './src/jamo.js';
import { drawHand } from './src/hand.js';
import { alike, find, judge, place, plain, shown, together } from './src/match.js';

const seq = (s) => spell(s).steps.map((x) => x.pose).join('');
assert.equal(seq('성심당'), 'ㅅㅓㅇㅅㅣㅁㄷㅏㅇ');
assert.equal(seq('쿠팡'), 'ㅋㅜㅍㅏㅇ');
assert.equal(seq('닭과 왕'), 'ㄷㅏㄹㄱㄱㅗㅏㅇㅗㅏㅇ');
assert.ok(spell('뚜').steps[0].slide);
assert.equal(shown('롤러커피(ROLLER COFFEE) 2호점'), '롤러커피 2호점');
assert.equal(plain('롤러커피(ROLLER COFFEE) 2호점'), '롤러커피호점');
assert.equal(place('송정3대국밥').hands.at(-1).at, 5);
for (const k in POSES) assert.ok(!/NaN|undefined/.test(drawHand(k)), k);
assert.ok(alike('ㅏ', 'ㅗ') && alike('ㄹ', 'ㅌ') && !alike('ㅏ', 'ㅓ'));

const few = ['어니언 안국점', '온천집', '이문설농탕', '이로'].map((n) => place(n, { count: 1 })), say = (s) => judge([...s], find([...s], few));
assert.equal(find([...'ㅇㄴㄱ'], few)[0].name, '어니언 안국점');
assert.equal(find([...'ㅊㅈ'], few)[0].name, '온천집');
assert.equal(find([...'ㅊㅈ'], [...few, ...few]).filter((p) => p.name === '온천집').length, 1);
assert.deepEqual(find([], few), []);
assert.equal(find([...'ㅇㅗㄴㅋㅊㅓㄴㅈㅣㅂ'], few)[0].name, '온천집'); // 하나 더 누른 손이 있어도 찾는다
assert.deepEqual(together([place('스타벅스 종로점')], [place('스타벅스'), place('이디야')]).map((p) => p.name), ['스타벅스 종로점', '이디야']);
assert.deepEqual([say('ㅇㅗㄴㅊ'), say('ㅇㅣㄹㅗ'), say('ㅇㄴ'), say('ㅋㅋㅋ'), say('ㅂㅐㄱㄷㅏㅂ'), say('ㅇㅗㄴㅊㅓㄴㅈㅣㅂㅈㅣㅂㅈㅣㅂ')], ['one', 'one', 'near', 'none', 'none', 'near']); // 마지막은 이름 뒤에 뒷말이 붙은 경우

// 실제 이름으로 흉내 내기. 이름 앞부분에서 n손만 띄엄띄엄 보고, 닮은 손은 다섯에 하나꼴로 바꿔 본다.
// '밖'은 다른 지역의 가게를 말한 경우라 '하나'라고 하면 틀린 것이다.
const { regions, chains } = JSON.parse(readFileSync('data/places.json', 'utf8'));
let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, any = (a) => a[Math.floor(rnd() * a.length)];
const lists = regions.map((g) => together(g.places.map(([name, , , count]) => place(name, { count })), chains.map(([name]) => place(name, { count: 0 })))), pc = (a, b) => `${(a / b * 100).toFixed(0)}%`;
for (const way of ['띄엄띄엄', '앞에서부터']) for (const n of [3, 4, 5, 6]) {
  const c = { all: 0, top: 0, five: 0, wrong: 0, lost: 0, off: 0, offOne: 0, offNone: 0 };
  while (c.all < 500 || c.off < 500) {
    const list = any(lists), out = c.all >= 500, p = any(out ? any(lists) : list);
    if (p.hands.length < n + 2 || (out && list.some((x) => x.key === p.key))) continue;
    const pick = p.hands.map((_, i) => i).slice(0, way === '앞에서부터' ? n : n * 2).sort(() => rnd() - 0.5).slice(0, n).sort((a, b) => a - b);
    const seen = pick.map((i) => { const like = Object.keys(POSES).filter((k) => alike(k, p.hands[i].pose)); return like.length && rnd() < 0.2 ? any(like) : p.hands[i].pose; });
    const got = find(seen, list), is = judge(seen, got);
    if (out) { c.off++; c.offOne += is === 'one'; c.offNone += is === 'none'; continue; }
    c.all++; c.top += got[0].key === p.key; c.five += got.slice(0, 5).some((x) => x.key === p.key); c.wrong += is === 'one' && got[0].key !== p.key; c.lost += is === 'none';
  }
  console.log(`${way} ${n}손: 첫 후보 ${pc(c.top, c.all)}, 다섯 후보 안 ${pc(c.five, c.all)}, 틀린 간판이 켜짐 ${pc(c.wrong, c.all)}, 있는데 없다고 함 ${pc(c.lost, c.all)} | 목록에 없는 가게: 간판이 켜짐 ${pc(c.offOne, c.off)}, 없다고 알림 ${pc(c.offNone, c.off)}`);
  if (n > 4) assert.ok(c.five / c.all > 0.9 && c.wrong / c.all < 0.05 && c.offOne / c.off < 0.1);
}
const seoul = lists[regions.findIndex((g) => g.slug === 'seoul-jongno')], ask = (name) => { const seen = place(name).hands.map((h) => h.pose), got = find(seen, seoul); return [got[0].name, judge(seen, got) !== 'none']; };
for (const [full, listed] of [['투썸플레이스', '투썸'], ['이디야커피', '이디야'], ['할리스커피', '할리스'], ['메가커피', '메가커피']]) assert.deepEqual(ask(full), [listed, true]);
console.log('통과');
