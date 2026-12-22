import { Check, Minus } from 'lucide-react';
import { fraseDaFalha, type FalhaDoAparelho, type LeituraDaCaptura } from '../lib/captura';
import { CENAS } from '../lib/cenas';
import { Button } from './ui/Button';
import { LinhaDeEstado } from './ui/LinhaDeEstado';
import { Switch } from './ui/Switch';
import { SecaoDoPainel } from './PecasDoPainel';

/** O que o estúdio sabe do que está pronto, e os consertos. */
export interface SituacaoDoEstudio {
  camera: LeituraDaCaptura['camera'];
  cameraDesligada: boolean;
  onLigarCamera: () => void;
  microfone: LeituraDaCaptura['microfone'];
  mudo: boolean;
  onLigarMicrofone: () => void;
  /** Por que cada aparelho não veio, quando não veio. */
  falhaDaCamera: FalhaDoAparelho | null;
  falhaDoMicrofone: FalhaDoAparelho | null;
  /** Pede câmera e microfone de novo, sem sair do estúdio. */
  onTentarDeNovo: () => void;
  tentando: boolean;
  /** O navegador ainda mostra o pedido de permissão: nada falhou ainda. */
  esperando: boolean;
  canaisLigados: number;
  canaisProntos: number;
  /** No ar, quantos canais caíram ou estão religando. */
  canaisComProblema: number;
  /** O servidor não transmite: nenhum canal adianta. */
  servidorFora: boolean;
  /** Presente só quando o impedimento é a falta de um plano. */
  onVerPlanos?: () => void;
  /** Por que a última tentativa de entrar ao vivo não entrou, até a próxima. */
  falhaAoEntrar: string | null;
  /** A frase da live que caiu no ar, até entrar de novo ou dispensar. */
  queda: string | null;
  /** Ausente num celular: de lá não se começa uma live. */
  onEntrarDeNovo?: () => void;
  /** No ar, com a internet sem dar conta de enviar o vídeo. */
  subidaInstavel: boolean;
  /** Há uma transmissão em curso. */
  noAr: boolean;
  /** O formulário de Canais: conectar ou consertar. */
  onCanais: () => void;
}

/** Algo que atrapalha uma boa live, com um conserto só. */
export interface Pendencia {
  id: string;
  titulo: string;
  frase: string;
  acao?: { rotulo: string; onClick: () => void; ocupada?: boolean };
}

/**
 * O que falta agora, do mais urgente ao menos. É uma lista só para o painel
 * (os cartões) e para o trilho (o sinal no Preparar): os dois não podem
 * discordar. Sem nada nela, está tudo pronto.
 */
