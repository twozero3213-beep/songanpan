import { POSES } from './jamo.js';
import { drawHand } from './hand.js';
import { find, judge, place, together } from './match.js';
import { photo } from './photo.js';

const $ = (id) => document.getElementById(id), region = document.body.dataset.region;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const every = [...document.querySelectorAll('.paper li')].filter((li) => li.querySelector('.count')).map((li) => {
  const link = li.querySelector('.count');
  return place(li.querySelector('.name').textContent, { count: +link.dataset.count, url: link.href, told: link.textContent });
});
const places = together(every.filter((p) => p.count), every.filter((p) => !p.count));

// 기억 장치를 막아 둔 브라우저에서도 찾기는 되어야 한다.
const memory = {
  get() { try { const v = JSON.parse(localStorage.getItem('배운 수어')); return v && typeof v === 'object' ? v : {}; } catch { return {}; } },
  set(all) { try { localStorage.setItem('배운 수어', JSON.stringify(all)); return true; } catch { return false; } },
};

// 처음에는 가장 많이 나온 이름을 띄엄띄엄 본 것으로 채워 쓰는 법을 보여 준다.
let seen = [], sample = true, now = null;
const denied = new Set(); // 친구가 아니라고 한 이름
const first = places.filter((p) => p.hands.length > 5).sort((a, b) => b.count - a.count)[0];
if (first) seen = [0, 2, 4].map((i) => first.hands[i].pose); else sample = false;

function letters(p, all) {
  const lit = new Set((p.hit ?? []).map((i) => p.hands[i].at));
  let i = 0; // 낱말 가운데서 줄이 바뀌지 않게 낱말마다 묶는다.
  return p.sign.split(' ').map((w) => { const box = el('span', { className: 'word' }, ...[...w].map((c, j) => el('span', { className: all || lit.has(i + j) ? 'on' : '', textContent: c }))); i += w.length + 1; return box; });
}
// 간판 크기는 그대로 두고 글자를 줄여 넣는다. 간판이 커지면 아래 손 자판이 밀려 잘못 누르게 된다.
function size(box, name) {
  const words = name.split(' ').map((w) => w.length), W = box.clientWidth - 30, H = box.clientHeight - 16;
  let s = Math.min(92, Math.floor(H / 1.4));
  for (; s > 14; s -= 2) {
    let lines = 1, x = 0;
    for (const n of words) { if (x && x + (n + 0.26) * s > W) { lines++; x = 0; } x += (n + 0.26) * s; }
    if (Math.max(...words) * s <= W && lines * s * 1.1 <= H) break;
  }
  box.style.fontSize = `${s}px`;
}

const GROUPS = [['손을 세움', (p) => p.f[1] > 0 || p === POSES['ㅎ']], ['손을 아래로 늘어뜨림', (p) => p.f[1] < 0], ['손을 옆으로 눕힘', (p) => p.f[0]], ['나를 가리킴 (옆에서 본 그림)', (p) => p.f[2] && p !== POSES['ㅎ']]];
$('keys').replaceChildren(...GROUPS.map(([title, of]) => el('fieldset', {}, el('legend', { textContent: title }), el('div', {}, ...Object.keys(POSES).filter((k) => of(POSES[k])).map((k) => {
  const b = el('button', { type: 'button', innerHTML: drawHand(k, { size: 120, label: false }) }, el('b', { textContent: k }));
  b.dataset.k = k; b.setAttribute('aria-label', `${k}, ${POSES[k].say}`); return b;
})))));

