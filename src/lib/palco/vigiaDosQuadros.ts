import { QPS_DO_PALCO } from './medidas';

/**
 * O ritmo do programa, lido pelo intervalo entre dois quadros desenhados. O
 * vidro do estúdio custa trabalho de tela; quando o programa começa a perder
 * quadros, o estúdio troca o vidro pelo sólido (lib/materialDoEstudio). Diz
 * que o laço está atrasado, não por quê, e não vê o que se perde depois do
 * desenho, no `captureStream` ou no codificador.
 *
 * Mede dentro do laço, trinta vezes por segundo: só números e booleanos, sem
 * criar nada a cada quadro.
 */

/**
 * Daqui para cima o quadro atrasou: 45 ms, 1,35 do período do palco.
 *
 * O laço só desenha nos tiques da tela e recusa os que vêm a menos de 32,33 ms
 * do último quadro. Por isso o intervalo normal depende da tela:
 *
 *   Tela                  Normal    Quadros/s   Com um tique perdido
 *   60, 90, 120, 240 Hz   33,3 ms   30          50,0 / 44,4 / 41,7 / 37,5
 *   144 Hz                34,7 ms   28,8        41,7
 *   165 Hz                36,4 ms   27,5        42,4
 *   50, 75, 100 Hz        40,0 ms   25          60,0 / 53,3 / 50,0
 *   24 Hz                 41,7 ms   24          83,3
 *   40 Hz (31 a 44)       50,0 ms   20          75,0
 *   64 Hz (62 a 66)       46,9 ms   21,3        62,5
 *
 * Nunca comparar a taxa com 30: uma tela de 75 Hz sem problema nenhum desenha
 * 25. E nunca usar 50 ms: em 60 Hz um tique perdido dá exatamente 50,0, e o
 * arredondamento decidiria. Em 45 o intervalo normal passa nas telas comuns, e
 * o tique perdido em 50, 60, 75 e 100 Hz conta.
 *
 * As duas últimas linhas ficam de fora, e é um limite aceito: nessas faixas o
 * portão de 30 qps do próprio laço estica o intervalo normal para além de 45.
 * O programa ali desenha no máximo uns 22 quadros por segundo, todo quadro
 * conta como atrasado, o vigia acusa uns 8 s depois de o estúdio abrir e o
 * estúdio fica no sólido. Nessas telas o total de atrasados não diz nada.
 *
 * De 90 Hz para cima, menos entre 93 e 111 e entre 124 e 133, um tique perdido
 * não conta: o atraso é de menos de meio quadro do programa. Mas perdido em
 * TODO quadro ele também não conta, e o programa cai para 22 a 28 quadros por
 * segundo, conforme a tela, com zero atrasados. Quem mede lê a taxa de verdade
 * em `quadros / tempoMs`.
 */
export const QUADRO_ATRASADO_MS = (1.35 * 1000) / QPS_DO_PALCO;
/** A janela fecha por tempo, não por número de quadros: quem atrasa desenha menos deles. */
export const JANELA_MS = 1_000;
/** A parte dos quadros da janela que, atrasada, faz dela uma janela ruim. */
export const PARTE_ATRASADA = 0.2;
/**
 * A parte do TEMPO da janela passada em quadros atrasados que também faz dela
 * uma janela ruim. Só pela conta de quadros, um que segura a imagem por 700 ms
 * vale um, e os bons em volta dele o absolvem. Um terço deixa passar o tropeço
 * de 150 ms por segundo e pega o congelamento de meio segundo.
 */
export const TEMPO_ATRASADO = 1 / 3;
/** Quantas janelas ruins em seguida são sobrecarga: um tropeço isolado não é. */
export const JANELAS_RUINS_SEGUIDAS = 3;
/** Abrir o estúdio já pesa (câmera, fontes, primeiros renders): o começo não é julgado. */
export const AQUECIMENTO_MS = 5_000;
/**
 * Acima disto não é atraso, é parada, e ela sozinha vale uma janela ruim: a
 * máquina que congela por mais de um segundo, solta e congela de novo é a que
 * mais perde quadros. Uma parada isolada (um diálogo nativo) não acusa nada.
 */
export const PARADA_MS = 1_000;
/** Acima disto o computador dormiu ou um depurador segurou a página, o que não diz nada da carga: a contagem recomeça. */
export const SONO_MS = 5_000;