export function pendenciasDoEstudio(s: SituacaoDoEstudio): Pendencia[] {
  const tentar = { rotulo: s.tentando ? 'Tentando…' : 'Tentar de novo', onClick: s.onTentarDeNovo, ocupada: s.tentando };
  const faltamCanais = s.canaisLigados - s.canaisProntos;
  const semOsDois = !s.microfone && !s.camera && !s.esperando && s.falhaDoMicrofone === s.falhaDaCamera;
  const lista: (Pendencia | false)[] = [
    s.noAr && s.subidaInstavel && {
      id: 'subida',
      titulo: 'Conexão instável',
      frase: 'A live pode cair: a internet não está dando conta de enviar o vídeo. Feche o que mais a estiver usando.',
    },
    !s.noAr && !!s.queda && { id: 'queda', titulo: 'A transmissão caiu', frase: s.queda, acao: s.onEntrarDeNovo && { rotulo: 'Entrar de novo', onClick: s.onEntrarDeNovo } },
    !s.noAr && !s.queda && !!s.falhaAoEntrar && {
      id: 'entrada',
      titulo: 'A última tentativa não entrou no ar',
      frase: s.falhaAoEntrar,
      acao: s.onEntrarDeNovo && { rotulo: 'Tentar entrar de novo', onClick: s.onEntrarDeNovo },
    },
    // Os dois pelo mesmo motivo (o navegador negou, quase sempre) têm um conserto só
    semOsDois && { id: 'aparelhos', titulo: 'Sem câmera e microfone', frase: fraseDaFalha('os-dois', s.falhaDaCamera ?? 'outro'), acao: tentar },
    !s.microfone && !s.esperando && !semOsDois && { id: 'microfone', titulo: 'Sem microfone', frase: fraseDaFalha('microfone', s.falhaDoMicrofone ?? 'outro'), acao: tentar },
    !!s.microfone && s.mudo && { id: 'mudo', titulo: 'Microfone mudo', frase: 'O público não vai ouvir você.', acao: { rotulo: 'Ligar o microfone', onClick: s.onLigarMicrofone } },
    !s.camera && !s.esperando && !semOsDois && { id: 'camera', titulo: 'Sem câmera', frase: fraseDaFalha('camera', s.falhaDaCamera ?? 'outro'), acao: tentar },
    !!s.camera && s.cameraDesligada && {
      id: 'sem-video',
      titulo: 'Câmera desligada',
      frase: 'O programa mostra o seu nome no lugar da imagem.',
      acao: { rotulo: 'Ligar a câmera', onClick: s.onLigarCamera },
    },
    s.servidorFora && {
      id: 'servidor',
      titulo: 'Sem transmissão neste servidor',
      frase: 'A transmissão para os canais ainda não está configurada aqui. O estúdio ensaia e grava neste computador.',
    },
    !!s.onVerPlanos && {
      id: 'plano',
      titulo: 'Sem um plano ativo',
      frase: 'Entrar ao vivo precisa de um plano. Até lá, o estúdio ensaia e grava neste computador.',
      acao: { rotulo: 'Ver planos', onClick: s.onVerPlanos },
    },
    !s.noAr && s.canaisLigados === 0 && { id: 'canais', titulo: 'Nenhum canal ligado', frase: 'Sem um canal, a live não chega a ninguém.', acao: { rotulo: 'Ligar um canal', onClick: s.onCanais } },
    !s.noAr && s.canaisLigados > 0 && faltamCanais > 0 && {
      id: 'canal-incompleto',
      titulo: faltamCanais === 1 ? 'Um canal incompleto' : `${faltamCanais} canais incompletos`,
      frase: `Falta o servidor ou a chave de ${faltamCanais === 1 ? 'um canal ligado' : `${faltamCanais} canais ligados`}. ${s.canaisProntos === 0 ? 'Sem isso, a live não chega a ninguém.' : 'Os outros recebem a live.'}`,
      acao: { rotulo: faltamCanais === 1 ? 'Completar o canal' : 'Completar os canais', onClick: s.onCanais },
    },
  ];
  return lista.filter((p): p is Pendencia => !!p);
}

const PRONTO = <Check size={18} aria-hidden="true" className="text-[var(--ok)]" />;
const ATENCAO = (
  <span aria-hidden="true" className="text-xs text-[var(--aviso)]">
    ▲
  </span>
);
const OPCIONAL = <Minus size={14} aria-hidden="true" className="text-[var(--ink-lo)]" />;

/**
 * Preparar: primeiro o que falta, em cartões com um conserto cada; depois o
 * que está pronto, em linhas que abrem os ajustes. É a primeira ferramenta
 * aberta ao entrar. Antes eram cinco itens do mesmo peso, com um parágrafo
 * cada, e a explicação da mesa e dos atalhos embaixo de todos: agora a
 * explicação tem a página dela.
 */
