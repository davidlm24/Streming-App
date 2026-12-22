import { formatarTempo } from './graficos';

/**
 * Uma live que estava no ar e caiu sem ninguém pedir. Fica no estúdio até a
 * pessoa entrar de novo ou dispensar o aviso: antes só um aviso de seis
 * segundos dizia, e quem olhava os slides seguia falando para ninguém.
 */
export interface QuedaDaLive {
  /** Date.now() da queda. */
  em: number;
  /** Por que caiu, na frase do transmissor ou do motor. */
  motivo: string;
  /** Quanto tempo a live ficou no ar, em segundos. */
  duracaoS: number;
}

/** "A transmissão caiu às 14:32": curta, para a pílula e o começo das frases. */
export function tituloDaQueda(queda: QuedaDaLive): string {
  const hora = new Date(queda.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return `A transmissão caiu às ${hora}`;
}

/** A frase inteira; `falhaAoVoltar` é a tentativa de entrar de novo que também não entrou. */
export function fraseDaQueda(queda: QuedaDaLive, falhaAoVoltar: string | null = null): string {
  const tempo = queda.duracaoS > 0 ? `, depois de ${formatarTempo(queda.duracaoS)} no ar` : '';
  const volta = falhaAoVoltar ? ` A tentativa de voltar não entrou: ${falhaAoVoltar}` : '';
  return `${tituloDaQueda(queda)}${tempo}. ${queda.motivo} Os canais não estão recebendo a live.${volta}`;
}
