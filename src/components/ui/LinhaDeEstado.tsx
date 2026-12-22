import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

/**
 * Uma linha inteira que se clica (44px): o sinal, o nome, o valor de agora e a
 * seta de "tem mais aqui". Para listas de estado dentro de um painel, onde um
 * link de texto à direita de cada linha era um alvo pequeno e repetido.
 */
export function LinhaDeEstado({
  sinal,
  rotulo,
  valor,
  detalhe,
  abre,
  onClick,
}: {
  sinal?: ReactNode;
  rotulo: string;
  /** O estado de agora, à direita, cortado quando não cabe (inteiro na dica). */
  valor?: string;
  /** Só para o leitor de tela: o que o clique faz, quando o nome e o valor não dizem. */
  detalhe?: string;
  /** O id da página que ela abre: na volta, o foco procura a linha por ele. */
  abre?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      data-abre={abre}
      onClick={onClick}
      title={valor}
      className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-1 text-left text-sm transition-colors duration-150 hover:bg-[var(--panel)] cursor-pointer"
    >
      {sinal && <span className="flex w-4.5 shrink-0 justify-center">{sinal}</span>}
      <span className="shrink-0 text-[var(--ink-hi)]">{rotulo}</span>
      {valor && (
        <span className="ml-auto min-w-0 truncate text-xs text-[var(--ink-lo)]">
          <span className="sr-only">: </span>
          {valor}
        </span>
      )}
      {detalhe && <span className="sr-only">. {detalhe}</span>}
      <ChevronRight size={16} aria-hidden="true" className={`shrink-0 text-[var(--ink-lo)] ${valor ? '' : 'ml-auto'}`} />
    </button>
  );
}
