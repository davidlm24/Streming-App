import { useEffect, useRef } from 'react';
import { PwStreamLogo } from './PwStreamLogo';
import { Button } from './ui/Button';

/**
 * A pessoa entrou, mas o perfil não veio (o serviço caiu, a rede oscilou).
 * Antes o app mostrava o site público, como se ela não tivesse entrado, e
 * entrar de novo levava ao mesmo lugar, sem dizer por quê.
 */
export function ContaIndisponivel({
  tentando,
  tentativas,
  onTentarDeNovo,
  onSair,
}: {
  tentando: boolean;
  /** Quantas vezes a pessoa já tentou de novo sem conseguir. */
  tentativas: number;
  onTentarDeNovo: () => void;
  onSair: () => void;
}) {
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const tentarRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    tituloRef.current?.focus({ preventScroll: true });
  }, []);
  // O botão desabilita enquanto tenta, e o foco cairia no <body>
  useEffect(() => {
    if (!tentando && tentativas > 0) tentarRef.current?.focus();
  }, [tentando, tentativas]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[var(--bg)] px-6 text-center">
      <PwStreamLogo iconSize={28} textSize="sm" monocromatico />
      <h1 ref={tituloRef} tabIndex={-1} className="mt-8 text-balance text-2xl font-semibold tracking-tight text-[var(--ink-hi)]">
        Você entrou, mas não deu para abrir a sua conta agora
      </h1>
      <p className="mt-2 max-w-sm text-pretty text-sm text-[var(--ink-lo)]">
        Pode ser a sua conexão ou o nosso serviço. Nada da sua conta foi alterado.
      </p>
      <p role="status" className="mt-2 min-h-5 text-sm text-[var(--ink-hi)]">
        {!tentando && tentativas > 0 ? 'Ainda não deu. Espere um pouco e tente de novo.' : ''}
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <Button ref={tentarRef} loading={tentando} onClick={onTentarDeNovo}>
          Tentar de novo
        </Button>
        <Button variant="ghost" onClick={onSair}>
          Sair
        </Button>
      </div>
    </main>
  );
}
