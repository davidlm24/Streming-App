import { useEffect, useState, type PointerEvent, type ReactNode } from 'react';
import { Check, CircleAlert, Plus } from 'lucide-react';
import type { Destination } from '../types';
import { estadoDoCanal, nomeDaPlataforma, plataformaPeloNome } from '../lib/canais';
import { rotuloDoHorario } from '../lib/horario';
import { useTransmissaoDisponivel } from '../lib/useTransmissaoDisponivel';
import type { SituacaoDosWebinars } from '../lib/dadosDaConta';
import { linhaDaTransmissao, linhaDosAparelhos, type AparelhosPresentes, type PermissaoDosAparelhos } from '../lib/prontidao';
import { fraseDaDivergencia, fraseDaFalta, resumoDosDestinos, type Faltando } from '../lib/destinos';
import { contagem, fusoHorario, organizarAgenda } from '../lib/agenda';
import { AvisoDeCopiaDosWebinars, FalhaAoCarregarWebinars } from './FalhaDosWebinars';
import { AcaoDeTexto } from './ui/AcaoDeTexto';
import { Button } from './ui/Button';
import { Menu } from './ui/Menu';
import { Pilula } from './ui/Pilula';
import { PlataformaIcone } from './ui/PlataformaIcone';
import { Horario, type WebinarResumo } from './WebinarLista';

interface DashboardProps {
  webinars: WebinarResumo[];
  /** De onde veio a lista e se a busca falhou: antes de uma resposta, nada é afirmado. */
  situacao: SituacaoDosWebinars;
  onTentarDeNovo: () => void;
  /** A conta está sem plano ativo: o servidor recusa a live, e o painel diz isso antes. */
  contaSemPlano: boolean;
  onVerPlanos: () => void;
  canais: Destination[];
  onEntrarNoEstudio: (webinar?: WebinarResumo) => void;
  onAgendar: () => void;
  /** Editar abre no título; reagendar, na data. */
  onEditarWebinar: (webinar: WebinarResumo, foco: 'titulo' | 'data') => void;
  /** Sem argumento, conecta um canal novo; com a plataforma, abre direto nela. */
  onConectarCanal: (plataforma?: string) => void;
  /** Abre o modal neste canal, para consertar o que falta. */
  onEditarCanal: (id: string) => void;
  onVerCanais: () => void;
  onVerWebinars: () => void;
}

/** O relógio da tela: relê a cada minuto e quando a aba volta, para a próxima live não ficar velha. */
function useAgora(): number {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const atualizar = () => setAgora(Date.now());
    const id = window.setInterval(atualizar, 60_000);
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') atualizar();
    };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, []);
  return agora;
}

/**
 * Um cartão do painel (sistema v4): canto de 16px, linha fina, o título
 * dentro e, à direita dele, a situação numa pílula.
 */
function Cartao({
  id,
  titulo,
  situacao,
  acao,
  children,
}: {
  id: string;
  titulo: string;
  situacao?: ReactNode;
  acao?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col rounded-3xl border border-[var(--line)] bg-[var(--surface)]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 pb-2.5 pt-4">
        <h2 id={id} className="text-base font-semibold text-[var(--ink-hi)]">{titulo}</h2>
        {(situacao || acao) && (
          <div className="ml-auto flex items-center gap-3">
            {situacao}
            {acao}
          </div>
        )}
      </div>
      {children}
    </section>
  );
}

const LINHA = 'flex min-h-12 items-center gap-3 border-t border-[var(--line)] px-5 py-2.5 first:border-t-0';

/** A luz sob o ponteiro (.efeito-luz) segue o cursor; com movimento reduzido, fica parada no alto. */
function moverALuz(e: PointerEvent<HTMLElement>) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--luz-x', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--luz-y', `${e.clientY - r.top}px`);
}

