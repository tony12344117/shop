import { lazy, Suspense, useCallback, useState } from 'react';
import { resolveProduct } from '@/data/pricing';
import { db } from '@/data/store';
import { useDB } from '@/hooks/useDB';
import { ToastProvider } from '@/components/Toast';
import { NavBar } from '@/components/NavBar';
import { Home } from '@/screens/Home';
import { Analyzing } from '@/screens/Analyzing';
import type { ProductId, Screen } from '@/types';

// 첫 화면(홈)만 즉시 로드하고 나머지는 필요할 때 가져온다
const Result = lazy(() => import('@/screens/Result').then(m => ({ default: m.Result })));
const Saved = lazy(() => import('@/screens/Saved').then(m => ({ default: m.Saved })));

export default function App() {
  const data = useDB();
  const [screen, setScreen] = useState<Screen>('home');
  const [productId, setProductId] = useState<ProductId>('airpods');

  const analyze = useCallback((link: string) => {
    setProductId(resolveProduct(link).id);
    setScreen('analyzing');
  }, []);

  const finishAnalysis = useCallback(() => {
    db.logAnalysis(productId);
    setScreen('result');
  }, [productId]);

  const goHome = useCallback(() => setScreen('home'), []);
  const goSaved = useCallback(() => setScreen('saved'), []);

  const showNav = screen === 'home' || screen === 'saved';

  return (
    <ToastProvider>
      <div className="pm-frame">
        <Suspense fallback={null}>
          {screen === 'home' && <Home onAnalyze={analyze} />}
          {screen === 'analyzing' && (
            <Analyzing productId={productId} onDone={finishAnalysis} onCancel={goHome} />
          )}
          {screen === 'result' && <Result productId={productId} onBack={goHome} />}
          {screen === 'saved' && <Saved onAnalyze={analyze} />}
        </Suspense>
        {showNav && (
          <NavBar screen={screen} savedCount={data.saved.length} onHome={goHome} onSaved={goSaved} />
        )}
      </div>
    </ToastProvider>
  );
}
