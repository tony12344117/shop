import { useEffect, useState } from 'react';
import { easeOut } from '@/lib/format';

/**
 * 0 → target 카운트업. prefers-reduced-motion이면 즉시 target을 반환한다.
 * delay(ms) 뒤에 시작한다.
 */
export function useCountUp(target: number, duration = 1100, delay = 0): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(target);
      return;
    }
    let raf = 0;
    let t0 = 0;
    const tick = (t: number) => {
      if (!t0) t0 = t;
      const k = Math.min(1, (t - t0) / duration);
      setValue(Math.round(target * easeOut(k)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    const timer = setTimeout(() => { raf = requestAnimationFrame(tick); }, delay);
    return () => { clearTimeout(timer); cancelAnimationFrame(raf); };
  }, [target, duration, delay]);

  return value;
}
