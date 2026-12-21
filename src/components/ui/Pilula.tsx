import type { ReactNode } from 'react';

export type TomDaPilula = 'neutro' | 'ok' | 'aviso' | 'erro' | 'escolhido';

const TOM: Record<TomDaPilula, string> = {
  neutro: 'bg-[var(--fill)] text-[var(--ink)]',
  ok: 'bg-[var(--ok-fill)] text-[var(--ok)]',
  aviso: 'bg-[var(--aviso-fill)] text-[var(--aviso)]',
  erro: 'bg-[var(--sig-fill)] text-[var(--sig-texto)]',
  escolhido: 'bg-[var(--sel)] text-[var(--sel-ink)]',
};

const FORMA =
  'inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-medium';

/**
 * A situação de algo, em pílula (sistema v4): um sinal e uma palavra sobre
 * o tom do estado. A cor nunca fala sozinha — o sinal (● ◐ ▲ ✕ ■ ○) e a
 * palavra dizem o mesmo para quem não distingue a cor.
 *
 * Com `onClick` vira botão (por exemplo, a situação do plano leva a Plano e
 * cobrança); o alvo de toque cresce a 44px sem crescer a pílula.
 */
export function Pilula({
  tom = 'neutro',
  sinal,
  children,
  onClick,
  rotulo,
}: {
  tom?: TomDaPilula;
  /** O sinal da situação; decorativo para leitores de tela, que leem a palavra. */
  sinal?: string;
  children: ReactNode;
  onClick?: () => void;
  /** Nome acessível do botão; deve começar pelo texto visível. */
  rotulo?: string;
}) {
  const conteudo = (
    <>
      {sinal && <span aria-hidden="true">{sinal}</span>}
      {children}
    </>
  );
  if (!onClick) return <span className={`${FORMA} ${TOM[tom]}`}>{conteudo}</span>;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={rotulo}
      className={`${FORMA} ${TOM[tom]} relative cursor-pointer transition-[filter] duration-150 hover:brightness-110 after:absolute after:inset-x-0 after:-inset-y-2 after:content-['']`}
    >
      {conteudo}
    </button>
  );
}
