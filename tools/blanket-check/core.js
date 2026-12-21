// 이불 맞나? 판정 코어 — 침대 규격과 이불 규격을 cm로 대조한다.
// 규격 근거(2026-12-20 교차 확인):
// - 침대(매트리스): 싱글 100×200, 슈퍼싱글 110×200, 더블 140×200, 퀸 150×200은
//   브랜드 간 거의 동일. 킹은 160~167×200~207.5, 라지킹은 170~180×200~207.5로 갈린다.
//   (시몬스·에이스·씰리·템퍼·삼분의일·지누스 공식 규격 대조표 등 공개 출처)
// - 이불: 국가 규격이 없어 브랜드마다 다르다. 커버형 통용값은 싱글 150×200,
//   슈퍼싱글 160×210, 더블 180×220, 퀸 200×230, 킹 220×240이고,
//   차렵이불은 슈퍼싱글 150×200, 퀸/킹 겸용 200×220처럼 한 단계 작게 나오는 경우가 많다.
//   같은 SS 표기라도 150×200과 160×210이 공존하므로 프리셋은 "대표값"이며 실측 cm 입력이 최종 기준이다.

export const BEDS = [
  { id: 'single', label: '싱글 (S)', width: 100, length: 200, note: '브랜드에 따라 폭 90~100cm인 경우도 있어요.' },
  { id: 'super-single', label: '슈퍼싱글 (SS)', width: 110, length: 200, note: '일부 브랜드는 120×200으로 나와요.' },
  { id: 'double', label: '더블 (D)', width: 140, length: 200, note: '135×200으로 나오는 경우도 있어요.' },
  { id: 'queen', label: '퀸 (Q)', width: 150, length: 200, note: '브랜드 간 차이가 거의 없는 규격이에요.' },
  { id: 'king', label: '킹 (K)', width: 160, length: 200, note: '브랜드마다 160~167cm 폭, 길이 207.5cm까지 갈려요. 실측을 넣어 보세요.' },
  { id: 'large-king', label: '라지킹 (LK)', width: 180, length: 200, note: '브랜드마다 170~180cm 폭, 길이 207.5cm까지 갈려요. 실측을 넣어 보세요.' },
];

export const BLANKETS = [
  { id: 's-cover', label: '싱글 (S) 커버형 대표값', width: 150, length: 200 },
  { id: 'ss-quilt', label: '슈퍼싱글 (SS) 차렵 대표값', width: 150, length: 200 },
  { id: 'ss-cover', label: '슈퍼싱글 (SS) 커버형 대표값', width: 160, length: 210 },
  { id: 'd-cover', label: '더블 (D) 커버형 대표값', width: 180, length: 220 },
  { id: 'qk-quilt', label: '퀸/킹 겸용 (Q/K) 차렵 대표값', width: 200, length: 220 },
  { id: 'q-cover', label: '퀸 (Q) 커버형 대표값', width: 200, length: 230 },
  { id: 'k-cover', label: '킹 (K) 커버형 대표값', width: 220, length: 240 },
];

// 판정 기준(스펙 2026-12-20): 양쪽 드롭 20cm 이상 넉넉함, 10~20cm 딱 맞음, 10cm 미만 짧음.
// 시중 차렵이불이 매트리스보다 가로 30~50cm 넓게 나오는 통용 범위와도 맞아떨어진다
// (양쪽 드롭 15~25cm 구간). 드롭이 음수면 이불이 침대보다 좁다.
export function judge(bedWidth, bedLength, blanketWidth, blanketLength) {
  for (const [name, v] of [['침대 폭', bedWidth], ['침대 길이', bedLength], ['이불 폭', blanketWidth], ['이불 길이', blanketLength]]) {
    if (!Number.isFinite(v) || v < 50 || v > 300) {
      throw new RangeError(`${name}은(는) 50~300cm 사이 숫자로 넣어 주세요.`);
    }
  }
  const dropEach = (blanketWidth - bedWidth) / 2; // 한쪽으로 덮이는 길이
  const footExtra = blanketLength - bedLength; // 머리쪽을 맞췄을 때 발쪽으로 남는 길이
  let level, label;
  if (dropEach < 0) { level = 'narrower'; label = '침대보다 좁아요'; }
  else if (dropEach < 10) { level = 'short'; label = '짧아요'; }
  else if (dropEach < 20) { level = 'fit'; label = '딱 맞아요'; }
  else { level = 'roomy'; label = '넉넉해요'; }
  // 폭이 맞아도 길이가 침대보다 짧으면 넉넉/딱 맞음으로 판정하지 않는다 (agy 검수 2026-12-20)
  if (footExtra < 0 && (level === 'roomy' || level === 'fit')) { level = 'short'; label = '폭은 맞지만 길이가 짧아요'; }
  return { dropEach, footExtra, level, label };
}

// 이 침대에 맞는 이불 폭 범위: 양쪽 드롭 15~25cm (매트리스보다 30~50cm 넓은 통용 범위)
export function recommendedWidth(bedWidth) {
  if (!Number.isFinite(bedWidth) || bedWidth < 50 || bedWidth > 300) {
    throw new RangeError('침대 폭은 50~300cm 사이 숫자로 넣어 주세요.');
  }
  return { min: bedWidth + 30, max: bedWidth + 50 };
}

// 자주 틀리는 조합 (헷갈림 경계 표) — 침대 id × 이불 id
export const CONFUSING = [
  ['super-single', 's-cover'],
  ['super-single', 'ss-quilt'],
  ['super-single', 'ss-cover'],
  ['queen', 'd-cover'],
  ['queen', 'qk-quilt'],
  ['king', 'qk-quilt'],
  ['king', 'k-cover'],
  ['single', 'ss-quilt'],
];

export function bedById(id) { return BEDS.find(b => b.id === id) || null; }
export function blanketById(id) { return BLANKETS.find(b => b.id === id) || null; }