export function PainelPreparo({
  situacao,
  pendencias,
  compartilhando,
  podeCompartilhar,
  onCompartilhar,
  onRevisarCanais,
  onAbrir,
}: {
  situacao: SituacaoDoEstudio;
  pendencias: Pendencia[];
  compartilhando: boolean;
  podeCompartilhar: boolean;
  onCompartilhar: () => void;
  /** Quem vai receber a live (ou está recebendo), com os canais prontos. */
  onRevisarCanais: () => void;
  onAbrir: (pagina: 'camera' | 'quadro' | 'audio' | 'ajuda') => void;
}) {
  const { camera, cameraDesligada, microfone, mudo, canaisLigados, canaisProntos, canaisComProblema, esperando, noAr } = situacao;

  return (
    <div className="flex flex-1 flex-col gap-3 px-3 pb-3">
      {pendencias.length > 0 && (
        <ul aria-label="O que falta" className="flex flex-col gap-2">
          {pendencias.map((p) => (
            <li key={p.id} className="flex flex-col gap-2.5 rounded-2xl border border-[var(--aviso-line)] bg-[var(--aviso-fill)] p-3">
              <div>
                <h3 className="text-sm font-semibold text-[var(--ink-hi)]">
                  <span aria-hidden="true" className="mr-1 text-xs text-[var(--aviso)]">
                    ▲
                  </span>
                  {p.titulo}
                </h3>
                <p className="mt-1 text-pretty text-xs text-[var(--ink)]">{p.frase}</p>
              </div>
              {p.acao && (
                <Button variant="ghost" onClick={p.acao.onClick} aria-disabled={p.acao.ocupada || undefined} className="w-full max-lg:min-h-11">
                  {p.acao.rotulo}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      <ul aria-label="Aparelhos, canais e tela" className="divide-y divide-[var(--line)]">
        {/* Mudo ou desligada, a linha fica: é por ela que se chega aos ajustes do aparelho */}
        {(camera || esperando) && (
          <li>
            <LinhaDeEstado
              sinal={!camera ? OPCIONAL : cameraDesligada ? ATENCAO : PRONTO}
              rotulo="Câmera"
              valor={!camera ? 'Esperando o navegador' : cameraDesligada ? 'Desligada' : camera.nome || 'Sem nome'}
              detalhe="Abrir os ajustes"
              abre="camera"
              onClick={() => onAbrir('camera')}
            />
          </li>
        )}
        {(microfone || esperando) && (
          <li>
            <LinhaDeEstado
              sinal={!microfone ? OPCIONAL : mudo ? ATENCAO : PRONTO}
              rotulo="Microfone"
              valor={!microfone ? 'Esperando o navegador' : mudo ? 'Mudo' : microfone.nome || 'Sem nome'}
              detalhe="Abrir os ajustes"
              abre="audio"
              onClick={() => onAbrir('audio')}
            />
          </li>
        )}
        {canaisProntos > 0 && (
          <li>
            <LinhaDeEstado
              sinal={canaisComProblema > 0 ? ATENCAO : canaisProntos === canaisLigados ? PRONTO : OPCIONAL}
              rotulo="Canais"
              valor={canaisComProblema > 0 ? `${canaisComProblema} com problema` : canaisProntos === canaisLigados ? `${canaisLigados} ${canaisLigados === 1 ? 'ligado' : 'ligados'}` : `${canaisProntos} de ${canaisLigados} prontos`}
              detalhe={noAr ? 'Ver como cada um está' : 'Ver quem vai receber a live'}
              onClick={onRevisarCanais}
            />
          </li>
        )}
        {(compartilhando || podeCompartilhar) && (
          <li>
            {/* Ligada, a linha não se clica: um toque nela tirava a tela do ar sem dizer que ia */}
            {compartilhando ? (
              <div className="flex min-h-11 items-center gap-2.5 px-1 text-sm">
                <span className="flex w-4.5 shrink-0 justify-center">{PRONTO}</span>
                <span className="text-[var(--ink-hi)]">Tela</span>
                <Button variant="ghost" size="sm" onClick={onCompartilhar} className="ml-auto max-lg:min-h-11">
                  Parar de compartilhar
                </Button>
              </div>
            ) : (
              <LinhaDeEstado sinal={OPCIONAL} rotulo="Tela" valor="Opcional" detalhe="Compartilhar a tela" onClick={onCompartilhar} />
            )}
          </li>
        )}
      </ul>

      {/* No celular não há "Entrar ao vivo" na barra: é aqui que se diz onde ele fica */}
      {!noAr && <p className="px-1 text-pretty text-xs text-[var(--ink-lo)] sm:hidden">Para entrar ao vivo, abra o estúdio num computador. Aqui você ensaia, grava e acompanha.</p>}

      <ul aria-label="Ajustes e ajuda" className="mt-auto divide-y divide-[var(--line)]">
        <li>
          <LinhaDeEstado rotulo="Fundo e enquadramento" abre="quadro" onClick={() => onAbrir('quadro')} />
        </li>
        <li>
          <LinhaDeEstado rotulo="Ajuda e atalhos" abre="ajuda" onClick={() => onAbrir('ajuda')} />
        </li>
      </ul>
    </div>
  );
}

/** Ajuda e atalhos: o que as palavras da mesa querem dizer, o corte e o teclado. */
export function PainelDeAjuda({
  mesaDeCorte,
  onMesaDeCorte,
  letrasLigadas,
  onLetras,
}: {
  /** A mesa de corte (preview + Corte/Fusão) ligada. */
  mesaDeCorte: boolean;
  onMesaDeCorte: (ligada: boolean) => void;
  /** Os atalhos de uma letra (M e V) ligados. */
  letrasLigadas: boolean;
  onLetras: (ligadas: boolean) => void;
}) {
  return (
    <div className="pb-6">
      <SecaoDoPainel titulo="Como a mesa funciona">
        <dl className="space-y-2 text-pretty text-xs text-[var(--ink-lo)]">
          <div>
            <dt className="inline font-medium text-[var(--ink-hi)]">Programa</dt>
            <dd className="inline"> é a saída: o que vai aos canais e o que a gravação registra.</dd>
          </div>
          <div>
            <dt className="inline font-medium text-[var(--ink-hi)]">Palco</dt>
            <dd className="inline"> é quem aparece no programa. No bastidor, a pessoa conversa com você e o público não a vê nem ouve.</dd>
          </div>
          {!mesaDeCorte && (
            <div>
              <dt className="inline font-medium text-[var(--ink-hi)]">Cenas e gráficos</dt>
              <dd className="inline"> mudam o programa no instante em que você os escolhe.</dd>
            </div>
          )}
        </dl>
      </SecaoDoPainel>
      <SecaoDoPainel
        titulo="Mesa de corte"
        dica="Mostra um preview ao lado do programa: o que você escolhe entra nele primeiro, e só vai ao programa com Corte (na hora) ou Fusão (dissolvendo)."
        acao={<Switch checked={mesaDeCorte} onChange={onMesaDeCorte} rotulo="Mesa de corte" />}
      />
      {/* No celular não há teclado para eles */}
      <div className="border-t border-[var(--line)] max-sm:hidden">
        <SecaoDoPainel
          titulo="Teclas M e V"
          dica="Não agem enquanto você escreve num campo."
          acao={<Switch checked={letrasLigadas} onChange={onLetras} rotulo="Usar as teclas M e V" />}
        >
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs text-[var(--ink-lo)]">
            <dt className={`font-mono ${letrasLigadas ? 'text-[var(--ink-hi)]' : ''}`}>M</dt>
            <dd>liga e silencia o microfone{letrasLigadas ? '' : ' (desligado)'}</dd>
            <dt className={`font-mono ${letrasLigadas ? 'text-[var(--ink-hi)]' : ''}`}>V</dt>
            <dd>liga e desliga a câmera{letrasLigadas ? '' : ' (desligado)'}</dd>
            <dt className="font-mono text-[var(--ink-hi)]">Alt + 1 a {CENAS.length}</dt>
            <dd>escolhe a cena, na ordem em que aparecem</dd>
          </dl>
        </SecaoDoPainel>
      </div>
    </div>
  );
}
