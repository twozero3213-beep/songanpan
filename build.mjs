// node build.mjs                        저장된 data/places.json으로 dist/를 만든다.
// node --env-file=<키 파일> build.mjs   GenRank API에서 새로 받아 저장한 다음 만든다.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { find, place, plain, together } from './src/match.js';

const GEN = 'https://www.genrank.com', ASK = { 'places-cafes': '카페', 'places-dining': '맛집' }, CHAIN = ['places-cafes', 'services-restaurant-brands'];

async function api(path) {
  const r = await fetch(`${GEN}/api/v2${path}`, { headers: { Authorization: `Bearer ${process.env.GENRANK_API_KEY}` }, signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`GenRank ${path.slice(0, 40)}: HTTP ${r.status}`);
  return r.json();
}

async function refresh() {
  const { regions } = await api('/regions?language=ko'), name = Object.fromEntries(regions.map((r) => [r.id, r.name_ko]));
  const slugs = regions.flatMap((r) => Object.keys(ASK).filter((k) => r.leaves.some((l) => l.key === k && l.published)).map((k) => `${k}--${r.slug}`));
  const got = [];
  for (let i = 0; i < slugs.length; i += 50) got.push(...(await api(`/questions/results?language=ko&slugs=${slugs.slice(i, i + 50)}`)).results);
  const out = regions.map((r) => ({ slug: r.slug, name: r.name_ko, group: name[r.parent_id] ?? r.name_ko, answers: 0, places: [] }));
  for (const q of got) {
    const [key, slug] = q.question.slug.split('--'), to = out.find((r) => r.slug === slug), { cells } = q.cells_4w;
    if (!to || !/ (카페|맛집) 추천해 줘$/.test(q.question.text)) throw new Error(`모르는 질문이라 저장하지 않습니다: ${q.question.slug}`);
    to.name = q.question.text.replace(/ (카페|맛집) 추천해 줘$/, '');
    if (!cells.every((c) => Number.isInteger(c.trials) && Number.isInteger(c.mentions))) throw new Error(`횟수가 숫자가 아니라 저장하지 않습니다: ${q.question.slug}`);
    const trials = {}, count = {};
    for (const c of cells) { trials[c.model_id] = Math.max(trials[c.model_id] ?? 0, c.trials); count[c.entity_id] = (count[c.entity_id] ?? 0) + c.mentions; }
    to.answers = Math.max(to.answers, Object.values(trials).reduce((a, b) => a + b, 0));
    // 한 번만 나온 이름은 AI가 잘못 말한 것일 수 있어 두 번 이상 나온 이름만 쓴다. 거리나 시장 이름은 가게가 아니라서 뺀다.
    for (const e of q.entities) if (count[e.id] > 1 && plain(e.name).length > 1 && !/(거리|골목|시장)$/.test(plain(e.name))) to.places.push([e.name, e.slug, key, count[e.id]]);
  }
  // 지역 답에는 체인점이 드물다. 어디서나 말할 수 있는 이름이라 전국 순위의 카페와 외식 브랜드를 모든 지역에 더한다.
  const chains = [];
  for (const k of CHAIN) for (const e of (await api(`/categories/${k}/rankings?language=ko`)).rankings) if (plain(e.name).length > 1 && !chains.some((c) => plain(c[0]) === plain(e.name))) chains.push([e.name, e.slug, k, e.rank]);
  if (!chains.every((c) => Number.isInteger(c[3]))) throw new Error('순위가 숫자가 아니라 저장하지 않습니다.');
  const ok = out.filter((r) => r.places.length > 9), from = got[0].cells_4w.from_week, week = got[0].week_start;
  // 일부만 온 답이 잘 되던 화면을 지우지 않게, 지난 자료보다 크게 줄었으면 멈춘다.
  const size = (list) => list.reduce((n, r) => n + r.places.length, 0), old = existsSync('data/places.json') ? JSON.parse(readFileSync('data/places.json', 'utf8')).regions : [];
  if (ok.length < Math.max(50, old.length * 0.9) || size(ok) < size(old) * 0.8 || chains.length < 30) throw new Error(`받은 자료가 모자라(지역 ${ok.length}곳, 이름 ${size(ok)}개, 전국 이름 ${chains.length}개) 저장하지 않습니다.`);
  if (![from, week].every((d) => /^\d{4}-\d\d-\d\d$/.test(d)) || !ok.every((r) => /^[a-z0-9-]+$/.test(r.slug))) throw new Error('날짜나 지역 주소의 모양이 달라 저장하지 않습니다.');
  ok.forEach((r) => r.places.sort((a, b) => b[3] - a[3]));
  mkdirSync('data', { recursive: true });
  writeFileSync('data/places.json', JSON.stringify({ from, week, chains, regions: ok }).replaceAll('],["', '],\n["').replaceAll('{"slug"', '\n{"slug"') + '\n');
}

if (process.env.GENRANK_API_KEY) await refresh();
const data = JSON.parse(readFileSync('data/places.json', 'utf8')), page = readFileSync('template.html', 'utf8');
const SITE = process.env.SITE_URL?.replace(/\/$/, '') ?? '';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const day = (s) => { const [y, m, d] = s.split('-').map(Number); return `${y}년 ${m}월 ${d}일`; };

// 앞의 세 손만 맞게 눌렀을 때 첫 후보로 나오는 이름과, 앞의 세 손이 똑같아 더 봐야 하는 이름들.
function first3(r) {
  const mine = [...new Map(r.places.map((p) => place(p[0], { count: p[3] })).map((p) => [p.key, p])).values()], list = together(mine, data.chains.map((c) => place(c[0], { count: 0 }))), same = {};
  const three = (p) => p.hands.slice(0, 3).map((h) => h.pose), hit = mine.filter((p) => find(three(p), list)[0].key === p.key).length;
  for (const p of mine) (same[three(p)] ??= []).push(p.sign);
  return { all: mine.length, hit, same: Object.values(same).filter((x) => x.length > 1).slice(0, 3) };
}
const facts = new Map(data.regions.map((r) => [r, first3(r)])), sum = [...facts.values()].reduce((a, b) => ({ all: a.all + b.all, hit: a.hit + b.hit }));
const groups = Object.entries(Object.groupBy(data.regions, (r) => r.group)).sort((a, b) => b[1].length - a[1].length);

const row = ([name, slug, , n], text, says) => `<li><a class="name" href="?n=${encodeURIComponent(name)}">${esc(name)}</a><i>${place(name).hands.slice(0, 3).map((h) => h.pose).join(' ')}</i><a class="count" data-count="${text.includes('/') ? n : 0}" href="${GEN}/ko-kr/e/${encodeURIComponent(slug)}" aria-label="${esc(name)}, ${esc(says)}, GenRank에서 보기">${esc(text)}</a></li>`;

function write(dir, root, r) {
  const { all, hit, same } = facts.get(r), home = !dir;
  const vars = {
    title: home ? '손간판: 친구가 지문자로 말한 가게 찾기' : `${esc(r.name)}에서 친구가 지문자로 말한 카페·맛집 찾기 | 손간판`,
    desc: `농인 친구가 지문자로 말한 가게 이름을 다시 보고도 놓쳤을 때, 알아본 손만 순서대로 누르면 ${esc(r.name)} 카페와 맛집 ${all}곳과 전국 체인점에서 찾아 줍니다.`,
    root, region: esc(r.name), all, hit, chains: data.chains.length,
    same: same.length ? `<p>앞의 세 손이 똑같아서 뒤까지 봐야 하는 이름도 있습니다. ${same.map((x) => '<br>' + esc(x.slice(0, 3).join(', ')) + (x.length > 3 ? ` 등 ${x.length}곳` : '')).join('')}</p>` : '',
    canonical: SITE && `<link rel="canonical" href="${SITE}/${dir}"><meta property="og:url" content="${SITE}/${dir}"><meta property="og:image" content="${SITE}/og.png"><meta name="twitter:card" content="summary_large_image">`,
    total: sum.all.toLocaleString('ko-KR'), regions: data.regions.length, others: data.regions.length - 1, part: Math.round(sum.hit / sum.all * 100), from: day(data.from), week: day(data.week),
    pick: groups.map(([g, list]) => `<optgroup label="${esc(g)}">${list.map((x) => `<option value="${x.slug}"${x === r ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join(''),
    links: groups.map(([g, list]) => `<p><b>${esc(g)}</b> ${list.filter((x) => x !== r).map((x) => `<a href="${root}r/${x.slug}/">${esc(x.name)}</a>`).join(' ')}</p>`).join('\n'),
    lists: Object.entries(ASK).map(([key, label]) => {
      const rows = r.places.filter((p) => p[2] === key).map((p) => row(p, `${p[3]}/${r.answers}`, `AI 답 ${r.answers}개 가운데 ${p[3]}개`));
      return rows.length ? `<h3>${esc(r.name)} ${label} <a href="${GEN}/ko-kr/q/${key}--${r.slug}">GenRank에서 AI 답 보기</a></h3>\n<ul>${rows.slice(0, 10).join('\n')}</ul>${rows.length > 10 ? `\n<details><summary>${label} ${rows.length - 10}곳 더 보기</summary><ul>${rows.slice(10).join('\n')}</ul></details>` : ''}` : '';
    }).join('\n'),
    national: data.chains.map((c) => row(c, `${c[3]}위`, `전국 ${c[2] === 'places-cafes' ? '카페' : '외식 브랜드'} ${c[3]}위`)).join('\n'),
  };
  mkdirSync(`dist/${dir}`, { recursive: true });
  writeFileSync(`dist/${dir}index.html`, page.replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in vars)) throw new Error(`빈칸 ${k}`); return vars[k]; }));
}

for (const { slug } of data.regions) if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`지역 주소로 쓸 수 없는 값: ${slug}`);
rmSync('dist', { recursive: true, force: true });
write('', '', data.regions.find((r) => r.slug === 'seoul-jongno') ?? data.regions[0]);
for (const r of data.regions) write(`r/${r.slug}/`, '../../', r);
cpSync('src', 'dist/src', { recursive: true });
cpSync('static', 'dist', { recursive: true });
if (SITE) {
  const urls = ['', ...data.regions.map((r) => `r/${r.slug}/`)].map((p) => `<url><loc>${SITE}/${p}</loc><lastmod>${data.week}</lastmod></url>`);
  writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>\n`);
}
console.log(`${data.from}~${data.week} 자료, 지역 ${data.regions.length}곳, 이름 ${sum.all}개, 전국 이름 ${data.chains.length}개, 앞의 세 손으로 첫 후보에 나오는 이름 ${(sum.hit / sum.all * 100).toFixed(1)}%`);
