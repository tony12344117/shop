import { useEffect, useRef, useState } from 'react';

/**
 * durationMs 동안 0→100 진행률. 완료 후 doneDelayMs 뒤 onDone 호출.
 * prefers-reduced-motion이면 duration을 1/4로 줄인다 (플로우 자체는 유지).
 */
export function useProgress(durationMs: number, doneDelayMs: number, onDone: () => void): number {
  const [pct, setPct] = useState(0);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dur = reduced ? durationMs / 4 : durationMs;
    let raf = 0;
    let timer = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      setPct(Math.round(k * 100));
      if (k < 1) raf = requestAnimationFrame(tick);
      else timer = window.setTimeout(() => onDoneRef.current(), doneDelayMs);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); clearTimeout(timer); };
  }, [durationMs, doneDelayMs]);

  return pct;
}
