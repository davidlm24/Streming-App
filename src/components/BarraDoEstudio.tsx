import { useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent, type ReactNode, type Ref } from 'react';
import { ArrowLeft, ChevronDown, Square } from 'lucide-react';
import { formatarTempo } from '../lib/graficos';
import { PwStreamLogo } from './PwStreamLogo';
import { AcaoDeTexto } from './ui/AcaoDeTexto';
import { Button } from './ui/Button';
import { Menu, type ItemDeMenu } from './ui/Menu';
import { PularParaOConteudo } from './ui/PularParaOConteudo';

/** O que a barra sabe da transmissão. */
export type TransmissaoNaBarra =
  | { fase: 'parada' }
  | { fase: 'entrando' }
  | {
      fase: 'no-ar';
      inicioEm: number;
      /** Algum canal já recebeu a live, mesmo que agora esteja religando. */
      jaNoAr: boolean;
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

/**
 * O botão principal fora do ar: o próximo passo, com o nome dele. "Entrar ao
 * vivo" apagado a 40% não dizia o que faltava; "Ligar um canal" diz e faz.
 */
export interface ProximoPasso {
  rotulo: string;
  onClick: () => void;
  icone: ReactNode;
  /** Por que ainda não dá para entrar ao vivo, para o leitor de tela e a dica. */
  motivo?: string;
  /** Falso quando nada do que a pessoa faça aqui resolve: o botão explica, sem a cor da ação. */
  primario: boolean;
  /** É a entrada no ar: a única com o brilho que atravessa. No celular ela não aparece. */
  entrada: boolean;
}

interface BarraDoEstudioProps {
  /** O título do webinar pelo qual se entrou no estúdio, quando houver. */
  sessao?: string;
  /** Os canais ligados ou, no ar, os desta live. */
  nomesDosCanais: string[];
  canaisLigados: number;
  canaisProntos: number;
  onCanais: () => void;
  transmissao: TransmissaoNaBarra;
  proximoPasso: ProximoPasso;
  /** "A transmissão caiu às 14:32", até entrar de novo ou dispensar; null sem queda. */
  queda: string | null;
  onEncerrar: () => void;
  onSair: () => void;
  onVoltarAosAjustes: () => void;
  mostrarVoltaAosAjustes: boolean;
  botaoVoltarRef: Ref<HTMLButtonElement>;
  /** O menu da saída: a resolução (720p/1080p) e a mesa de corte. */
  resolucao: ResolucaoDoPrograma;
  /** Recusa por conta própria (com um aviso) quando a saída está em uso. */
  onResolucao: (resolucao: ResolucaoDoPrograma) => void;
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
  const segundos = Math.floor((agora - inicioEm) / 1000);
  return (
    <>
      {/* Num celular, com as horas no relógio, a palavra empurrava o "Encerrar…" para fora da tela */}
      <span className={segundos >= 3600 ? 'max-[26rem]:sr-only' : 'max-[22.4rem]:sr-only'}>No ar</span>
      <span className="font-mono text-base tabular-nums max-[22.4rem]:text-sm">{formatarTempo(segundos)}</span>
    </>
  );
}

const PILULA = 'inline-flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 text-sm font-medium max-[22.4rem]:px-2';

/**
 * A situação do ar, em pílula: "○ Ensaio" fora do ar; no ar, a pílula cheia no
 * carmim com o ponto que pulsa e o tempo que anda; depois de uma queda, "✕ A
 * transmissão caiu às…" até a pessoa agir. O sinal e a palavra dizem o mesmo
 * que a cor.
 */
function PilulaDoAr({ transmissao, acesa, semCanal, queda }: { transmissao: TransmissaoNaBarra; acesa: boolean; semCanal: boolean; queda: string | null }) {
  if (transmissao.fase === 'no-ar' && acesa) {
    return (
      <span className={`${PILULA} bg-[var(--color-sig)] font-semibold text-[var(--color-n-100)]`}>
        <span aria-hidden="true" className="pulso-do-ar h-2 w-2 rounded-full bg-[var(--color-n-100)]" />
        <TempoNoAr inicioEm={transmissao.inicioEm} />
      </span>
    );
  }
  const [sinal, palavra, tom] = semCanal
    ? ['✕', 'Nenhum canal no ar', 'text-[var(--sig-texto)]']
    : transmissao.fase === 'parada'
      ? queda
        ? ['✕', queda, 'text-[var(--sig-texto)]']
        : ['○', 'Ensaio', 'text-[var(--ink-lo)]']
      : ['◐', transmissao.fase === 'encerrando' ? 'Encerrando…' : transmissao.fase === 'no-ar' && transmissao.jaNoAr ? 'Religando…' : 'Conectando…', 'text-[var(--ink-hi)]'];
  return (
    <span className={`${PILULA} bg-[var(--raise)] text-[var(--ink)]`}>
      <span aria-hidden="true" className={tom}>
        {sinal}
      </span>
      {/* Numa janela estreita, a pílula inteira empurrava "Entrar de novo" para fora */}
      {palavra === queda ? (
        <span>
          <span className="max-lg:sr-only">A transmissão caiu</span>
          <span aria-hidden="true" className="lg:hidden">
            Caiu
          </span>
          {queda.replace('A transmissão caiu', '')}
        </span>
      ) : semCanal ? (
        <>
          <span className="max-sm:sr-only">{palavra}</span>
          <span aria-hidden="true" className="sm:hidden">
            Sem canal
          </span>
        </>
      ) : (
        palavra
      )}
    </span>
  );
}

/** Os canais pelo nome enquanto cabem: "YouTube e Facebook"; de três em diante, quantos. */
const nomeDosCanais = (nomes: string[]) => (nomes.length <= 2 ? nomes.join(' e ') : `${nomes.length} canais`);

/**
 * A barra do console (estúdio v5): sair à esquerda, longe do que acontece ao
 * vivo; a sessão; e à direita, da menos para a mais importante, a saída, o ar,
 * os canais e UM botão principal, que é sempre o próximo passo.
 *
 * No ar, o carmim aparece (Regra do Ar) só na pílula com o tempo. "Encerrar…"
 * é um controle à parte, nunca o mesmo botão que entrou, e pergunta antes; o
 * vermelho cheio fica para a confirmação.
 */
export function BarraDoEstudio({
  sessao,
  nomesDosCanais,
  canaisLigados,
  canaisProntos,
  onCanais,
  transmissao,
  proximoPasso,
  queda,
  onEncerrar,
  onSair,
  onVoltarAosAjustes,
  mostrarVoltaAosAjustes,
  botaoVoltarRef,
  resolucao,
  onResolucao,
  mesaDeCorte,
  onMesaDeCorte,
}: BarraDoEstudioProps) {
  const idDoMotivo = useId();
  // "Entrar ao vivo" e "Encerrar…" são botões diferentes, e um sai quando o
  // outro entra: quem estava com o foco nele o levava ao <body> a cada vez que
  // a live começava ou acabava. O foco espera o próximo botão deste lugar.
  const principal = useRef<HTMLButtonElement>(null);
  const focoNoPrincipal = useRef(false);
  const doPrincipal = {
    ref: principal,
    onFocus: () => {
      focoNoPrincipal.current = true;
    },
    onBlur: (e: FocusEvent) => {
      // Ir à pergunta que ele mesmo abriu não é sair daqui: ela devolve o foco a um botão que já não existe
      if (e.relatedTarget && !e.relatedTarget.closest('dialog, [role="dialog"], [role="alertdialog"]')) focoNoPrincipal.current = false;
    },
  };
  useLayoutEffect(() => {
    if (focoNoPrincipal.current && document.activeElement === document.body) principal.current?.focus();
  }, [transmissao.fase]);

  // O menu da saída: o que o programa composto entrega, e como se opera o corte
  const itensDaSaida: ItemDeMenu[] = [
    { rotulo: 'Saída em 720p (HD)', tipo: 'radio', marcado: resolucao === '720p', onSelect: () => onResolucao('720p') },
    { rotulo: 'Saída em 1080p (Full HD)', tipo: 'radio', marcado: resolucao === '1080p', onSelect: () => onResolucao('1080p') },
    { rotulo: 'Mesa de corte (preview e Corte/Fusão)', tipo: 'checkbox', marcado: mesaDeCorte, onSelect: () => onMesaDeCorte(!mesaDeCorte) },
  ];
  const parada = transmissao.fase === 'parada';
  const noAr = transmissao.fase === 'no-ar' ? transmissao : null;
  // O carmim só acende com um canal de fato recebendo a live (Regra do Ar);
  // antes disso a barra diz que está conectando, e depois de todos caírem, que não há canal
  const acesa = !!noAr && noAr.canaisNoAr > 0;
  const semCanal = !!noAr && noAr.canaisQueDesistiram === noAr.canaisTotal;
  const contagem = !noAr
    ? ''
    : acesa
      ? `${noAr.canaisNoAr} de ${noAr.canaisTotal} ${noAr.canaisTotal === 1 ? 'canal' : 'canais'} no ar`
      : semCanal
        ? 'Nenhum canal no ar'
        : noAr.jaNoAr
          ? 'Religando os canais…'
          : 'Conectando aos canais…';
  const frase = noAr
    ? noAr.canaisComProblema > 0 && !semCanal
      ? `${contagem} · ${noAr.canaisComProblema} com problema`
      : contagem
    : `${canaisProntos} de ${canaisLigados} ${canaisLigados === 1 ? 'pronto' : 'prontos'}`;
  const sinalDosCanais = semCanal
    ? { sinal: '✕', tom: 'text-[var(--sig-texto)]' }
    : (noAr ? noAr.canaisComProblema > 0 || !acesa : canaisProntos < canaisLigados)
      ? { sinal: '▲', tom: 'text-[var(--aviso)]' }
      : { sinal: '●', tom: 'text-[var(--ok)]' };
  // Sem canal pronto, o botão principal já leva a Canais: dois botões para o mesmo lugar só disputariam
  const mostraCanais = noAr ? true : parada && canaisProntos > 0;

  // O que o leitor de tela ouve: só quando a fase muda (o tempo no ar não entra)
  const faseFalada = noAr?.subidaInstavel
    ? 'Conexão instável: a live pode cair.'
    : transmissao.fase === 'entrando'
      ? 'Entrando ao vivo…'
      : transmissao.fase === 'encerrando'
        ? 'Encerrando a transmissão…'
        : noAr
          ? acesa
            ? `Ao vivo: ${frase}.`
            : frase
          : '';

  return (
    <>
      {/* Montada sempre (uma região que nasce com o texto dentro pode não ser anunciada), em qualquer largura */}
      <p role="status" className="sr-only">
        {faseFalada}
      </p>
      <header className="flex h-14 shrink-0 items-center gap-1 pl-1 pr-2 sm:gap-3 sm:pl-2 sm:pr-3">
        <PularParaOConteudo />
        <Button variant="quiet" onClick={onSair} icon={<ArrowLeft size={18} aria-hidden="true" />} title="Sair do estúdio" className="shrink-0 px-2.5 text-[var(--ink)] max-sm:size-11 max-sm:p-0">
          <span className="max-sm:sr-only">
            Sair<span className="sr-only"> do estúdio</span>
          </span>
        </Button>
        <span aria-hidden="true" className="h-5 w-px shrink-0 bg-[var(--tecla)] max-sm:hidden" />
        <span className="shrink-0 max-sm:hidden">
          <PwStreamLogo iconSize={24} showText={false} discreto />
        </span>

        {/* Quando falta largura, o título cede primeiro, e depois os nomes dos canais. No ar, num
            celular, o lugar é do tempo e do Encerrar: o título continua para o leitor de tela */}
        <h1 id="estudio-titulo" tabIndex={-1} className={`min-w-0 shrink-[999] truncate text-base font-semibold text-[var(--ink-hi)] ${parada ? '' : 'max-sm:sr-only'}`}>
          <span className={sessao ? 'sr-only' : ''}>Estúdio{sessao && ': '}</span>
          {sessao}
        </h1>

        <div className="ml-auto flex min-w-0 items-center gap-2 max-sm:gap-1">
          {parada && (
            <Menu
              rotulo={`Saída do programa: ${resolucao}${mesaDeCorte ? ', mesa de corte ligada' : ''}`}
              itens={itensDaSaida}
              alinhar="direita"
              classeDoGatilho="hidden h-9 items-center gap-1.5 rounded-xl px-2.5 text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--fill)] hover:text-[var(--ink-hi)] cursor-pointer sm:inline-flex"
              gatilho={
                <>
                  <span className="font-mono text-sm tabular-nums">{resolucao}</span>
                  <ChevronDown size={14} aria-hidden="true" />
                </>
              }
            />
          )}
          <PilulaDoAr transmissao={transmissao} acesa={acesa} semCanal={semCanal} queda={queda} />
          {mostraCanais && (
            <Button variant="ghost" onClick={onCanais} className={`min-w-0 max-lg:min-h-11 max-sm:min-w-11 max-sm:shrink-0 max-sm:bg-transparent max-sm:px-2 max-[22.4rem]:px-0 max-sm:text-[var(--ink)] ${noAr ? '' : 'max-sm:hidden'}`}>
              <span aria-hidden="true" className={`text-xs ${sinalDosCanais.tom}`}>
                {sinalDosCanais.sinal}
              </span>
              <span className="max-w-56 truncate max-md:hidden">
                <span className="sr-only">Canais: </span>
                {nomeDosCanais(nomesDosCanais)}
              </span>
              {/* Numa janela estreita, com a live de mais de uma hora, só cabe a conta */}
              <span aria-hidden="true" className="truncate tabular-nums md:hidden">
                {noAr ? `${noAr.canaisNoAr}/${noAr.canaisTotal}` : `${nomesDosCanais.length} ${nomesDosCanais.length === 1 ? 'canal' : 'canais'}`}
              </span>
              <span className="sr-only">, {frase}</span>
            </Button>
          )}

          {parada && (
            <>
              <Button
                {...doPrincipal}
                variant={proximoPasso.primario ? 'primary' : 'ghost'}
                aria-describedby={proximoPasso.motivo ? idDoMotivo : undefined}
                title={proximoPasso.motivo}
                icon={proximoPasso.icone}
                onClick={proximoPasso.onClick}
                className={`shrink-0 max-lg:min-h-11 max-sm:hidden ${proximoPasso.entrada ? 'efeito-brilho' : ''}`}
              >
                {proximoPasso.rotulo}
              </Button>
              {proximoPasso.motivo && (
                <span id={idDoMotivo} className="sr-only">
                  {proximoPasso.motivo}
                </span>
              )}
            </>
          )}
          {noAr && (
            <Button {...doPrincipal} variant="ghost" onClick={onEncerrar} icon={<Square size={12} fill="currentColor" aria-hidden="true" className="text-[var(--sig-texto)]" />} className="shrink-0 max-lg:min-h-11 max-[22.4rem]:px-2.5">
              {/* Antes de algum canal receber, não há o que encerrar: é desistir da conexão */}
              {noAr.jaNoAr ? 'Encerrar…' : semCanal ? 'Encerrar' : 'Cancelar'}
            </Button>
          )}
        </div>
      </header>
      {mostrarVoltaAosAjustes && (
        <div className="flex min-h-11 shrink-0 items-center justify-end border-t border-[var(--line)] bg-[var(--surface)] px-3 lg:hidden">
          <AcaoDeTexto ref={botaoVoltarRef} tamanho="xs" sublinhada className="min-h-11 whitespace-nowrap" onClick={onVoltarAosAjustes}>
            Voltar aos ajustes
          </AcaoDeTexto>
        </div>
      )}
    </>
  );
}
