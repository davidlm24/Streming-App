import type { ReactNode } from 'react';

/**
 * Um destino da navegação principal: ícone em cima, rótulo embaixo (sistema
 * v4). Serve ao trilho da esquerda no computador e à barra de abas do
 * celular, que mostram os mesmos destinos com a mesma forma.
 *
 * O destino atual sobe para --fill-2 com tinta alta e leva
 * aria-current="page". O rótulo é sempre visível: um trilho só de ícones
 * obrigaria a adivinhar o que é cada um.
 */
export function ItemDaNavegacao({
  icone,
  rotulo,
  atual,
  onClick,
}: {
  icone: ReactNode;
  rotulo: string;
  atual: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={atual ? 'page' : undefined}
      className={`flex min-h-14 w-full flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs font-medium transition-colors duration-150 cursor-pointer ${
        atual
          ? 'bg-[var(--fill-2)] text-[var(--ink-hi)]'
          : 'text-[var(--ink-lo)] hover:bg-[var(--fill)] hover:text-[var(--ink-hi)]'
      }`}
    >
      <span aria-hidden="true" className="flex">{icone}</span>
      <span>{rotulo}</span>
    </button>
  );
}
