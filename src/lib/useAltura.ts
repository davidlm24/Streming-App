import { useCallback, useRef, useState } from 'react';

/** A altura real de um elemento, medida de novo a cada mudança. */
export function useAltura(inicial: number) {
  const [altura, setAltura] = useState(inicial);
  const observador = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLDivElement | null) => {
    observador.current?.disconnect();
    observador.current = null;
    if (!el) return;
    const medir = () => setAltura(Math.ceil(el.getBoundingClientRect().height));
    observador.current = new ResizeObserver(medir);
    observador.current.observe(el);
    medir();
  }, []);
  return [altura, ref] as const;
}
