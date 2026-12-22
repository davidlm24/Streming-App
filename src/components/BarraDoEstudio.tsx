import { useEffect, useId, useState, type Ref } from 'react';
import { ChevronDown, Radio } from 'lucide-react';
import { formatarTempo } from '../lib/graficos';
import { PwStreamLogo } from './PwStreamLogo';
import { AcaoDeTexto } from './ui/AcaoDeTexto';
import { Button } from './ui/Button';
import { Menu, type ItemDeMenu } from './ui/Menu';
import { useToast } from './ui/Toast';
import { PularParaOConteudo } from './ui/PularParaOConteudo';
import { Pilula } from './ui/Pilula';

/** O que a barra sabe da transmissão. */
export type TransmissaoNaBarra =
  | { fase: 'parada' }
  | { fase: 'entrando' }
  | {
      fase: 'no-ar';
      inicioEm: number;
      canaisNoAr: number;
      canaisQueDesistiram: number;
      /** Canais sem resposta, religando ou caídos: o contador diz quantos, e abre a lista com o porquê. */
      canaisComProblema: number;
      canaisTotal: number;
      /** A internet não dá conta de enviar o vídeo: a live pode cair. */
      subidaInstavel: boolean;
    }
  | { fase: 'encerrando' };

/** A resolução do programa composto: vale para a gravação E para a live. */
export type ResolucaoDoPrograma = '720p' | '1080p';

interface BarraDoEstudioProps {
  /** O título do webinar pelo qual se entrou no estúdio, quando houver. */
  sessao?: string;
  canaisLigados: number;
  canaisProntos: number;
  onCanais: () => void;
  transmissao: TransmissaoNaBarra;
  /** Por que não dá para entrar ao vivo agora, ou null quando dá. */
  impedimento: string | null;
  /** Presente só quando o impedimento é a falta de um plano: o aviso leva a eles. */
  onVerPlanos?: () => void;
  /** "A transmissão caiu às 14:32", até entrar de novo ou dispensar; null sem queda. */
  queda: string | null;
  onDispensarQueda: () => void;
  onEntrarAoVivo: () => void;
  onEncerrar: () => void;
  onSair: () => void;
  onVoltarAosAjustes: () => void;
  mostrarVoltaAosAjustes: boolean;
  botaoVoltarRef: Ref<HTMLButtonElement>;
  /** O menu da saída: a resolução (720p/1080p) e a mesa de corte. */
  resolucao: ResolucaoDoPrograma;
  /** Recusa por conta própria (com um aviso) quando a saída está em uso. */
  onResolucao: (resolucao: ResolucaoDoPrograma) => void;
  gravando: boolean;
  /** A mesa de corte (preview + Corte/Fusão) ligada — o padrão é o corte direto. */
  mesaDeCorte: boolean;
  onMesaDeCorte: (ligada: boolean) => void;
}

/** O tempo no ar, no pulso de um segundo, em mono como toda leitura. */
function TempoNoAr({ inicioEm }: { inicioEm: number }) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return <span className="font-mono tabular-nums">{formatarTempo(Math.floor((agora - inicioEm) / 1000))}</span>;
}

/**
 * A situação do ar, em pílula (sistema v4): "○ Ensaio" fora do ar; no ar, a
 * pílula cheia no carmim com o ponto que pulsa e o tempo que anda, e "▲
 * Conexão instável" quando a internet não dá conta; depois de uma queda, "✕ A
 * transmissão caiu às…" até a pessoa agir. O sinal e a palavra dizem o mesmo
 * que a cor.
 */
function PilulaDoAr({ transmissao, acesa, queda }: { transmissao: TransmissaoNaBarra; acesa: boolean; queda: string | null }) {
  if (transmissao.fase === 'no-ar' && acesa) {
    return (
      <span className="inline-flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-[var(--color-sig)] px-3.5 text-sm font-semibold text-[var(--color-n-100)]">
        <span aria-hidden="true" className="pulso-do-ar h-2 w-2 rounded-full bg-[var(--color-n-100)]" />
        No ar
        <TempoNoAr inicioEm={transmissao.inicioEm} />
        {transmissao.subidaInstavel && (
          <span title="A live pode cair: a internet não está dando conta de enviar o vídeo.">
            <span aria-hidden="true">▲</span> Conexão instável
          </span>
        )}
      </span>
    );
  }
  if (transmissao.fase === 'parada' && queda) {
    return (
      <Pilula tom="erro" sinal="✕">
        {queda}
      </Pilula>
    );
  }
  if (transmissao.fase === 'parada') return <Pilula sinal="○">Ensaio</Pilula>;
  const palavra = transmissao.fase === 'entrando' ? 'Entrando' : transmissao.fase === 'encerrando' ? 'Encerrando' : 'Conectando';
  return (
    <Pilula tom="aviso" sinal="◐">
      {palavra}
    </Pilula>
  );
}

