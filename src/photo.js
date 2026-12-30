import { drawHand } from './hand.js';
import { place } from './match.js';

// 이름과 손 모양을 세로 사진 한 장으로 만든다. 글자 하나가 판 하나이고, 손이 작아지지 않게 길이를 늘린다.
export async function photo(name, memo = '') {
  const { hands, sign } = place(name), W = 1080, c = document.createElement('canvas'), g = c.getContext('2d');
  const big = '"Black Han Sans", sans-serif', small = '"Pretendard Variable", "Malgun Gothic", sans-serif';
  // 글꼴 서버가 막혀도 사진은 만들어야 한다. 3초만 기다린다.
  await Promise.race([new Promise((ok) => setTimeout(ok, 3000)), Promise.allSettled([document.fonts.load('80px "Black Han Sans"', sign), document.fonts.load('700 40px "Pretendard Variable"', sign)])]);
  const rows = [...new Set(hands.map((h) => h.at))].map((at) => hands.filter((h) => h.at === at)), n = rows.length, cols = n > 5 ? 2 : 1;
  // 두 단으로 나눌 때는 낱말 사이에서 나눈다. 한쪽이 너무 길어지면 가운데에서 나눈다.
  const half = Math.ceil(n / 2), starts = rows.map((_, i) => i).filter((i) => i && /\s/.test(sign.slice(rows[i - 1][0].at, rows[i][0].at)));
  const cut = cols === 1 ? n : starts.filter((i) => Math.max(i, n - i) <= half + 2).sort((a, b) => Math.abs(a - half) - Math.abs(b - half))[0] ?? half;
  const ph = cols === 1 ? 236 : 196, top = 290, cw = (W - 100 - (cols - 1) * 20) / cols, H = top + Math.max(cut, n - cut) * ph + (memo ? 190 : 110);
  Object.assign(c, { width: W, height: H });
  const box = (x, y, w, h, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill(); };
  const text = (s, x, y, font, fill, max) => { g.font = font; g.fillStyle = fill; g.fillText(s, x, y, max); };
  g.fillStyle = '#26292b'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
  box(50, 64, W - 100, 190, '#a37a00'); box(50, 50, W - 100, 190, '#ffc91f');
  let px = 130; g.font = `${px}px ${big}`; while (g.measureText(sign).width > W - 180) g.font = `${px -= 4}px ${big}`;
  text(sign, W / 2, 150, `${px}px ${big}`, '#1b1c1d');
  const image = (svg) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `data:image/svg+xml,${encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" '))}`; });
  for (const [i, list] of rows.entries()) {
    const right = i >= cut, x = 50 + (right ? cw + 20 : 0), y = top + (right ? i - cut : i) * ph, h = ph - 14, left = cols === 1 ? 190 : 104;
    const side = Math.min(h - 54, (cw - left - 12) / list.length), gap = (cw - left - side * list.length) / (list.length + 1);
    box(x, y, cw, h, '#f4f3ee'); box(x, y, left, h, '#ffc91f');
    text(list[0].ch, x + left / 2, y + h / 2, `${left * 0.68}px ${big}`, '#1b1c1d');
    for (const [j, one] of list.entries()) {
      const hx = x + left + gap + j * (side + gap), hy = y + (h - side - 48) / 2;
      g.drawImage(await image(drawHand(one.pose, { size: 300 })), hx, hy, side, side);
      text(one.slide ? `${one.jamo} 옮김` : one.pose, hx + side / 2, hy + side + 27, `800 ${one.slide ? 32 : 40}px ${small}`, '#1b1c1d', side);
    }
  }
  if (memo) text(`수어로는: ${memo}`, W / 2, H - 130, `700 38px ${small}`, '#ffc91f', W - 100);
  text(`손간판   마주 앉은 사람에게 보이는 오른손${hands.some((h) => 'ㅓㅕㅔㅖ'.includes(h.pose)) ? '(ㅓ, ㅕ, ㅔ, ㅖ는 옆모습)' : ''}   이름 출처 GenRank.com`, W / 2, H - 52, `500 28px ${small}`, '#c3c6bc', W - 100);
  return new Promise((ok, no) => c.toBlob((b) => b ? ok(b) : no(new Error('사진')), 'image/png'));
}
