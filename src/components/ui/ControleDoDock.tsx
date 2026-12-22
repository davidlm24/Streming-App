import type { ReactNode } from 'react';

/**
 * O estado de um controle do dock (sistema v4). A cor nunca fala sozinha:
 * o ícone e a palavra embaixo mudam junto ("Microfone" vira "Mudo").
 *
 * - `neutro`: desligado, ou uma ação que não tem estado (Convidar).
 * - `ok`: entrada viva — o microfone e a câmera mandando sinal.
 * - `aviso`: o que pede atenção — o microfone mudo, o aparelho que não veio.
 * - `escolhido`: um recurso ligado (tela, guias, a oferta no programa).
 * - `gravando`: a gravação em curso, no carmim que é só do ar e da gravação.
 */
export type TomDoControle = 'neutro' | 'ok' | 'aviso' | 'escolhido' | 'gravando';

const LADRILHO: Record<TomDoControle, string> = {
  neutro: 'bg-[var(--fill)] text-[var(--ink-hi)] group-hover:bg-[var(--fill-2)]',
  ok: 'bg-[var(--ok-fill)] text-[var(--ok)]',
  aviso: 'bg-[var(--aviso-fill)] text-[var(--aviso)]',
  escolhido: 'bg-[var(--sel)] text-[var(--sel-ink)]',
  gravando: 'bg-[var(--color-sig)] text-[var(--color-n-100)]',
};

const PALAVRA: Record<TomDoControle, string> = {
  neutro: 'text-[var(--ink-lo)] group-hover:text-[var(--ink-hi)]',
  ok: 'text-[var(--ink-hi)]',
  aviso: 'text-[var(--aviso)]',
  escolhido: 'text-[var(--ink-hi)]',
  gravando: 'text-[var(--ink-hi)]',
};

/** O ponto sob o ladrilho, como no dock do macOS: aceso quando o controle está ligado. */
const PONTO: Record<TomDoControle, string> = {
  neutro: 'bg-transparent',
  ok: 'bg-[var(--ok)]',
  aviso: 'bg-[var(--aviso)]',
  escolhido: 'bg-[var(--sel-line)]',
  gravando: 'bg-[var(--color-sig-lift)]',
};

/**
 * Um controle do dock do estúdio: o ícone num ladrilho arredondado e a
 * palavra embaixo, sempre visível. O nome acessível é a palavra visível,
 * mais o `detalhe` só para o leitor de tela quando a palavra não basta. Numa
 * janela baixa (`compacto:`) o ladrilho achata e o ponto sai: a cor do
 * ladrilho, o ícone e a palavra já dizem o estado.
 */
export function ControleDoDock({
  rotulo,
  detalhe,
  icone,
  tom = 'neutro',
  pressionado,
  onClick,
  title,
  atalho,
  className = '',
  ladrilhoClassName = '',
}: {
  /** A palavra embaixo do ícone; muda com o estado. */
  rotulo: string;
  /** O resto da frase, só para o leitor de tela (por exemplo, "ver o que falta"). */
  detalhe?: string;
  icone: ReactNode;
  tom?: TomDoControle;
  /**
   * Para os controles de liga/desliga cuja palavra não muda (Tela, Guias);
   * omitido nas ações (Convidar) e quando a palavra já diz o estado (Mudo):
   * os dois juntos se desmentem no leitor de tela.
   */
  pressionado?: boolean;
  onClick: () => void;
  title?: string;
  /** A tecla que faz o mesmo, no formato de aria-keyshortcuts. */
  atalho?: string;
  className?: string;
  /** Para encostar o ladrilho num menu ao lado (o canto direito reto). */
  ladrilhoClassName?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressionado}
      title={title}
      aria-keyshortcuts={atalho}
      onClick={onClick}
      className={`group flex w-16 shrink-0 flex-col items-center gap-2.5 rounded-2xl pt-0.5 compacto:gap-0.5 compacto:rounded-xl text-xs font-medium outline-offset-2 cursor-pointer ${className}`}
    >
      <span
        className={`relative flex h-12 w-12 items-center justify-center rounded-2xl compacto:h-7 compacto:w-11 compacto:rounded-lg transition-colors duration-150 ${LADRILHO[tom]} ${ladrilhoClassName}`}
      >
        {icone}
        <span aria-hidden="true" className={`compacto:hidden absolute -bottom-2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full ${PONTO[tom]}`} />
      </span>
      <span className={`max-w-full truncate leading-4 transition-colors duration-150 ${PALAVRA[tom]}`}>
        {rotulo}
        {detalhe && <span className="sr-only">, {detalhe}</span>}
      </span>
    </button>
  );
}