function show() {
  const got = find(seen, places.filter((p) => !denied.has(p.key))), is = judge(seen, got), sure = !sample && is === 'one', top = is === 'none' ? null : got[0];
  now = top;
  $('sign').disabled = !top;
  $('sign').className = `sign${sure ? ' sure' : ''}`;
  $('sign').replaceChildren(...(top ? letters(top) : [el('span', { textContent: seen.length ? '못 찾았어요' : '손간판' })]));
  size($('sign'), top ? top.sign : '못 찾았어요');
  $('heard').textContent = top && !sample ? `${top.sign}. ` : '';
  $('say').lastChild.textContent = sample ? '예시입니다. 손을 누르면 새로 시작합니다.'
    : !seen.length ? '알아본 손을 순서대로 누르세요.'
    : !top ? (seen.length > 3 ? '목록에 없거나 손을 잘못 본 것 같습니다. 다시 물어보세요.' : '맞는 이름이 없습니다. 마지막 손을 지워 보세요.')
    : sure ? '이 이름과 가장 잘 맞습니다. 맞는지 물어보세요.' : '가장 비슷한 이름입니다. 손을 더 눌러 보세요.';
  // 못 찾았을 때도 그나마 가까운 이름을 내놓아 막다른 길이 되지 않게 한다.
  $('others').replaceChildren(...(!top && got.length ? [el('span', { textContent: '비슷한 이름' })] : []), ...(sure ? [top] : top ? got.slice(1, 5) : got.slice(0, 3)).map((p) => {
    const b = el('button', { type: 'button' }, ...(sure ? ['친구에게 보여 주기'] : letters(p))); b.className = sure ? 'show' : ''; b.onclick = () => open(p); return b;
  }));
  $('seen').replaceChildren(...seen.map((k) => el('li', { innerHTML: drawHand(k, { size: 80, label: false }) }, el('b', { textContent: k }))));
  $('undo').hidden = $('clear').hidden = sample || !seen.length;
  $('seen').scrollLeft = $('seen').scrollWidth;
  // 이어질 수 없는 손은 흐리게 해서 다음 손을 고르기 쉽게 한다.
  document.querySelectorAll('#keys button').forEach((b) => b.classList.toggle('far', !sample && !!top && !got.some((p) => p.hands.slice(p.hit.at(-1) + 1).some((h) => h.pose === b.dataset.k))));
}
$('keys').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (sample) { sample = false; seen = []; } seen.push(b.dataset.k); show(); };
$('undo').onclick = () => { sample = false; seen.pop(); show(); };
$('clear').onclick = () => { sample = false; seen = []; denied.clear(); show(); };
$('sign').onclick = () => now && open(now);
addEventListener('resize', show);
// 화살표로 고르는 중에 화면이 바뀌면 다음 지역으로 갈 수 없다. 자판으로 고르면 이동 단추를 보여 준다.
let typed = false;
const go = () => { location.href = `${document.body.dataset.root}r/${$('region').value}/`; };
$('region').onpointerdown = () => { typed = false; };
$('region').onkeydown = (e) => { typed = true; if (e.key === 'Enter' && !$('go').hidden) go(); };
$('region').onchange = () => { if (typed) $('go').hidden = false; else go(); };
$('go').onclick = go;
addEventListener('pageshow', () => { $('region').value = [...$('region').options].find((o) => o.defaultSelected).value; $('go').hidden = true; });