/**
 * A barra do console: logo, a sessão, os canais, o ar e a saída.
 *
 * Fora do ar, "Entrar ao vivo" é a única porta para a transmissão e diz por
 * que não age quando não pode (nenhum canal pronto, o servidor fora): fica
 * focável (`aria-disabled`, não `disabled`), o motivo no `aria-describedby`,
 * e o clique o repete num aviso. No ar, o carmim aparece (Regra do Ar): o
 * selo, o tempo e quantos canais recebem a live, e "Encerrar transmissão",
 * que é a única ação do estúdio sobre o ar e por isso a única em carmim.
 */
export function BarraDoEstudio({
  sessao,
  canaisLigados,
  canaisProntos,
  onCanais,
  transmissao,
  impedimento,
  onVerPlanos,
  queda,
  onDispensarQueda,
  onEntrarAoVivo,
  onEncerrar,
  onSair,
  onVoltarAosAjustes,
  mostrarVoltaAosAjustes,
  botaoVoltarRef,
  resolucao,
  onResolucao,
  gravando,
  mesaDeCorte,
  onMesaDeCorte,
}: BarraDoEstudioProps) {
  const toast = useToast();
  const idDoMotivo = useId();
  // O menu da saída: o que o programa composto entrega, e como se opera o corte
  const itensDaSaida: ItemDeMenu[] = [
    { rotulo: 'Saída em 720p (HD)', tipo: 'radio', marcado: resolucao === '720p', onSelect: () => onResolucao('720p') },
    { rotulo: 'Saída em 1080p (Full HD)', tipo: 'radio', marcado: resolucao === '1080p', onSelect: () => onResolucao('1080p') },
    { rotulo: 'Mesa de corte (preview e Corte/Fusão)', tipo: 'checkbox', marcado: mesaDeCorte, onSelect: () => onMesaDeCorte(!mesaDeCorte) },
  ];
  const noAr = transmissao.fase === 'no-ar' ? transmissao : null;
  // O carmim só acende com um canal de fato recebendo a live (Regra do Ar);
  // antes disso a barra diz que está conectando, e depois de todos caírem, que não há canal
  const acesa = !!noAr && noAr.canaisNoAr > 0;
  const contagem = noAr
    ? noAr.canaisNoAr > 0
      ? `${noAr.canaisNoAr} de ${noAr.canaisTotal} ${noAr.canaisTotal === 1 ? 'canal' : 'canais'} no ar`
      : noAr.canaisQueDesistiram === noAr.canaisTotal
        ? 'Nenhum canal no ar'
        : 'Conectando aos canais…'
    : '';
  const canaisNoAr =
    noAr && noAr.canaisComProblema > 0 && noAr.canaisQueDesistiram !== noAr.canaisTotal
      ? `${contagem} · ${noAr.canaisComProblema} com problema`
      : contagem;
  // O botão dos canais: a fração curta à vista, a frase inteira para o leitor de tela
  const botaoDosCanais = noAr
    ? {
        sinal: noAr.canaisNoAr === 0 && noAr.canaisQueDesistiram === noAr.canaisTotal ? '✕' : noAr.canaisComProblema > 0 || noAr.canaisNoAr === 0 ? '▲' : '●',
        tom:
          noAr.canaisNoAr === 0 && noAr.canaisQueDesistiram === noAr.canaisTotal
            ? 'text-[var(--sig-texto)]'
            : noAr.canaisComProblema > 0 || noAr.canaisNoAr === 0
              ? 'text-[var(--aviso)]'
              : 'text-[var(--ok)]',
        fracao: `${noAr.canaisNoAr}/${noAr.canaisTotal}`,
        frase: canaisNoAr,
      }
    : {
        sinal: canaisLigados === 0 ? '○' : canaisProntos === canaisLigados ? '●' : '▲',
        tom: canaisLigados === 0 ? 'text-[var(--ink-lo)]' : canaisProntos === canaisLigados ? 'text-[var(--ok)]' : 'text-[var(--aviso)]',
        fracao: canaisLigados === 0 ? '' : `${canaisProntos}/${canaisLigados}`,
        frase: canaisLigados === 0 ? 'nenhum canal ligado' : `${canaisProntos} de ${canaisLigados} ${canaisLigados === 1 ? 'pronto' : 'prontos'}`,
      };

  // O que o leitor de tela ouve: só quando a fase muda (o tempo no ar não entra)
  const faseFalada = noAr?.subidaInstavel
    ? 'Conexão instável: a live pode cair.'
    : transmissao.fase === 'entrando'
      ? 'Entrando ao vivo…'
      : transmissao.fase === 'encerrando'
        ? 'Encerrando a transmissão…'
        : noAr
          ? acesa
            ? `Ao vivo: ${canaisNoAr}.`
            : canaisNoAr
          : '';

  return (
    <>
      {/* Montada sempre (uma região que nasce com o texto dentro pode não ser anunciada), em qualquer largura */}
      <p role="status" className="sr-only">
        {faseFalada}
      </p>
      <header className="flex h-16 compacto:h-14 shrink-0 items-center gap-3 border-b border-[var(--line)] bg-[var(--surface)] px-3 sm:px-4">
        <PularParaOConteudo />
        <button
          type="button"
          onClick={onSair}
          aria-label="PwStreamer, voltar ao Painel"
          className="flex shrink-0 items-center rounded-xl cursor-pointer"
        >
          {/* A marca fala no console, mas quieta: o gradiente sem o brilho nem o círculo que pisca */}
          <PwStreamLogo iconSize={28} showText={false} discreto />
        </button>

        <h1 id="estudio-titulo" tabIndex={-1} className="flex min-w-0 items-baseline gap-2 truncate text-sm">
          <span className="shrink-0 text-[var(--ink-lo)]">Estúdio</span>
          {sessao && (
            <>
              <span aria-hidden="true" className="text-[var(--ink-dim)]">
                /
              </span>
              <span className="sr-only">: </span>
              <span className="truncate font-semibold text-[var(--ink-hi)]">{sessao}</span>
            </>
          )}
        </h1>

        <div className="ml-auto flex shrink-0 items-center gap-2.5">
          <Menu
            rotulo={`Saída do programa: ${resolucao}${gravando ? ', gravando' : ''}${mesaDeCorte ? ', mesa de corte ligada' : ''}`}
            itens={itensDaSaida}
            alinhar="direita"
            classeDoGatilho="hidden min-h-11 items-center gap-1.5 rounded-xl px-2.5 transition-colors duration-150 hover:bg-[var(--fill)] cursor-pointer sm:inline-flex"
            gatilho={
              <span className="flex items-center gap-1.5">
                <span className="font-mono text-xs tabular-nums text-[var(--ink-hi)]">{resolucao}</span>
                <span className="text-xs text-[var(--ink-lo)]">{gravando ? '· gravando' : '· saída'}</span>
                <ChevronDown size={14} aria-hidden="true" className="text-[var(--ink-lo)]" />
              </span>
            }
          />
          <span className="hidden md:inline-flex">
            <PilulaDoAr transmissao={transmissao} acesa={acesa} queda={queda} />
          </span>
          <Button variant="ghost" size="sm" onClick={onCanais} className="hidden md:inline-flex">
            <span aria-hidden="true" className={botaoDosCanais.tom}>
              {botaoDosCanais.sinal}
            </span>
            Canais
            {botaoDosCanais.fracao && (
              <span aria-hidden="true" className="font-mono tabular-nums text-[var(--ink-lo)]">
                {botaoDosCanais.fracao}
              </span>
            )}
            <span className="sr-only">: {botaoDosCanais.frase}</span>
          </Button>

          {transmissao.fase === 'parada' && (
            <>
              {/* A ação da tela do console: a única com a cor da marca, e a única com o brilho que atravessa */}
              <Button
                variant="primary"
                aria-disabled={impedimento ? 'true' : undefined}
                aria-describedby={impedimento ? idDoMotivo : undefined}
                icon={<Radio size={16} aria-hidden="true" />}
                onClick={() => (impedimento ? toast.info('Ainda não dá para entrar ao vivo', impedimento, onVerPlanos && { label: 'Ver planos', onClick: onVerPlanos }) : onEntrarAoVivo())}
                className={`hidden sm:inline-flex ${impedimento ? '' : 'efeito-brilho'}`}
              >
                Entrar ao vivo
              </Button>
              {impedimento && (
                <span id={idDoMotivo} className="sr-only">
                  {impedimento}
                </span>
              )}
            </>
          )}
          {transmissao.fase === 'entrando' && (
            <Button variant="primary" loading icon={<Radio size={16} aria-hidden="true" />} className="hidden sm:inline-flex">
              Entrando ao vivo…
            </Button>
          )}
          {/* Encerrar é um controle à parte, nunca o mesmo botão que entrou: em tom, e cheio só na confirmação */}
          {transmissao.fase === 'no-ar' && (
            <Button variant="danger" onClick={onEncerrar} className="hidden sm:inline-flex">
              Encerrar transmissão…
            </Button>
          )}
          {transmissao.fase === 'encerrando' && (
            <Button variant="danger" loading className="hidden sm:inline-flex">
              Encerrando…
            </Button>
          )}
          <Button variant="quiet" size="sm" onClick={onSair}>
            Sair do estúdio
          </Button>
        </div>
      </header>
      <div
        className={`flex min-h-11 shrink-0 flex-wrap items-center gap-x-2 border-b border-[var(--line)] bg-[var(--surface)] px-3 text-xs text-[var(--ink-hi)] lg:hidden ${
          mostrarVoltaAosAjustes ? 'justify-between' : 'justify-center'
        }`}
      >
        {noAr ? (
          <span className="inline-flex flex-wrap items-center justify-center gap-x-2">
            <PilulaDoAr transmissao={transmissao} acesa={acesa} queda={queda} />
            <AcaoDeTexto tamanho="xs" onClick={onCanais} className="min-h-11">
              {canaisNoAr}
            </AcaoDeTexto>
            {/* No celular não há "Encerrar" na barra: sem isto, só sair do estúdio encerrava, e nada dizia isso */}
            <Button variant="danger" size="sm" onClick={onEncerrar} className="mb-2 min-h-11 sm:hidden">
              Encerrar transmissão…
            </Button>
            {/* Aqui não há a linha da situação: a faixa diz o que o aviso da pílula quer dizer */}
            {noAr.subidaInstavel && <span className="w-full pb-2 text-center">A live pode cair: a internet não está dando conta.</span>}
          </span>
        ) : transmissao.fase !== 'parada' ? (
          <span className="py-2 text-center">{transmissao.fase === 'entrando' ? 'Entrando ao vivo…' : 'Encerrando a transmissão…'}</span>
        ) : queda ? (
          <span className="inline-flex flex-wrap items-center justify-center gap-x-3 py-1.5">
            <PilulaDoAr transmissao={transmissao} acesa={acesa} queda={queda} />
            <AcaoDeTexto tamanho="xs" onClick={onDispensarQueda} className="min-h-11">
              Dispensar
            </AcaoDeTexto>
          </span>
        ) : (
          // Só abaixo de sm não há "Entrar ao vivo" na barra: ali a faixa diz onde ele fica.
          // No tablet o botão está logo acima, e mandar a um computador o desmentiria
          <span className="py-2 text-center text-pretty">
            {mostrarVoltaAosAjustes ? (
              'Ensaio local · não está no ar.'
            ) : (
              <>
                Ensaio local · <span className="sm:hidden">para entrar ao vivo, abra o estúdio num computador.</span>
                <span className="max-sm:hidden">não está no ar.</span>
              </>
            )}
          </span>
        )}
        {mostrarVoltaAosAjustes && (
          <AcaoDeTexto ref={botaoVoltarRef} tamanho="xs" sublinhada className="-mb-px min-h-11 shrink-0 whitespace-nowrap" onClick={onVoltarAosAjustes}>
            Voltar aos ajustes
          </AcaoDeTexto>
        )}
      </div>
    </>
  );
}
