// 손 모양은 국립국어원 한국수어사전의 수형 설명과 사진을 옮긴 것이다(ㅎ은 둘이 달라 사진을 따랐다). 사전의 1~5지 = 검지·중지·약지·소지·엄지.
// 좌표는 마주 본 사람 기준: x 오른쪽, y 위, z 보는 사람 쪽. f = 손끝 방향, n = 손바닥이 향하는 쪽.
const UP = [0, 1, 0], DOWN = [0, -1, 0], SIDE = [1, 0, 0], AWAY = [0, 0, 1];
const PALM = [0, 0, 1], BACK = [0, 0, -1];

// 설명 문장은 마주 앉아 오른손을 보는 사람에게 보이는 대로 적는다.
// 손가락 상태: o 폄, c 접음, h 반쯤 굽힘, k 갈고리, r 엄지와 맞댐 / 엄지: o 폄, h 반쯤 굽힘, c 접음, r 검지와 맞댐, u 주먹 위로 세움
const P = (f, n, fingers, thumb, spread, say, no) => ({ f, n, fingers, thumb, spread, say, no });
export const POSES = {
  ㄱ: P(DOWN, BACK, 'occc', 'o', 0, '엄지는 옆으로, 검지는 아래로. 손등이 보임', 19498),
  ㄴ: P(SIDE, BACK, 'occc', 'o', 0, '엄지는 위로, 검지는 오른쪽으로. 손등이 보임', 19661),
  ㄷ: P(SIDE, BACK, 'oocc', 'c', 1, '검지와 중지를 벌려 오른쪽으로. 손등이 보임', 19717),
  ㄹ: P(SIDE, BACK, 'oooc', 'c', 1, '검지, 중지, 약지를 벌려 오른쪽으로. 손등이 보임', 19799),
  ㅁ: P(UP, PALM, 'kkcc', 'c', 0, '검지와 중지만 세워 구부림. 손바닥이 보임', 19845),
  ㅂ: P(UP, PALM, 'oooo', 'c', 0, '엄지만 접고 네 손가락을 붙여 위로. 손바닥이 보임', 19941),
  ㅅ: P(DOWN, BACK, 'oocc', 'c', 1, '검지와 중지를 벌려 아래로. 손등이 보임', 20053),
  ㅇ: P(UP, PALM, 'rooo', 'r', 1, '엄지와 검지를 맞대 동그라미, 나머지 세 손가락은 폄. 손바닥이 보임', 20185),
  ㅈ: P(DOWN, BACK, 'oocc', 'o', 1, '엄지는 옆으로, 검지와 중지는 벌려 아래로. 손등이 보임', 20528),
  ㅊ: P(DOWN, BACK, 'oooc', 'o', 1, '엄지는 옆으로, 검지, 중지, 약지는 벌려 아래로. 손등이 보임', 20678),
  ㅋ: P(DOWN, BACK, 'hocc', 'o', 0, '엄지는 옆으로, 중지는 아래로, 검지는 반쯤 굽힘. 손등이 보임', 20715),
  ㅌ: P(SIDE, BACK, 'oooc', 'c', 2, '검지는 떼고 중지와 약지는 붙여 오른쪽으로. 손등이 보임', 20726),
  ㅍ: P(UP, PALM, 'hhhh', 'h', 1, '다섯 손가락을 모두 반쯤 굽힘. 손바닥이 보임', 20740),
  ㅎ: P(AWAY, SIDE, 'cccc', 'u', 0, '주먹을 쥐고 엄지만 위로. 손가락 마디가 보임', 20794),
  ㅏ: P(UP, PALM, 'occc', 'c', 0, '검지를 위로. 손바닥이 보임', 20186),
  ㅑ: P(UP, PALM, 'oocc', 'c', 1, '검지와 중지를 벌려 위로. 손바닥이 보임', 20224),
  ㅓ: P(AWAY, SIDE, 'occc', 'c', 0, '검지로 나를 가리킴. 옆에서 본 그림', 20236),
  ㅕ: P(AWAY, SIDE, 'oocc', 'c', 1, '검지와 중지를 벌려 나를 가리킴. 옆에서 본 그림', 20316),
  ㅗ: P(UP, BACK, 'occc', 'c', 0, '검지를 위로. 손등이 보임', 20336),
  ㅛ: P(UP, BACK, 'oocc', 'c', 1, '검지와 중지를 벌려 위로. 손등이 보임', 20352),
  ㅜ: P(DOWN, BACK, 'occc', 'c', 0, '검지를 아래로. 손등이 보임', 20355),
  ㅠ: P(DOWN, BACK, 'oocc', 'c', 0.6, '검지와 중지를 조금 벌려 아래로. 손등이 보임', 20364),
  ㅡ: P(SIDE, BACK, 'occc', 'c', 0, '검지를 눕혀 오른쪽으로. 손등이 보임', 20375),
  ㅣ: P(UP, PALM, 'ccco', 'c', 0, '소지만 위로. 손바닥이 보임', 20460),
  ㅐ: P(UP, PALM, 'occo', 'c', 0, '검지와 소지를 위로. 손바닥이 보임', 20223),
  ㅒ: P(UP, PALM, 'ooco', 'c', 1, '검지, 중지, 소지를 위로. 손바닥이 보임', 20235),
  ㅔ: P(AWAY, SIDE, 'occo', 'c', 0, '검지와 소지로 나를 가리킴. 옆에서 본 그림', 20291),
  ㅖ: P(AWAY, SIDE, 'ooco', 'c', 1, '검지, 중지, 소지로 나를 가리킴. 옆에서 본 그림', 20333),
  ㅚ: P(UP, BACK, 'occo', 'c', 0, '검지와 소지를 위로. 손등이 보임', 20348),
  ㅟ: P(DOWN, BACK, 'occo', 'c', 0, '검지와 소지를 아래로. 손등이 보임', 20363),
  ㅢ: P(SIDE, BACK, 'occo', 'c', 0, '검지와 소지를 눕혀 오른쪽으로. 손등이 보임', 20438),
};

const TWO_STEP = { ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ' };
const DOUBLE = { ㄲ: 'ㄱ', ㄸ: 'ㄷ', ㅃ: 'ㅂ', ㅆ: 'ㅅ', ㅉ: 'ㅈ' };
const CLUSTER = { ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];

// 이름을 손 모양 순서로 바꾼다. 한글이 아닌 글자는 건너뛰고 skipped로 돌려준다.
export function spell(name) {
  const steps = [], skipped = [];
  [...name.normalize('NFC')].forEach((ch, at) => {
    const code = ch.codePointAt(0) - 0xac00;
    if (code < 0 || code > 11171) { if (ch.trim()) skipped.push(ch); return; }
    const jamo = [CHO[Math.floor(code / 588)], JUNG[Math.floor((code % 588) / 28)], JONG[code % 28]].filter(Boolean);
    for (const j of jamo.flatMap((x) => [...(CLUSTER[x] ?? x)])) {
      for (const p of TWO_STEP[j] ?? DOUBLE[j] ?? j) steps.push({ at, ch, jamo: j, pose: p, slide: j in DOUBLE });
    }
  });
  return { steps, skipped };
}
