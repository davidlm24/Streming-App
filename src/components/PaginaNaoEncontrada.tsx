import { useEffect, useRef } from 'react';
import { telaDoEndereco } from '../lib/enderecos';
import { PwStreamLogo } from './PwStreamLogo';
import { Button } from './ui/Button';

/**
 * Os endereços que o app conhece: os das telas (lib/enderecos) e a sala do
 * convidado. Qualquer outro mostrava o início sem dizer nada, e quem
 * digitou errado não tinha como saber que o link estava quebrado.
 */
export function enderecoConhecido(caminho: string): boolean {
  return telaDoEndereco(caminho) !== null || /^\/sala\/[^/]+(\/[^/]+)?\/*$/.test(caminho);
}

/**
 * A página de endereço que não existe. O servidor ainda responde 200 (ele
 * devolve o app para qualquer caminho); o aviso vive aqui, no app.
 */
export function PaginaNaoEncontrada() {
  const tituloRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    tituloRef.current?.focus({ preventScroll: true });
  }, []);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[var(--bg)] px-6 text-center">
      <PwStreamLogo iconSize={28} textSize="sm" monocromatico />
      <h1 ref={tituloRef} tabIndex={-1} className="mt-8 text-2xl font-semibold tracking-tight text-[var(--ink-hi)]">
        Esta página não existe
      </h1>
      <p className="mt-2 max-w-sm text-pretty text-sm text-[var(--ink-lo)]">
        O endereço pode estar escrito errado ou ter mudado.
      </p>
      <Button className="mt-6" onClick={() => window.location.assign('/')}>
        Ir para o início
      </Button>
    </main>
  );
}
