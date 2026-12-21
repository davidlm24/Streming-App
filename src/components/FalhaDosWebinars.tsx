import { CircleAlert, RefreshCw } from 'lucide-react';
import { AcaoDeTexto } from './ui/AcaoDeTexto';
import { Button } from './ui/Button';

/**
 * A busca dos webinars não respondeu e não há cópia neste aparelho. A tela não
 * diz "nenhuma live": os webinars continuam na conta, só não chegaram.
 */
export function FalhaAoCarregarWebinars({ onTentarDeNovo, titulo = 'h2', id }: { onTentarDeNovo: () => void; titulo?: 'h2' | 'p'; id?: string }) {
  const Titulo = titulo;
  return (
    <div role="alert">
      <Titulo id={id} className="text-xl font-semibold tracking-tight text-balance text-[var(--ink-hi)]">
        Não deu para carregar seus webinars
      </Titulo>
      <p className="mt-3 max-w-prose text-sm text-[var(--ink-lo)]">
        O servidor não respondeu. Seus webinars continuam salvos na conta; o estúdio abre mesmo assim.
      </p>
      <Button variant="ghost" onClick={onTentarDeNovo} className="mt-4" icon={<RefreshCw size={16} aria-hidden="true" />}>
        Tentar de novo
      </Button>
    </div>
  );
}

/** A busca falhou, mas há a cópia deste aparelho: ela aparece, dita como cópia. */
export function AvisoDeCopiaDosWebinars({ onTentarDeNovo }: { onTentarDeNovo: () => void }) {
  return (
    <p role="status" className="flex flex-wrap items-start gap-x-2 gap-y-1 text-sm text-[var(--ink-lo)]">
      <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--aviso)]" />
      <span className="text-pretty">Sem resposta do servidor: esta é a lista salva neste aparelho, e pode estar desatualizada.</span>
      <AcaoDeTexto onClick={onTentarDeNovo}>Tentar de novo</AcaoDeTexto>
    </p>
  );
}