let shown = null;
function open(p) {
  shown = p;
  $('board-name').replaceChildren(...letters(p, true));
  $('map').href = `https://map.kakao.com/link/search/${encodeURIComponent(p.url ? `${region} ${p.name}` : p.name)}`;
  $('count').hidden = !p.url; $('skip').hidden = !/[0-9a-z]/i.test(p.sign);
  if (p.url) { const [c, all] = p.told.split('/'); $('count').firstElementChild.textContent = all ? `최근 네 주 AI 답 ${all}개 가운데 ${c}개에 나온 이름입니다.` : `전국 순위 ${p.told}에 오른 이름입니다.`; $('count').lastElementChild.href = p.url; }
  $('how').value = memory.get()[p.name] ?? ''; $('how-to').textContent = $('told').textContent = $('noted').textContent = $('own-say').textContent = '';
  $('plates').replaceChildren(...[...new Set(p.hands.map((h) => h.at))].map((at) => {
    const hands = p.hands.filter((h) => h.at === at);
    return el('div', {}, el('b', { textContent: hands[0].ch }), ...hands.map((h) => {
      const b = el('button', { type: 'button', innerHTML: drawHand(h.pose, { size: 120, label: false }) }, el('i', { textContent: h.slide ? `${h.jamo} 옮기기` : h.pose }));
      b.setAttribute('aria-label', `${h.jamo} 손 모양 설명`);
      b.onclick = () => { b.parentElement.after($('how-to')); $('how-to').textContent = `${h.jamo}: ${POSES[h.pose].say}.${h.slide ? ' 그 모양 그대로 왼쪽으로 한 번 옮깁니다.' : ''}`; };
      return b;
    }));
  }));
  if (!$('board').open) $('board').showModal();
  size($('board-name'), p.sign); $('board').scrollTop = 0; history.replaceState(null, '', `?n=${encodeURIComponent(p.name)}`);
}
$('close').onclick = () => $('board').close();
$('no').onclick = () => {
  $('board').close(); if (sample || !seen.length) return;
  denied.add(shown.key); show(); $('say').lastChild.textContent = '그 이름은 뺐습니다. 다시 물어보고 손을 더 누르세요.';
};
$('board').onclose = () => history.replaceState(null, '', location.pathname);
// 창 안쪽 여백을 누르거나 글자를 끌다 밖에서 놓았을 때 쓰던 글이 사라지지 않게, 창 밖에서 누르기 시작했을 때만 닫는다.
let out = false;
$('board').onpointerdown = (e) => { const r = $('board').getBoundingClientRect(); out = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
$('board').onclick = (e) => { if (out && e.target === $('board')) $('board').close(); };

function learned() {
  const all = Object.entries(memory.get()); $('learned').hidden = !all.length;
  $('learned').querySelector('ul').replaceChildren(...all.map(([n, how]) => el('li', {}, el('a', { href: `?n=${encodeURIComponent(n)}`, className: 'name', textContent: n }), el('span', { textContent: how }))));
}
$('memo').onsubmit = (e) => {
  e.preventDefault(); const all = memory.get(), how = $('how').value.trim();
  if (how) all[shown.name] = how; else delete all[shown.name];
  $('noted').textContent = memory.set(all) ? (how ? '이 기기에 적어 두었습니다. 첫 화면 아래에서 다시 볼 수 있습니다.' : '적어 둔 것을 지웠습니다.') : '이 브라우저에서는 적어 둘 수 없습니다. 사진으로 저장해 두세요.';
  learned();
};
$('save').onclick = async () => {
  try {
    const url = URL.createObjectURL(await photo(shown.name, $('how').value.trim()));
    el('a', { href: url, download: `손간판 ${shown.sign}.png` }).click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
    $('told').textContent = '사진을 내려받습니다. 파일이 보이지 않으면 이 화면을 캡처해 두세요.';
  } catch { $('told').textContent = '사진을 만들지 못했습니다. 이 화면을 캡처해 두세요.'; }
};
$('send').onclick = async () => {
  const text = `우리 ${shown.sign}에서 만나요.`, url = $('map').href; // 받는 친구에게는 손 모양이 아니라 위치가 필요하다.
  try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); $('told').textContent = '주소를 복사했습니다. 대화방에 붙여 넣으세요.'; } }
  catch (e) { if (e.name !== 'AbortError') $('told').textContent = '보내지 못했습니다. 지도에서 직접 보내 주세요.'; }
};

// 목록의 이름과 직접 넣은 이름은 같은 화면에서 연다.
function openNamed(raw) {
  const n = [...raw.normalize('NFC').trim()].slice(0, 40).join(''), known = every.find((p) => p.name === n) ?? place(n);
  if (known.hands.length) open(known); else { $('own-say').textContent = `‘${n}’에는 한글이 없어 손 모양으로 바꾸지 못했습니다. 소리 나는 대로 한글로 넣어 보세요.`; $('own').scrollIntoView({ block: 'center' }); }
}
document.querySelector('.paper').addEventListener('click', (e) => { const a = e.target.closest('a.name'); if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); openNamed(a.textContent); } });
$('own').form.onsubmit = (e) => { e.preventDefault(); openNamed($('own').value); };

show(); learned(); document.fonts.ready.then(show);
const asked = new URLSearchParams(location.search).get('n');
if (asked) openNamed(asked);
