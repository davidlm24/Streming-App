import { Plus } from 'lucide-react';
import { Button } from './ui/Button';
import { useConfirm } from './ui/ConfirmDialog';
import { useFocoNaLista } from './ui/Menu';
import { CabecalhoDePagina, Pagina } from './ui/Pagina';
import { WebinarLinha, ordenarPorHorario, type WebinarResumo } from './WebinarLista';
import type { SituacaoDosWebinars } from '../lib/dadosDaConta';
import { AvisoDeCopiaDosWebinars, FalhaAoCarregarWebinars } from './FalhaDosWebinars';

interface WebinarsPaginaProps {
  webinars: WebinarResumo[];
  /** De onde veio a lista e se a busca falhou: antes de uma resposta, nada é afirmado. */
  situacao: SituacaoDosWebinars;
  onTentarDeNovo: () => void;
  onAgendar: () => void;
  onEntrar: (webinar: WebinarResumo) => void;
  onExcluir: (webinar: WebinarResumo) => void;
  onEditar: (webinar: WebinarResumo, foco: 'titulo' | 'data') => void;
}

/** Todos os webinars. No painel ficavam espremidos, com um "Ver todos" que não levava a lugar nenhum. */
export function WebinarsPagina({ webinars, situacao, onTentarDeNovo, onAgendar, onEntrar, onExcluir, onEditar }: WebinarsPaginaProps) {
  const confirmar = useConfirm();
  // O webinar excluído sai da lista na hora, junto com a confirmação que
  // fecha: o foco vai ao "⋯" do vizinho, ou ao título
  const foco = useFocoNaLista();
  const carregado = situacao.fonte !== 'nenhuma';

  const excluirComConfirmacao = async (webinar: WebinarResumo) => {
    const ok = await confirmar({
      title: `Excluir "${webinar.title}"?`,
      description: 'O webinar sai da lista, com o horário e os canais planejados.',
      confirmLabel: 'Excluir webinar',
      destructive: true,
    });
    if (ok) onExcluir(webinar);
  };

  return (
    <Pagina>
      <CabecalhoDePagina
        refDoTitulo={foco.titulo}
        titulo="Webinars"
        descricao="Cada webinar guarda o horário, os canais e o roteiro de uma live."
        acao={
          <Button onClick={onAgendar} icon={<Plus size={16} aria-hidden="true" />}>
            Agendar webinar
          </Button>
        }
      />

      {carregado && situacao.falhou && (
        <div className="mt-8">
          <AvisoDeCopiaDosWebinars onTentarDeNovo={onTentarDeNovo} />
        </div>
      )}

      {!carregado && situacao.falhou ? (
        <div className="mt-12 border-t border-[var(--line)] pt-6">
          <FalhaAoCarregarWebinars titulo="p" onTentarDeNovo={onTentarDeNovo} />
        </div>
      ) : !carregado ? (
        <div className="mt-12 space-y-4 border-t border-[var(--line)] pt-6" aria-busy="true">
          <span className="sr-only">Carregando seus webinars…</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-10 rounded-lg bg-[var(--panel)] motion-safe:animate-pulse" />
          ))}
        </div>
      ) : webinars.length === 0 ? (
        <p className="mt-12 max-w-prose border-t border-[var(--line)] pt-6 text-sm text-[var(--ink-lo)]">
          Nenhum webinar agendado. Agende um para guardar o horário, os canais e o roteiro da próxima live.
        </p>
      ) : (
        <ul {...foco.lista} className="mt-12 divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {ordenarPorHorario(webinars).map((w) => (
            <WebinarLinha
              key={w.id}
              webinar={w}
              onEntrar={onEntrar}
              onExcluir={excluirComConfirmacao}
              onEditar={onEditar}
            />
          ))}
        </ul>
      )}
    </Pagina>
  );
}
