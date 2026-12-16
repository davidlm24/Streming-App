import type { Destination } from '../types';
import { estadoDoCanal, nomeDaPlataforma, pendenciaCurta, plataformaPeloNome } from './canais';

/**
 * Quem recebe a live, comparado com o que o webinar planejou.
 *
 * O agendamento guarda NOMES de plataforma ("YouTube", "Facebook"); quem de
 * fato recebe são os canais da conta que estão ligados e prontos (servidor e
 * chave). As duas listas podiam divergir em silêncio: um webinar planejado só
 * para o YouTube ia também para um Facebook ligado, e um planejado para o
 * Facebook sem chave simplesmente não ia. Uma regra só, lida pelo painel e
 * pela confirmação do estúdio, diz as duas coisas lado a lado.
 *
 * Nada aqui carrega a chave de um canal: o resumo vai para a tela.
 */

/** Um canal que vai receber a live. Uma plataforma pode ter vários (duas contas do YouTube). */
export interface Destinatario {
  id: string;
  plataforma: string;
  /** O nome que a pessoa deu ao canal ("Doces da Marina"), ou o da plataforma. */
  nome: string;
}

export type MotivoDaFalta = 'nao-conectado' | 'desligado' | 'incompleto';

/** Uma plataforma planejada que não vai receber a live, e por quê. */
export interface Faltando {
  plataforma: string;
  /** O nome que o webinar guardou. */
  nomePlanejado: string;
  motivo: MotivoDaFalta;
  /** O que falta, quando o canal existe mas está incompleto ("sem chave"). */
  detalhe?: string;
  /** O canal da conta para consertar, quando existe. */
  canalId?: string;
}

export interface ResumoDosDestinos {
  /** Exatamente o que a transmissão envia: ligados e prontos. */
  recebem: Destinatario[];
  /** Havia um plano para comparar (um webinar com canais). Sessão sem agenda: false. */
  temPlano: boolean;
  /** Planejados que não vão receber. */
  faltando: Faltando[];
  /** Vão receber sem estar no plano. */
  extras: Destinatario[];
  /** Nomes antigos que não correspondem a nenhuma plataforma conhecida: ficam como estão, sem palpite. */
  desconhecidas: string[];
  /** Tudo o que foi planejado vai, e nada além disso. */
  confere: boolean;
}

const nomeDoCanal = (c: Destination) => c.name?.trim() || nomeDaPlataforma(c.platform);

export function resumoDosDestinos(canais: Destination[], planejadas?: string[]): ResumoDosDestinos {
  const prontos = canais.filter((c) => estadoDoCanal(c) === 'pronto');
  const recebem = prontos.map((c) => ({ id: c.id, plataforma: c.platform, nome: nomeDoCanal(c) }));
  const nomes = (planejadas ?? []).map((n) => n.trim()).filter(Boolean);
  if (nomes.length === 0) {
    return { recebem, temPlano: false, faltando: [], extras: [], desconhecidas: [], confere: true };
  }

  const desconhecidas: string[] = [];
  const planejadasPorPlataforma = new Map<string, string>();
  for (const nome of nomes) {
    const plataforma = plataformaPeloNome(nome);
    if (!plataforma) desconhecidas.push(nome);
    else if (!planejadasPorPlataforma.has(plataforma)) planejadasPorPlataforma.set(plataforma, nome);
  }

  const faltando: Faltando[] = [];
  for (const [plataforma, nomePlanejado] of planejadasPorPlataforma) {
    if (recebem.some((r) => r.plataforma === plataforma)) continue;
    const daPlataforma = canais.filter((c) => c.platform === plataforma);
    // O mais perto de receber diz o que falta: um ligado incompleto antes de um desligado
    const incompleto = daPlataforma.find((c) => estadoDoCanal(c) === 'incompleto');
    const desligado = daPlataforma.find((c) => estadoDoCanal(c) === 'desligado');
    if (incompleto) faltando.push({ plataforma, nomePlanejado, motivo: 'incompleto', detalhe: pendenciaCurta(incompleto) ?? undefined, canalId: incompleto.id });
    else if (desligado) faltando.push({ plataforma, nomePlanejado, motivo: 'desligado', canalId: desligado.id });
    else faltando.push({ plataforma, nomePlanejado, motivo: 'nao-conectado' });
  }

  const extras = recebem.filter((r) => !planejadasPorPlataforma.has(r.plataforma));
  return {
    recebem,
    temPlano: true,
    faltando,
    extras,
    desconhecidas,
    confere: faltando.length === 0 && extras.length === 0 && desconhecidas.length === 0,
  };
}

/** O motivo em palavras curtas, para a linha do canal. */
export function fraseDaFalta(f: Faltando): string {
  if (f.motivo === 'incompleto') return f.detalhe ?? 'incompleto';
  if (f.motivo === 'desligado') return 'desligado em Canais';
  return 'não conectado';
}

/** "A", "A e B", "A, B e C". */
export function juntarNomes(nomes: string[]): string {
  if (nomes.length <= 1) return nomes[0] ?? '';
  return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
}

/** A divergência em uma frase, ou null quando o plano confere (ou não há plano). */
export function fraseDaDivergencia(r: ResumoDosDestinos): string | null {
  if (!r.temPlano || r.confere) return null;
  const partes: string[] = [];
  if (r.faltando.length) {
    partes.push(
      r.faltando.length === 1
        ? `${r.faltando[0].nomePlanejado} estava no plano e não vai receber: ${fraseDaFalta(r.faltando[0])}.`
        : `${juntarNomes(r.faltando.map((f) => f.nomePlanejado))} estavam no plano e não vão receber.`,
    );
  }
  if (r.extras.length) {
    partes.push(
      r.extras.length === 1
        ? `${r.extras[0].nome} não estava no plano e vai receber.`
        : `${juntarNomes(r.extras.map((e) => e.nome))} não estavam no plano e vão receber.`,
    );
  }
  if (r.desconhecidas.length) {
    partes.push(`O plano cita ${juntarNomes(r.desconhecidas.map((n) => `"${n}"`))}, que não é uma plataforma que o PwStreamer reconheça.`);
  }
  return partes.join(' ');
}

/**
 * Uma assinatura da lista de quem recebe e de para onde vai: muda se um canal
 * entra, sai, troca de servidor ou de chave. A confirmação do estúdio a guarda
 * ao abrir e, se ela mudar enquanto está aberta, pede a revisão de novo. A
 * chave entra só como um resumo (FNV-1a de 32 bits): nenhum pedaço dela fica
 * num estado da tela.
 */
export function assinaturaDosDestinos(canais: Destination[]): string {
  return canais
    .filter((c) => estadoDoCanal(c) === 'pronto')
    .map((c) => `${c.id}|${c.streamUrl!.trim()}|${resumoDaChave(c.streamKey!.trim())}|${nomeDoCanal(c)}`)
    .sort()
    .join('\n');
}

function resumoDaChave(chave: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < chave.length; i++) {
    h ^= chave.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16);
}
