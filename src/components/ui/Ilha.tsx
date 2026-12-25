import { forwardRef, type HTMLAttributes } from 'react';

interface IlhaProps extends HTMLAttributes<HTMLDivElement> {
  /** De que lado da ilha está o palco. É ali que ela é mais fina e o filete, mais claro. */
  luz?: 'cima' | 'direita' | 'esquerda';
}

/**
 * A ilha do sistema v6: um painel fixo do estúdio (as pessoas, a mesa sob o
 * programa, as ferramentas).
 *
 * A aparência mora em `.ilha` no index.css, como a do `Button`: sólida por
 * padrão, vidro fumê quando a raiz do documento traz `data-material="vidro"`.
 * Uma `<section>` ou um `<aside>` podem usar a classe direto.
 *
 * A ilha e o vidro não rolam: o filete de 1px mora dentro deles e subiria junto
 * com o conteúdo. A rolagem vai num elemento filho, com 4px de respiro em volta
 * das teclas que guardar: é o que o anel de foco e a tecla apertada ocupam.
 */
export const Ilha = forwardRef<HTMLDivElement, IlhaProps>(function Ilha({ luz = 'cima', className = '', ...resto }, ref) {
  return <div ref={ref} className={`ilha ilha--luz-${luz} ${className}`.trim()} {...resto} />;
});