/**
 * O painel (sistema v4): a próxima live num cartão com a ação da tela e,
 * em volta, três cartões de estado. Quem de fato recebe esta live comparado
 * com o que ela planejou, o que falta antes de entrar no ar, e a agenda.
 *
 * Abrir o estúdio não começa a transmissão: entrar ao vivo é uma decisão do
 * estúdio, depois de conferir. Por isso a ação daqui é "Preparar no estúdio".
 */
export function Dashboard({
  webinars,
  situacao,
  onTentarDeNovo,
  contaSemPlano,
  onVerPlanos,
  canais,
  onEntrarNoEstudio,
  onAgendar,
  onEditarWebinar,
  onConectarCanal,
  onEditarCanal,
  onVerCanais,
  onVerWebinars,
}: DashboardProps) {
  const agora = useAgora();
  const agenda = organizarAgenda(webinars, agora);
  const proxima = agenda.proxima;
  const carregado = situacao.fonte !== 'nenhuma';
  const fuso = fusoHorario();
  const falta = proxima ? contagem(proxima.startsAt, agora) : null;

  return (
    <main className="flex-1 w-full">
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 md:pt-16">
        <h1 className="sr-only">Painel</h1>

        {carregado && situacao.falhou && (
          <div className="mb-5">
            <AvisoDeCopiaDosWebinars onTentarDeNovo={onTentarDeNovo} />
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-5 lg:col-span-8">
            {/* A próxima live e a ação da tela */}
            <section
              aria-labelledby="painel-proxima"
              onPointerMove={moverALuz}
              className="efeito-luz flex min-w-0 flex-col gap-4 rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-5 sm:px-6"
            >
              {!carregado && situacao.falhou ? (
                <FalhaAoCarregarWebinars id="painel-proxima" onTentarDeNovo={onTentarDeNovo} />
              ) : !carregado ? (
                <div aria-busy="true" aria-live="polite">
                  <span className="sr-only">Carregando seus webinars…</span>
                  <div className="h-3 w-28 rounded bg-[var(--fill-2)] motion-safe:animate-pulse" />
                  <div className="mt-4 h-10 w-3/4 rounded-lg bg-[var(--fill-2)] motion-safe:animate-pulse" />
                  <div className="mt-4 h-4 w-1/3 rounded bg-[var(--fill-2)] motion-safe:animate-pulse" />
                </div>
              ) : proxima ? (
                <>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <p className="text-xs font-medium text-[var(--ink-lo)]">
                      {agenda.proximaComecou ? 'Começou há pouco' : agenda.proximaSemData ? 'Próxima live · sem data confirmada' : 'Próxima live'}
                    </p>
                    {falta && (
                      <span className="ml-auto">
                        <Pilula tom="escolhido">{falta}</Pilula>
                      </span>
                    )}
                  </div>
                  <div>
                    <h2 id="painel-proxima" className="text-3xl font-semibold tracking-tight text-balance text-[var(--ink-hi)]">
                      {proxima.title}
                    </h2>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[var(--ink-lo)]">
                      <span>
                        <Horario texto={rotuloDoHorario(proxima, new Date(agora))} />
                        {proxima.startsAt && fuso && <> · {fuso}</>}
                        {proxima.type === 'pre-recorded' && <> · vídeo gravado</>}
                      </span>
                      {proxima.channels.length > 0 && (
                        <span className="flex flex-wrap items-center gap-x-3 gap-y-1" aria-label={`Planejada para ${proxima.channels.join(', ')}`}>
                          {proxima.channels.map((nome) => (
                            <span key={nome} className="inline-flex items-center gap-1.5">
                              <PlataformaIcone plataforma={plataformaPeloNome(nome) ?? 'custom'} />
                              {nome}
                            </span>
                          ))}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="lg" onClick={() => onEntrarNoEstudio(proxima)}>
                      Preparar no estúdio
                    </Button>
                    <Button variant="ghost" size="lg" onClick={() => onEditarWebinar(proxima, 'titulo')}>
                      Editar
                    </Button>
                    <Button variant="ghost" size="lg" onClick={() => onEditarWebinar(proxima, 'data')}>
                      Reagendar
                    </Button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <p className="text-xs text-[var(--ink-lo)]">Abrir o estúdio não começa a transmissão.</p>
                    <AcaoDeTexto tamanho="xs" onClick={() => onEntrarNoEstudio()}>Abrir o estúdio sem agenda</AcaoDeTexto>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-xs font-medium text-[var(--ink-lo)]">Próxima live</p>
                  <div>
                    <h2 id="painel-proxima" className="text-3xl font-semibold tracking-tight text-[var(--ink-hi)]">
                      Nenhuma live agendada
                    </h2>
                    <p className="mt-2 max-w-prose text-sm text-[var(--ink-lo)] text-pretty">
                      Agende o próximo webinar para guardar o horário, os canais planejados e o roteiro. Ou abra o estúdio e prepare a live agora.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="lg" onClick={onAgendar} icon={<Plus size={18} aria-hidden="true" />}>
                      Agendar webinar
                    </Button>
                    <Button variant="ghost" size="lg" onClick={() => onEntrarNoEstudio()}>
                      Abrir o estúdio
                    </Button>
                  </div>
                </>
              )}
            </section>

            <QuemRecebe
              canais={canais}
              planejadas={proxima?.channels}
              temProxima={!!proxima}
              onConectarCanal={onConectarCanal}
              onEditarCanal={onEditarCanal}
              onVerCanais={onVerCanais}
            />
          </div>

          <div className="flex min-w-0 flex-col gap-5 lg:col-span-4">
            <Prontidao
              mostrar={carregado || situacao.falhou}
              canaisProntos={canais.filter((c) => estadoDoCanal(c) === 'pronto').length}
              algumLigado={canais.some((c) => c.selected)}
              contaSemPlano={contaSemPlano}
              onVerPlanos={onVerPlanos}
            />

            <Cartao
              id="painel-agenda"
              titulo="Agenda"
              acao={
                <div className="flex gap-4">
                  <AcaoDeTexto tamanho="xs" onClick={onAgendar}>Agendar</AcaoDeTexto>
                  {webinars.length > 0 && <AcaoDeTexto tamanho="xs" onClick={onVerWebinars}>Ver todos</AcaoDeTexto>}
                </div>
              }
            >
              {!carregado ? (
                <div className="pb-4" />
              ) : agenda.proximos.length + agenda.semData.length + agenda.anteriores.length === 0 ? (
                <p className="px-5 pb-5 text-sm text-[var(--ink-lo)]">{proxima ? 'Nenhuma outra live agendada.' : 'Nenhum webinar ainda.'}</p>
              ) : (
                <ul className="pb-1.5">
                  {agenda.proximos.slice(0, 3).map((w) => (
                    <LinhaDaAgenda key={w.id} webinar={w} agora={agora} onEntrar={onEntrarNoEstudio} onEditar={onEditarWebinar} />
                  ))}
                  {agenda.semData.slice(0, 2).map((w) => (
                    <LinhaDaAgenda key={w.id} webinar={w} agora={agora} onEntrar={onEntrarNoEstudio} onEditar={onEditarWebinar} />
                  ))}
                  {agenda.anteriores.slice(0, 1).map((w) => (
                    <LinhaDaAgenda key={w.id} webinar={w} agora={agora} anterior onEntrar={onEntrarNoEstudio} onEditar={onEditarWebinar} />
                  ))}
                </ul>
              )}
            </Cartao>
          </div>
        </div>
      </div>
    </main>
  );
}

/** Uma linha da agenda: a data em mono, o título, e as ações num menu. */
function LinhaDaAgenda({
  webinar,
  agora,
  anterior = false,
  onEntrar,
  onEditar,
}: {
  webinar: WebinarResumo;
  agora: number;
  anterior?: boolean;
  onEntrar: (webinar: WebinarResumo) => void;
  onEditar: (webinar: WebinarResumo, foco: 'titulo' | 'data') => void;
}) {
  const data = webinar.startsAt ? new Date(webinar.startsAt) : null;
  const curta = data && !Number.isNaN(data.getTime())
    ? `${data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ${data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
    : null;
  const detalhe = [
    anterior ? 'Anterior' : curta ? data!.toLocaleDateString('pt-BR', { weekday: 'long' }).replace(/^./, (c) => c.toUpperCase()) : rotuloDoHorario(webinar, new Date(agora)),
    webinar.channels.length ? webinar.channels.join(' e ').replace(/ e (?=.* e )/g, ', ') : null,
  ].filter(Boolean).join(' · ');
  return (
    <li className={LINHA}>
      <span className={`w-24 shrink-0 font-mono text-sm tabular-nums ${anterior ? 'text-[var(--ink-dim)]' : 'text-[var(--ink-hi)]'}`}>{curta ?? 'sem data'}</span>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm font-medium ${anterior ? 'text-[var(--ink-lo)]' : 'text-[var(--ink-hi)]'}`}>{webinar.title}</p>
        <p className="truncate text-xs text-[var(--ink-lo)]">{detalhe}</p>
      </div>
      <Menu
        rotulo={`Ações de ${webinar.title}`}
        itens={[
          { rotulo: 'Abrir no estúdio', onSelect: () => onEntrar(webinar) },
          { rotulo: 'Editar', onSelect: () => onEditar(webinar, 'titulo') },
          { rotulo: 'Reagendar', onSelect: () => onEditar(webinar, 'data') },
        ]}
      />
    </li>
  );
}

type Permissao = PermissaoDosAparelhos;

/**
 * A permissão de câmera e microfone deste navegador, sem pedir nada: o
 * pedido de verdade é do estúdio. Navegadores sem a consulta (ou que não
 * conhecem "camera") ficam em "desconhecida", e a linha não afirma nada.
 */
function usePermissaoDosAparelhos(): Permissao {
  const [permissao, setPermissao] = useState<Permissao>('desconhecida');
  useEffect(() => {
    if (!navigator.permissions?.query) return;
    let vivo = true;
    const estados: PermissionStatus[] = [];
    const ler = () => {
      if (!vivo || estados.length < 2) return;
      const lidos = estados.map((e) => e.state);
      setPermissao(lidos.includes('denied') ? 'bloqueada' : lidos.every((s) => s === 'granted') ? 'liberada' : 'a-pedir');
    };
    Promise.all(
      (['camera', 'microphone'] as const).map((nome) => navigator.permissions.query({ name: nome as PermissionName })),
    )
      .then((lidos) => {
        estados.push(...lidos);
        lidos.forEach((e) => e.addEventListener('change', ler));
        ler();
      })
      .catch(() => {});
    return () => {
      vivo = false;
      estados.forEach((e) => e.removeEventListener('change', ler));
    };
  }, []);
  return permissao;
}

/**
 * Se há câmera e microfone neste aparelho, sem pedir nada. Antes da permissão
 * alguns navegadores escondem a lista, então a resposta só vale depois dela
 * (linhaDosAparelhos decide isso). Acompanha aparelhos ligados e desligados.
 */
function useAparelhosPresentes(): AparelhosPresentes | null {
  const [presentes, setPresentes] = useState<AparelhosPresentes | null>(null);
  useEffect(() => {
    const md = navigator.mediaDevices;
    if (!md?.enumerateDevices) return;
    let vivo = true;
    const ler = () => {
      md.enumerateDevices()
        .then((lista) => {
          if (vivo) setPresentes({ camera: lista.some((d) => d.kind === 'videoinput'), microfone: lista.some((d) => d.kind === 'audioinput') });
        })
        .catch(() => {});
    };
    ler();
    md.addEventListener?.('devicechange', ler);
    return () => {
      vivo = false;
      md.removeEventListener?.('devicechange', ler);
    };
  }, []);
  return presentes;
}

/**
 * O que a próxima live tem e o que falta, antes de entrar no estúdio: os
 * aparelhos, se o servidor transmite, se a conta tem plano e se há canal
 * pronto. As frases vêm de lib/prontidao, as mesmas regras do estúdio. A
 * pílula do cartão resume: tudo pronto em verde, pendência em âmbar.
 */
function Prontidao({
  mostrar,
  canaisProntos,
  algumLigado,
  contaSemPlano,
  onVerPlanos,
}: {
  /** Antes de a lista de webinars responder, o cartão não afirma nada. */
  mostrar: boolean;
  canaisProntos: number;
  algumLigado: boolean;
  contaSemPlano: boolean;
  onVerPlanos: () => void;
}) {
  const permissao = usePermissaoDosAparelhos();
  const presentes = useAparelhosPresentes();
  // Sem o motor no servidor, canal pronto não basta. Enquanto a resposta não
  // chega (ou se ela falhar), a linha fala só dos canais, sem prometer o ar
  const transmissaoDisponivel = useTransmissaoDisponivel();
  const aparelhos = linhaDosAparelhos(permissao, presentes);
  const linhas = [
    ...(aparelhos ? [aparelhos] : []),
    linhaDaTransmissao({ transmissaoDisponivel, contaSemPlano, canaisProntos, algumLigado }),
  ];
  const pendentes = linhas.filter((l) => !l.ok).length;

  return (
    <Cartao
      id="painel-prontidao"
      titulo="Antes de entrar no ar"
      situacao={
        mostrar &&
        (pendentes === 0 ? (
          <Pilula tom="ok" sinal="●">Tudo pronto</Pilula>
        ) : (
          <Pilula tom="aviso" sinal="▲">{pendentes === 1 ? '1 pendência' : `${pendentes} pendências`}</Pilula>
        ))
      }
    >
      {mostrar ? (
        <ul aria-label="Prontidão" className="pb-1.5 text-sm text-[var(--ink-hi)]">
          {linhas.map(({ ok, frase, acao }) => (
            <li key={frase} className={`${LINHA} items-start`}>
              {ok ? (
                <Check size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--ok)]" />
              ) : (
                <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--aviso)]" />
              )}
              <span className="text-pretty">
                {frase}
                {acao === 'planos' && (
                  <>
                    {' '}
                    <AcaoDeTexto sublinhada onClick={onVerPlanos}>Ver planos</AcaoDeTexto>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="pb-4" />
      )}
    </Cartao>
  );
}

/**
 * Quem recebe esta live: os canais ligados e prontos, comparados com o que o
 * webinar planejou (lib/destinos, a mesma regra da confirmação do estúdio).
 * O que estava no plano e não vai, e o que vai sem estar, aparecem em
 * palavras, com o conserto ao lado.
 */
function QuemRecebe({
  canais,
  planejadas,
  temProxima,
  onConectarCanal,
  onEditarCanal,
  onVerCanais,
}: {
  canais: Destination[];
  planejadas?: string[];
  temProxima: boolean;
  onConectarCanal: (plataforma?: string) => void;
  onEditarCanal: (id: string) => void;
  onVerCanais: () => void;
}) {
  const resumo = resumoDosDestinos(canais, planejadas);
  const extras = new Set(resumo.extras.map((e) => e.id));
  const divergencia = fraseDaDivergencia(resumo);
  const consertar = (f: Faltando) =>
    f.motivo === 'nao-conectado' ? () => onConectarCanal(f.plataforma) : f.motivo === 'desligado' ? onVerCanais : () => onEditarCanal(f.canalId!);
  const rotuloDoConserto = (f: Faltando) => (f.motivo === 'nao-conectado' ? 'Conectar' : f.motivo === 'desligado' ? 'Ligar' : 'Consertar');

  const situacaoDosDestinos =
    canais.length === 0 && resumo.faltando.length === 0 ? (
      <Pilula sinal="○">Nenhum canal</Pilula>
    ) : resumo.recebem.length === 0 ? (
      <Pilula tom="erro" sinal="✕">Ninguém recebe</Pilula>
    ) : divergencia ? (
      <Pilula tom="aviso" sinal="▲">Diferente do plano</Pilula>
    ) : resumo.temPlano ? (
      <Pilula tom="ok" sinal="●">Como planejado</Pilula>
    ) : (
      <Pilula tom="ok" sinal="●">{resumo.recebem.length === 1 ? '1 canal pronto' : `${resumo.recebem.length} canais prontos`}</Pilula>
    );

  return (
    <Cartao
      id="painel-destinos"
      titulo={temProxima ? 'Quem recebe esta live' : 'Quem recebe a live'}
      situacao={situacaoDosDestinos}
      acao={<AcaoDeTexto tamanho="xs" onClick={onVerCanais}>Revisar canais</AcaoDeTexto>}
    >
      {canais.length === 0 && resumo.faltando.length === 0 ? (
        <p className="px-5 text-sm text-[var(--ink-lo)] text-pretty">
          Nenhum canal conectado. É para os canais que a live vai: YouTube, Facebook, Twitch ou um servidor RTMP seu.
        </p>
      ) : (
        <ul>
          {resumo.recebem.map((r) => (
            <li key={r.id} className={`${LINHA} flex-wrap`}>
              <PlataformaIcone plataforma={r.plataforma} className="shrink-0 text-[var(--ink-hi)]" />
              {/* Estreito, a pílula desce para baixo do nome em vez de cortá-lo */}
              <div className="min-w-36 flex-1">
                <p className="truncate text-sm font-medium text-[var(--ink-hi)]">{r.nome}</p>
                <p className="truncate text-xs text-[var(--ink-lo)]">{nomeDaPlataforma(r.plataforma)}</p>
              </div>
              {extras.has(r.id) ? (
                <span className="ml-auto"><Pilula tom="aviso" sinal="▲">Recebe · fora do plano</Pilula></span>
              ) : (
                <span className="ml-auto"><Pilula tom="ok" sinal="●">Recebe</Pilula></span>
              )}
            </li>
          ))}
          {resumo.faltando.map((f) => (
            <li key={f.plataforma} className={LINHA}>
              <PlataformaIcone plataforma={f.plataforma} className="shrink-0 text-[var(--ink-hi)]" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[var(--ink-hi)]">{f.nomePlanejado}</p>
                <p className="flex items-center gap-1 text-xs text-[var(--aviso)]">
                  <CircleAlert size={12} aria-hidden="true" className="shrink-0" />
                  {fraseDaFalta(f)}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={consertar(f)} aria-label={`${rotuloDoConserto(f)} ${f.nomePlanejado}`}>
                {rotuloDoConserto(f)}
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-[var(--line)] px-5 py-4">
        <p className="min-w-0 flex-[1_1_16rem] text-xs text-[var(--ink-lo)] text-pretty">
          {resumo.recebem.length === 0 && canais.length > 0
            ? 'Nenhum canal ligado está pronto: entrando ao vivo agora, a live não iria a lugar nenhum.'
            : divergencia ?? (resumo.temPlano ? 'Tudo o que esta live planejou está pronto, e nada além disso.' : 'Os canais ligados e prontos em Canais são os que recebem a live.')}
        </p>
        <Button variant="ghost" size="sm" onClick={() => onConectarCanal()} icon={<Plus size={14} aria-hidden="true" />}>
          Conectar canal
        </Button>
      </div>
    </Cartao>
  );
}
