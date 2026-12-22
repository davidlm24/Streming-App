import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

interface BotaoDeIconeProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  /** Obrigatório: um botão só-ícone sem nome é mudo para leitor de tela. */
  rotulo: string;
  /**
   * `menor`: 32px num computador, para o cabeçalho de um painel estreito; no
   * celular, os mesmos 44px. `mini`: 28px, só onde não há toque (a linha do
   * rótulo de um monitor, que não existe abaixo de lg).
   */
  tamanho?: 'normal' | 'menor' | 'mini';
  children: ReactNode;
}

const TAMANHO = { normal: 'size-11', menor: 'size-11 lg:size-8', mini: 'size-7' };

/**
 * Botão só-ícone. O nome acessível é parte da assinatura, não um detalhe
 * lembrado depois — a auditoria achou 23 botões assim sem nome nenhum.
 * Alvo de 44px (size-11): é o que se toca no celular.
 */
export const BotaoDeIcone = forwardRef<HTMLButtonElement, BotaoDeIconeProps>(function BotaoDeIcone(
  { rotulo, tamanho = 'normal', children, className = '', type, ...resto },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      aria-label={rotulo}
      className={`inline-flex ${TAMANHO[tamanho]} shrink-0 items-center justify-center rounded-xl text-[var(--ink-hi)] transition-colors duration-150 hover:bg-[var(--fill-2)] cursor-pointer ${className}`}
      {...resto}
    >
      {children}
    </button>
  );
});
