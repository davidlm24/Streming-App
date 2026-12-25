import { forwardRef, type HTMLAttributes } from 'react';

interface PlacaProps extends HTMLAttributes<HTMLSpanElement> {
  /**
   * `no-ar` só enquanto um canal recebe a live: é o único preenchimento carmim
   * do estúdio, com a moldura. `perda` é a live que caiu; `aviso`, o que pede
   * cuidado e não parou nada.
   */
  tom: 'no-ar' | 'perda' | 'aviso';
}

/**
 * A placa do sistema v6: um sinal. Lê-se, não se aperta, então não tem
 * `onClick` de botão nem estado de ponteiro. O que ela diz vai em palavras; a
 * cor e o glifo só repetem. A aparência mora em `.placa` no index.css.
 *
 * O `role="status"` fica com quem usa: no "No ar" ele vai só na palavra, para o
 * relógio ao lado não ser lido a cada segundo.
 */
export const Placa = forwardRef<HTMLSpanElement, PlacaProps>(function Placa({ tom, className = '', ...resto }, ref) {
  return <span ref={ref} className={`placa placa--${tom} ${className}`.trim()} {...resto} />;
});
