/** 12345 → "12,345원" */
export function fmt(n: number): string {
  return `${n.toLocaleString('ko-KR')}원`;
}

/** ease-out cubic — 카운트업/진행 애니메이션 공용 */
export function easeOut(k: number): number {
  return 1 - Math.pow(1 - k, 3);
}
