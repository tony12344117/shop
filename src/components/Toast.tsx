import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

const TOAST_MS = 1800;

const ToastContext = createContext<(msg: string) => void>(() => {});

/** 어디서든 토스트를 띄운다. ToastProvider 아래에서만 동작. */
export function useToast(): (msg: string) => void {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState('');
  // key로 같은 메시지 연속 호출에도 등장 애니메이션이 다시 돈다
  const [key, setKey] = useState(0);
  const timer = useRef(0);

  const show = useCallback((m: string) => {
    clearTimeout(timer.current);
    setMsg(m);
    setKey(k => k + 1);
    timer.current = window.setTimeout(() => setMsg(''), TOAST_MS);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* role=status로 스크린리더에도 안내된다 */}
      <div aria-live="polite" role="status">
        {msg && (
          <div key={key} className="pm-toast">
            {msg}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
