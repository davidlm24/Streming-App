/**
 * A subida da live, lida pelo que ainda espera na conexão com o motor. Sem
 * isto, uma internet que não dá conta só aparecia no fim: o "No ar" seguia
 * normal até a fila encher e a live cair em todos os canais.
 */
export type SituacaoDaSubida = 'boa' | 'instavel';

/** O que pode ficar à espera na conexão (uns 8 s de vídeo) antes de a subida ser dada como parada. */
export const FILA_MAXIMA_BYTES = 4 * 1024 * 1024;
/** Daqui para cima a subida está atrasada (uns 2 s de vídeo): avisa bem antes do limite. */
export const FILA_INSTAVEL_BYTES = 1024 * 1024;
/** Daqui para baixo a fila é a de sempre: um pedaço, no máximo, ainda saindo. */
export const FILA_BOA_BYTES = 256 * 1024;
/** Quanto a fila precisa seguir baixa para o aviso sair: sem isto, ele piscaria. */
export const CALMA_MS = 5_000;

/** Guarda a situação entre uma leitura e outra da fila (uma leitura por pedaço enviado). */
export class VigiaDaSubida {
  situacao: SituacaoDaSubida = 'boa';
  private baixaDesde: number | null = null;

  medir(bytesNaFila: number, agora: number): SituacaoDaSubida {
    if (bytesNaFila >= FILA_INSTAVEL_BYTES) {
      this.situacao = 'instavel';
      this.baixaDesde = null;
    } else if (this.situacao === 'instavel') {
      if (bytesNaFila > FILA_BOA_BYTES) this.baixaDesde = null;
      else {
        this.baixaDesde ??= agora;
        if (agora - this.baixaDesde >= CALMA_MS) {
          this.situacao = 'boa';
          this.baixaDesde = null;
        }
      }
    }
    return this.situacao;
  }
}
