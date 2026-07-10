import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { buildManualProduct, resolveProduct } from '@/data/pricing';
import { fetchLiveProduct, parseProductUrl } from '@/data/live';
import { db } from '@/data/store';
import { useDB } from '@/hooks/useDB';
import { ToastProvider } from '@/components/Toast';
import { NavBar } from '@/components/NavBar';
import { Home } from '@/screens/Home';
import { Analyzing } from '@/screens/Analyzing';
import { LookupFailed } from '@/screens/LookupFailed';
import type { ProductInfo, Screen } from '@/types';

// 첫 화면(홈)만 즉시 로드하고 나머지는 필요할 때 가져온다
const Result = lazy(() => import('@/screens/Result').then(m => ({ default: m.Result })));
const Saved = lazy(() => import('@/screens/Saved').then(m => ({ default: m.Saved })));

export default function App() {
  const data = useDB();
  const [screen, setScreen] = useState<Screen>('home');
  const [link, setLink] = useState('');
  // 분석이 확정된 상품 — 실시간 조회 중에는 null이었다가 응답으로 채워진다
  const [product, setProduct] = useState<ProductInfo | null>(null);
  // 실시간 조회 실패 — 엉뚱한 상품으로 대체하지 않고 실패 화면으로 보낸다
  const [lookupFailed, setLookupFailed] = useState(false);
  const [progressDone, setProgressDone] = useState(false);
  // 취소 후 늦게 도착한 조회 응답이 다음 분석을 덮어쓰지 않게 하는 토큰
  const requestSeq = useRef(0);

  /** 링크 입력 → 분석 시작. URL이면 실시간 조회, 아니면 데모 해석 */
  const analyze = useCallback((raw: string) => {
    const seq = ++requestSeq.current;
    setLink(raw);
    setProgressDone(false);
    setLookupFailed(false);
    setScreen('analyzing');

    const url = parseProductUrl(raw);
    if (!url) {
      setProduct(resolveProduct(raw));
      return;
    }
    setProduct(null);
    void fetchLiveProduct(url).then(live => {
      if (requestSeq.current !== seq) return; // 취소되었거나 새 분석이 시작됨
      if (live) setProduct(live);
      else setLookupFailed(true);
    });
  }, []);

  /** 목록에서 다시 분석 — live 상품은 원본 링크로 재조회, 데모/직접입력은 스냅샷 그대로 */
  const reanalyze = useCallback((p: ProductInfo) => {
    if (p.live && p.url) {
      analyze(p.url);
      return;
    }
    ++requestSeq.current;
    setProgressDone(false);
    setLookupFailed(false);
    setProduct(p);
    setScreen('analyzing');
  }, [analyze]);

  // 진행 애니메이션과 실시간 조회가 모두 끝나면 결과(또는 실패 화면)로 전환
  useEffect(() => {
    if (screen !== 'analyzing' || !progressDone) return;
    if (product) {
      db.logAnalysis(product);
      setScreen('result');
    } else if (lookupFailed) {
      setScreen('failed');
    }
  }, [screen, progressDone, product, lookupFailed]);

  /** 실패 화면: 직접 입력한 실제 가격으로 분석 */
  const manualAnalyze = useCallback((name: string, price: number) => {
    const p = buildManualProduct(parseProductUrl(link), name, price);
    setProduct(p);
    db.logAnalysis(p);
    setScreen('result');
  }, [link]);

  /** 실패 화면: 예시 상품으로 체험 */
  const demoFallback = useCallback(() => {
    const p = resolveProduct(link);
    setProduct(p);
    db.logAnalysis(p);
    setScreen('result');
  }, [link]);

  const goHome = useCallback(() => {
    ++requestSeq.current; // 진행 중인 조회 무효화
    setScreen('home');
  }, []);
  const goSaved = useCallback(() => setScreen('saved'), []);
  const onProgressDone = useCallback(() => setProgressDone(true), []);
  const retry = useCallback(() => analyze(link), [analyze, link]);

  const showNav = screen === 'home' || screen === 'saved';

  return (
    <ToastProvider>
      <div className="pm-frame">
        <Suspense fallback={null}>
          {screen === 'home' && <Home onAnalyze={analyze} onOpen={reanalyze} />}
          {screen === 'analyzing' && (
            <Analyzing product={product} link={link} onDone={onProgressDone} onCancel={goHome} />
          )}
          {screen === 'failed' && (
            <LookupFailed link={link} onManual={manualAnalyze} onDemo={demoFallback} onRetry={retry} onCancel={goHome} />
          )}
          {screen === 'result' && product && <Result product={product} onBack={goHome} />}
          {screen === 'saved' && <Saved onOpen={reanalyze} />}
        </Suspense>
        {showNav && (
          <NavBar screen={screen} savedCount={data.saved.length} onHome={goHome} onSaved={goSaved} />
        )}
      </div>
    </ToastProvider>
  );
}