/** O que o vigia contou desde que começou a julgar, passado o aquecimento. */
export interface TotaisDosQuadros {
  quadros: number;
  atrasados: number;
  piorIntervaloMs: number;
  /** A soma dos intervalos dos mesmos quadros: `quadros / (tempoMs / 1000)` é a taxa de verdade. */
  tempoMs: number;
}

/** Guarda a contagem entre um quadro e outro. Quem chama só passa os quadros do rAF. */
export class VigiaDosQuadros {
  /** Uma vez verdadeiro, fica até o zerar(): trocar de material no meio da live, de novo, custaria mais quadros. */
  sobCarga = false;
  quadros = 0;
  atrasados = 0;
  piorIntervaloMs = 0;
  tempoMs = 0;

  private pularProximo = false;
  /** O instante do primeiro quadro, de onde o aquecimento conta; -1 antes dele. */
  private inicioEm = -1;
  private janelaDesde = 0;
  private quadrosDaJanela = 0;
  private atrasadosDaJanela = 0;
  /** A soma dos intervalos dos quadros atrasados da janela aberta. */
  private tempoAtrasadoDaJanela = 0;
  private janelasRuins = 0;

  /** `intervalo`: do último quadro desenhado até este. Devolve se o programa está perdendo quadros. */
  medir(intervalo: number, agora: number): boolean {
    if (this.inicioEm < 0) this.inicioEm = agora;
    if (this.pularProximo || agora - this.inicioEm < AQUECIMENTO_MS) {
      this.pularProximo = false;
      this.recomecar(agora);
      return this.sobCarga;
    }

    const atrasou = intervalo > QUADRO_ATRASADO_MS;
    this.quadros += 1;
    this.tempoMs += intervalo;
    if (atrasou) this.atrasados += 1;
    if (intervalo > this.piorIntervaloMs) this.piorIntervaloMs = intervalo;

    // A parada e o sono entram nos totais, que são para quem mede; só a parada pesa na sobrecarga
    if (intervalo > SONO_MS) {
      this.recomecar(agora);
      return this.sobCarga;
    }
    if (intervalo > PARADA_MS) {
      this.fecharJanela(true, agora);
      return this.sobCarga;
    }

    this.quadrosDaJanela += 1;
    if (atrasou) {
      this.atrasadosDaJanela += 1;
      this.tempoAtrasadoDaJanela += intervalo;
    }
    const duracao = agora - this.janelaDesde;
    if (duracao >= JANELA_MS) {
      const ruimPelosQuadros = this.atrasadosDaJanela >= this.quadrosDaJanela * PARTE_ATRASADA;
      const ruimPeloTempo = this.tempoAtrasadoDaJanela >= duracao * TEMPO_ATRASADO;
      this.fecharJanela(ruimPelosQuadros || ruimPeloTempo, agora);
    }
    return this.sobCarga;
  }

  /** O próximo intervalo não é do ritmo do laço: ele acabou de ligar ou trocou de relógio. */
  ignorarProximo() {
    this.pularProximo = true;
  }

  /** Volta ao começo, com o aquecimento e os totais: o compositor foi solto. */
  zerar() {
    this.sobCarga = false;
    this.quadros = 0;
    this.atrasados = 0;
    this.piorIntervaloMs = 0;
    this.tempoMs = 0;
    this.pularProximo = false;
    this.inicioEm = -1;
    this.recomecar(0);
  }

  /** Uma janela boa zera a conta das ruins; a terceira ruim em seguida é sobrecarga. */
  private fecharJanela(ruim: boolean, agora: number) {
    this.janelasRuins = ruim ? this.janelasRuins + 1 : 0;
    if (this.janelasRuins >= JANELAS_RUINS_SEGUIDAS) this.sobCarga = true;
    this.abrirJanela(agora);
  }

  /** Um buraco no tempo: a janela aberta não vale, e as ruins de antes dele não são "em seguida" às de depois. */
  private recomecar(agora: number) {
    this.janelasRuins = 0;
    this.abrirJanela(agora);
  }

  private abrirJanela(agora: number) {
    this.janelaDesde = agora;
    this.quadrosDaJanela = 0;
    this.atrasadosDaJanela = 0;
    this.tempoAtrasadoDaJanela = 0;
  }
}
