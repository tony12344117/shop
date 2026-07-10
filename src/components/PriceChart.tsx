import { useMemo, useRef, useState, type PointerEvent } from 'react';
import type { HistoryStats } from '@/data/pricing';
import { fmt } from '@/lib/format';

// SVG 내부 좌표계 — width:100%로 스케일되며 비율만 유지된다
const W = 320;
const H = 120;
const PAD_X = 10;
const PAD_TOP = 16;
const PAD_BOTTOM = 22;

interface PriceChartProps {
  stats: HistoryStats;
}

/**
 * 30일 가격 추이 라인 차트.
 * 단일 시리즈(범례 불필요) · 2px 라인 · 최저가/오늘만 직접 라벨 · 터치/호버 툴팁.
 */
export function PriceChart({ stats }: PriceChartProps) {
  const { points, min30, max30 } = stats;
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const geom = useMemo(() => {
    const span = Math.max(1, max30 - min30);
    const x = (i: number) => PAD_X + (i / (points.length - 1)) * (W - PAD_X * 2);
    // 위쪽이 비싼 가격 — min이 바닥 근처, max가 천장 근처로 매핑된다
    const y = (price: number) => PAD_TOP + (1 - (price - min30) / span) * (H - PAD_TOP - PAD_BOTTOM);
    const coords = points.map((p, i) => ({ cx: x(i), cy: y(p.price) }));
    const line = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.cx.toFixed(1)},${c.cy.toFixed(1)}`).join('');
    const area = `${line}L${coords[coords.length - 1]!.cx.toFixed(1)},${H - PAD_BOTTOM}L${PAD_X},${H - PAD_BOTTOM}Z`;
    const minIdx = points.findIndex(p => p.price === min30);
    return { coords, line, area, minIdx };
  }, [points, min30, max30]);

  const todayIdx = points.length - 1;
  const today = geom.coords[todayIdx]!;
  const minPt = geom.coords[geom.minIdx]!;

  const onPointer = (e: PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const xRatio = (e.clientX - rect.left) / rect.width;
    const i = Math.round(xRatio * (points.length - 1));
    setHover(Math.max(0, Math.min(points.length - 1, i)));
  };

  const hovered = hover !== null ? points[hover] : null;
  const hoveredCoord = hover !== null ? geom.coords[hover] : null;

  return (
    <div className="pm-chart-wrap">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="pm-chart"
        role="img"
        aria-label={`최근 30일 가격 추이. 최저 ${fmt(min30)}, 최고 ${fmt(max30)}, 오늘 ${fmt(stats.today)}.`}
        onPointerMove={onPointer}
        onPointerDown={onPointer}
        onPointerLeave={() => setHover(null)}
      >
        {/* 은은한 그리드 2줄 */}
        <line x1={PAD_X} x2={W - PAD_X} y1={PAD_TOP} y2={PAD_TOP} stroke="#F2F4F6" strokeWidth="1" />
        <line x1={PAD_X} x2={W - PAD_X} y1={(PAD_TOP + H - PAD_BOTTOM) / 2} y2={(PAD_TOP + H - PAD_BOTTOM) / 2} stroke="#F2F4F6" strokeWidth="1" />

        <path d={geom.area} fill="#3182F6" opacity="0.07" />
        <path d={geom.line} fill="none" stroke="#3182F6" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

        {/* 호버 크로스헤어 */}
        {hoveredCoord && (
          <>
            <line x1={hoveredCoord.cx} x2={hoveredCoord.cx} y1={PAD_TOP - 4} y2={H - PAD_BOTTOM} stroke="#B0B8C1" strokeWidth="1" strokeDasharray="3 3" />
            <circle cx={hoveredCoord.cx} cy={hoveredCoord.cy} r="4.5" fill="#3182F6" stroke="#FFFFFF" strokeWidth="2" />
          </>
        )}

        {/* 최저가 마커 (오늘과 겹치면 오늘 마커가 대신한다) */}
        {geom.minIdx !== todayIdx && (
          <circle cx={minPt.cx} cy={minPt.cy} r="4" fill="#FFFFFF" stroke="#8B95A1" strokeWidth="2" />
        )}
        {/* 오늘 마커 */}
        <circle cx={today.cx} cy={today.cy} r="4.5" fill="#3182F6" stroke="#FFFFFF" strokeWidth="2" />

        {/* 직접 라벨: 최저가·오늘만. 오른쪽 1/3에선 점 왼쪽에 붙여 오늘 마커와 겹치지 않게 한다 */}
        {geom.minIdx !== todayIdx && (
          <text
            x={minPt.cx > W * 0.66 ? minPt.cx - 10 : Math.max(minPt.cx, 34)}
            y={Math.min(minPt.cy + 16, H - PAD_BOTTOM - 2)}
            textAnchor={minPt.cx > W * 0.66 ? 'end' : 'middle'}
            fontSize="10" fill="#8B95A1" fontWeight="600"
            stroke="#FFFFFF" strokeWidth="3" paintOrder="stroke"
          >
            최저 {fmt(min30)}
          </text>
        )}
        <text x={W - PAD_X} y={PAD_TOP - 5} textAnchor="end" fontSize="10" fill="#3182F6" fontWeight="700">
          오늘 {fmt(stats.today)}
        </text>

        {/* x축 라벨 */}
        <text x={PAD_X} y={H - 6} fontSize="10" fill="#B0B8C1">30일 전</text>
        <text x={W - PAD_X} y={H - 6} textAnchor="end" fontSize="10" fill="#B0B8C1">오늘</text>
      </svg>

      {hovered && hoveredCoord && (
        <div
          className="pm-chart-tip"
          style={{ left: `${(hoveredCoord.cx / W) * 100}%` }}
        >
          {hovered.day === 0 ? '오늘' : `${hovered.day}일 전`} · {fmt(hovered.price)}
        </div>
      )}
    </div>
  );
}
