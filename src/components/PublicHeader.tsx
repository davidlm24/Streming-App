import { Menu as IconeDoMenu } from 'lucide-react';
import { PwStreamLogo } from './PwStreamLogo';
import { AcaoDeTexto } from './ui/AcaoDeTexto';
import { Button } from './ui/Button';
import { Menu } from './ui/Menu';
import { PularParaOConteudo } from './ui/PularParaOConteudo';

export type VisaoPublica = 'landing' | 'login' | 'register';

/** As seções do início que o cabeçalho alcança. */
export type SecaoDoInicio = 'produto' | 'recursos' | 'planos';

const SECOES: { id: SecaoDoInicio; rotulo: string }[] = [
  { id: 'produto', rotulo: 'Produto' },
  { id: 'recursos', rotulo: 'Recursos' },
  { id: 'planos', rotulo: 'Planos' },
];

interface PublicHeaderProps {
  /** A tela aberta: a ação que leva a ela sai do cabeçalho. */
  atual: VisaoPublica;
  onNavegar: (visao: VisaoPublica) => void;
  /** Leva a uma seção do início (de qualquer tela pública). */
  onSecao: (secao: SecaoDoInicio) => void;
}

/**
 * Cabeçalho do site público (direção D): fixo no alto, translúcido, com as
 * seções do início (Produto, Recursos, Planos) à esquerda e as duas portas
 * da conta à direita — "Entrar" em texto e "Criar conta" em botão, para não
 * se confundirem. No celular as seções vão para um menu compacto, com os
 * mesmos destinos, e "Entrar" vai junto: à vista fica "Criar conta".
 */
export function PublicHeader({ atual, onNavegar, onSecao }: PublicHeaderProps) {
  return (
    <header className="sticky top-0 z-[var(--z-sticky)] border-b border-[var(--line)] bg-[var(--bg)]/80 backdrop-blur-md">
      <PularParaOConteudo />
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:gap-8 sm:px-6">
        <button
          type="button"
          onClick={() => onNavegar('landing')}
          aria-label="PwStreamer, início"
          className="flex shrink-0 items-center cursor-pointer"
        >
          {/* Abaixo de 360 px o nome não cabe ao lado de "Criar conta" e do menu: fica o ícone */}
          <span className="hidden min-[360px]:inline-flex">
            <PwStreamLogo iconSize={28} textSize="sm" />
          </span>
          <span className="inline-flex min-[360px]:hidden">
            <PwStreamLogo iconSize={28} showText={false} />
          </span>
        </button>

        <nav aria-label="Seções do início" className="hidden items-center gap-6 md:flex">
          {SECOES.map((s) => (
            <AcaoDeTexto key={s.id} onClick={() => onSecao(s.id)} className="min-h-11">
              {s.rotulo}
            </AcaoDeTexto>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-4 sm:gap-5">
          {atual !== 'login' && (
            <span className="hidden sm:inline-flex">
              <AcaoDeTexto onClick={() => onNavegar('login')} className="min-h-11">
                Entrar
              </AcaoDeTexto>
            </span>
          )}
          {atual !== 'register' && (
            <Button variant="ghost" onClick={() => onNavegar('register')} className="min-h-11 whitespace-nowrap">
              Criar conta
            </Button>
          )}
          <span className="md:hidden">
            <Menu
              rotulo="Menu do site"
              // No celular "Entrar" mora aqui, com as seções: o cabeçalho só tem lugar para "Criar conta"
              itens={[
                ...SECOES.map((s) => ({ rotulo: s.rotulo, onSelect: () => onSecao(s.id) })),
                ...(atual !== 'login' ? [{ rotulo: 'Entrar', onSelect: () => onNavegar('login') }] : []),
              ]}
              alinhar="direita"
              classeDoGatilho="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--ink-hi)] hover:bg-[var(--panel)] cursor-pointer"
              gatilho={<IconeDoMenu size={20} aria-hidden="true" />}
            />
          </span>
        </div>
      </div>
    </header>
  );
}
