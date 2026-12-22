import type { ReactNode } from 'react';

/**
 * O estado de um controle da barra do palco. A cor nunca fala sozinha: o
 * ícone e a palavra embaixo mudam junto ("Microfone" vira "Mudo", "Tela" vira
 * "Tela ligada").
 *
 * - `neutro`: desligado, ou uma ação que não tem estado.
 * - `ok`: entrada viva — o microfone, a câmera e a tela mandando sinal.
 * - `aviso`: o que pede atenção — o microfone mudo, o aparelho que não veio.
 */
export type TomDoControle = 'neutro' | 'ok' | 'aviso';

const LADRILHO: Record<TomDoControle, string> = {
  neutro: 'bg-[var(--panel)] text-[var(--ink)] hover:bg-[var(--tecla)] hover:text-[var(--ink-hi)]',
  ok: 'bg-[var(--panel)] text-[var(--ink-hi)] hover:bg-[var(--tecla)]',
  aviso: 'bg-[var(--aviso-fill)] text-[var(--aviso)] hover:brightness-110',
};

const ICONE: Record<TomDoControle, string> = { neutro: '', ok: 'text-[var(--ok)]', aviso: '' };

/**
 * Um controle da barra do palco (estúdio v5): um ladrilho cheio, com o ícone
 * em cima e a palavra embaixo, sempre à vista. O nome acessível é a palavra
 * visível, mais o `detalhe` só para o leitor de tela quando ela não basta.
 */
export function ControleDoDock({
  rotulo,
  detalhe,
  icone,
  tom = 'neutro',
  onClick,
  title,
  atalho,
  className = '',
}: {
  /** A palavra embaixo do ícone; muda com o estado. */
  rotulo: string;
  /** O resto da frase, só para o leitor de tela (por exemplo, "ver o que falta"). */
  detalhe?: string;
  icone: ReactNode;
  tom?: TomDoControle;
  onClick: () => void;
  title?: string;
  /** A tecla que faz o mesmo, no formato de aria-keyshortcuts. */
  atalho?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-keyshortcuts={atalho}
      onClick={onClick}
      className={`flex h-17 min-w-0 shrink-0 flex-col items-center gap-1.5 whitespace-nowrap rounded-xl px-1 pt-3 text-xs font-medium leading-4 transition-colors duration-150 cursor-pointer max-sm:h-15 max-sm:gap-1 max-sm:pt-2 ${LADRILHO[tom]} ${className}`}
    >
      {/* Fora do nome: o tempo da gravação, aqui dentro, o mudaria a cada segundo */}
      <span aria-hidden="true" className={`flex h-[1.375rem] items-center gap-1 ${ICONE[tom]}`}>
        {icone}
      </span>
      {/* No celular, "Sem microfone" quebra em duas linhas; cortado, "Sem m…" não dizia o quê */}
      <span className="max-w-full truncate max-sm:whitespace-normal max-sm:leading-3.5">
        {rotulo}
        {detalhe && <span className="sr-only">, {detalhe}</span>}
      </span>
    </button>
  );
}
