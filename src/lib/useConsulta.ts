import { useEffect, useState } from 'react';

/** Se a janela casa com uma consulta de mídia, relido quando a resposta muda. */
export function useConsulta(consulta: string): boolean {
  const [casa, setCasa] = useState(() => typeof window !== 'undefined' && window.matchMedia(consulta).matches);
  useEffect(() => {
    const m = window.matchMedia(consulta);
    const mudar = () => setCasa(m.matches);
    mudar();
    m.addEventListener('change', mudar);
    return () => m.removeEventListener('change', mudar);
  }, [consulta]);
  return casa;
}

// Em rem, como os pontos de quebra do Tailwind: com a letra do navegador maior, os
// dois mudam juntos. Em px, a coluna Pessoas sumia do CSS e a aba dela, do React.
/** Telas largas (lg): o estúdio em três colunas. Abaixo, uma coluna que rola. */
export const TELA_LARGA = '(min-width: 64rem)';
/** Monitores grandes: as pessoas e a ferramenta cabem abertas ao mesmo tempo. */
export const MONITOR_GRANDE = '(min-width: 100rem)';
/** Fora do celular (sm): daqui para cima dá para começar uma live. */
export const FORA_DO_CELULAR = '(min-width: 40rem)';
/** Janelas baixas, como as de um notebook com zoom. */
export const COMPACTO = '(min-width: 40rem) and (max-height: 920px)';
/** O sistema pede menos transparência: o estúdio troca o vidro pelo sólido. */
export const MENOS_TRANSPARENCIA = '(prefers-reduced-transparency: reduce)';
/** O sistema pede mais contraste: idem. */
export const MAIS_CONTRASTE = '(prefers-contrast: more)';
