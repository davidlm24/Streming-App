import type { EstadoDoDestino } from '../server/protocoloDoMotor';

/**
 * Um canal durante a transmissão, como o estúdio o guarda: o estado que o
 * motor mandou por último, o motivo que veio junto e desde quando ele está
 * assim. O "desde" é o que separa um canal que está conectando de um que não
 * responde há meio minuto.
 */
export interface CanalDaLive {
  id: string;
  nome: string;
  estado: EstadoDoDestino;
  detalhe?: string;
  /** Date.now() da última troca de estado. */
  desde: number;
}

/** Quanto "conectando" é normal: depois disso a tela diz que o canal não respondeu. */
export const CONECTANDO_NORMAL_MS = 15_000;

export type TomDoCanal = 'ok' | 'esperando' | 'atencao' | 'falha';

export interface LeituraDoCanal {
  /** A palavra curta, ao lado do nome. */
  palavra: string;
  /** O que está acontecendo e o que fazer, numa frase. */
  frase: string;
  tom: TomDoCanal;
}

/** O estado novo de um canal; o "desde" só reinicia quando o estado muda de fato. */
export function mudarCanal(canal: CanalDaLive, estado: EstadoDoDestino, detalhe: string | undefined, agora: number): CanalDaLive {
  return { ...canal, estado, detalhe: detalhe ?? (estado === canal.estado ? canal.detalhe : undefined), desde: estado === canal.estado ? canal.desde : agora };
}

/** "8 s", "1 min 5 s", "12 min". */
export function duracaoCurta(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return `${s} s`;
  const min = Math.floor(s / 60);
  const resto = s % 60;
  return min >= 10 || resto === 0 ? `${min} min` : `${min} min ${resto} s`;
}

/** O que a tela diz de um canal da live, agora. */
export function leituraDoCanal(canal: CanalDaLive, agora: number): LeituraDoCanal {
  const ha = duracaoCurta(agora - canal.desde);
  const motivo = canal.detalhe?.trim();
  switch (canal.estado) {
    case 'no-ar':
      return { palavra: 'no ar', frase: `Recebendo a live há ${ha}.`, tom: 'ok' };
    case 'conectando':
      if (agora - canal.desde < CONECTANDO_NORMAL_MS && !motivo) {
        return { palavra: 'conectando', frase: 'Abrindo a conexão com o servidor do canal.', tom: 'esperando' };
      }
      return {
        palavra: 'sem resposta',
        frase: `${motivo ?? 'O servidor do canal ainda não respondeu.'} Tentando há ${ha}; o servidor insiste algumas vezes antes de desistir.`,
        tom: 'atencao',
      };
    case 'reconectando':
      return {
        palavra: 'religando',
        frase: `${motivo ?? 'A conexão com o canal caiu.'} Religando há ${ha}; o servidor insiste algumas vezes antes de desistir.`,
        tom: 'atencao',
      };
    case 'falhou':
      return {
        palavra: 'caiu',
        frase: `${motivo ?? 'O servidor desistiu deste canal.'} Ele não volta nesta live: para tentar de novo, encerre, confira o servidor e a chave em Canais e entre outra vez.`,
        tom: 'falha',
      };
    case 'parado':
      return { palavra: 'parado', frase: 'Este canal não recebe mais a live.', tom: 'esperando' };
  }
}

/** O resumo para o botão da barra: quantos no ar, e se algum precisa de atenção. */
export function resumoDosCanais(canais: CanalDaLive[], agora: number): { noAr: number; total: number; comProblema: number } {
  const leituras = canais.map((c) => leituraDoCanal(c, agora));
  return {
    noAr: canais.filter((c) => c.estado === 'no-ar').length,
    total: canais.length,
    comProblema: leituras.filter((l) => l.tom === 'atencao' || l.tom === 'falha').length,
  };
}
