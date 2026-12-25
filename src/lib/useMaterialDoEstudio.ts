import { useLayoutEffect } from 'react';
import { materialDoEstudio } from './materialDoEstudio';
import type { CompositorDoPrograma } from './palco/compositor';
import { MAIS_CONTRASTE, MENOS_TRANSPARENCIA, TELA_LARGA, useConsulta } from './useConsulta';

/**
 * Diz ao CSS, por `data-material` no <html>, se o estúdio é de vidro ou sólido.
 *
 * No <html>, e não na raiz do estúdio: os avisos e as perguntas abrem fora
 * dela. Num efeito de layout, para o material já estar certo no primeiro quadro
 * que a pessoa vê.
 *
 * A perda de quadros NÃO é estado do React: ela chega quando falta tempo ao
 * programa, e renderizar o estúdio inteiro nessa hora tiraria mais. O atributo
 * muda direto, e a resposta é lida do compositor toda vez que ele é aplicado,
 * sem cópia aqui: quando o Suspense esconde o estúdio, o React desfaz este
 * efeito e o compositor segue julgando. O que mudar nesse meio tempo não chega
 * pelo aviso, e uma cópia voltaria com o vidro numa máquina que já perde quadros.
 */
export function useMaterialDoEstudio(compositor: CompositorDoPrograma) {
  const telaLarga = useConsulta(TELA_LARGA);
  const menosTransparencia = useConsulta(MENOS_TRANSPARENCIA);
  const maisContraste = useConsulta(MAIS_CONTRASTE);

  useLayoutEffect(() => {
    const raiz = document.documentElement;
    const aplicar = () => {
      raiz.dataset.material = materialDoEstudio({ telaLarga, menosTransparencia, maisContraste, perdendoQuadros: compositor.sobCarga });
    };
    aplicar();
    compositor.aoMudarCarga(aplicar);
    return () => {
      compositor.aoMudarCarga(null);
      delete raiz.dataset.material;
    };
  }, [compositor, telaLarga, menosTransparencia, maisContraste]);
}
