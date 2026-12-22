import { Plus } from 'lucide-react';
import { Button } from './ui/Button';
import { useConfirm } from './ui/ConfirmDialog';
import { useFocoNaLista } from './ui/Menu';
import { CabecalhoDePagina, Pagina } from './ui/Pagina';
import { WebinarLinha, type WebinarResumo } from './WebinarLista';
import { contagem, organizarAgenda } from '../lib/agenda';
import { useAgora } from '../lib/useAgora';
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
  // Próximas (a mais cedo primeiro), sem data (texto antigo, sem palpite) e anteriores (a mais recente
  // primeiro), numa lista só: o foco volta à linha vizinha quando um webinar sai, e o título de cada grupo é uma linha
  // A hora relida a cada minuto: sem ela a contagem ficava parada no valor da abertura da página
  const agora = useAgora();
  const agenda = organizarAgenda(webinars, agora);
  // A contagem só da próxima live com horário: "Começa em 2 h" (ou "Começou há 12 min", dentro da janela)
  const falta = agenda.proxima && !agenda.proximaSemData ? contagem(agenda.proxima.startsAt, agora) : null;
  const grupos = [
    { id: 'proximos', titulo: 'Próximos', itens: agenda.proxima && !agenda.proximaSemData ? [agenda.proxima, ...agenda.proximos] : agenda.proximos },
    { id: 'sem-data', titulo: 'Sem data confirmada', itens: agenda.proxima && agenda.proximaSemData ? [agenda.proxima, ...agenda.semData] : agenda.semData },
    { id: 'anteriores', titulo: 'Anteriores', itens: agenda.anteriores },
  ].filter((g) => g.itens.length > 0);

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
        <div className="mt-6">
          <AvisoDeCopiaDosWebinars onTentarDeNovo={onTentarDeNovo} />
        </div>
      )}

      {!carregado && situacao.falhou ? (
        <section className="mt-8 rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-6">
          <FalhaAoCarregarWebinars titulo="p" onTentarDeNovo={onTentarDeNovo} />
        </section>
      ) : !carregado ? (
        <section className="mt-8 space-y-3 rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-6" aria-busy="true">
          <span className="sr-only">Carregando seus webinars…</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-10 rounded-xl bg-[var(--fill)] motion-safe:animate-pulse" />
          ))}
        </section>
      ) : webinars.length === 0 ? (
        <section className="mt-8 rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-6">
          <p className="max-w-prose text-sm text-[var(--ink-lo)]">
            Nenhum webinar agendado. Agende um para guardar o horário, os canais e o roteiro da próxima live.
          </p>
        </section>
      ) : (
        // Sistema v4: a lista num cartão só (o foco da lista lê os filhos diretos do <ul>), com o título de cada grupo como uma linha dentro dele
        // Sem overflow-hidden: ele cortava o menu "⋯" da última linha. O tom do primeiro título arredonda sozinho
        <ul {...foco.lista} aria-label="Webinars" className="mt-8 rounded-3xl border border-[var(--line)] bg-[var(--surface)] [&>li:first-child]:rounded-t-3xl [&>li:not(:first-child)]:border-t [&>li:not(:first-child)]:border-[var(--line)]">
          {grupos.flatMap(({ id, titulo, itens }) => [
            <li key={`titulo-${id}`} className="bg-[var(--fill)] px-4 py-2.5 sm:px-5">
              <h2 className="flex items-baseline gap-2 text-xs font-medium text-[var(--ink-lo)]">
                {titulo}
                <span className="font-mono tabular-nums">{itens.length}</span>
              </h2>
            </li>,
            ...itens.map((w) => (
              <WebinarLinha
                key={w.id}
                webinar={w}
                onEntrar={onEntrar}
                onExcluir={excluirComConfirmacao}
                onEditar={onEditar}
                situacao={falta && w.id === agenda.proxima?.id ? { tom: 'escolhido', texto: falta } : undefined}
              />
            )),
          ])}
        </ul>
      )}
    </Pagina>
  );
}
