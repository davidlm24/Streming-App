import { useEffect, useState } from 'react';

/**
 * O relógio da tela: relê a cada minuto e quando a aba volta, para a próxima
 * live e a contagem dela ("Começa em 2 h") não ficarem velhas. O painel e a
 * página de webinars leem a mesma hora.
 */
export function useAgora(): number {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const atualizar = () => setAgora(Date.now());
    const id = window.setInterval(atualizar, 60_000);
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') atualizar();
    };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, []);
  return agora;
}
