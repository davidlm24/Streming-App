import type { StudioSceneState } from '../types';
import { CENA_INICIAL, cenaPeloId, precisaDaTela } from './cenas';
import type { RelogioDoCronometro } from './graficos';

/**
 * O que estava no programa, guardado neste navegador, para o estúdio oferecer
 * "Repor como estava" depois de uma recarga. O estúdio continua abrindo limpo:
 * nada volta ao ar sem quem opera pedir.
 */
export interface UltimoEstudio {
  em: number;
  /** O webinar do estúdio; null no estúdio sem agenda. O que era de um não é oferecido em outro. */
  webinarId: string | null;
  cenaId: string;
  bannerId: string | null;
  tickerId: string | null;
  /** O cronômetro no programa, com o relógio dele: andando, o fim é uma hora marcada e continua valendo. */
  cronometro: { titulo: string; relogio: RelogioDoCronometro } | null;
  oferta: boolean;
}

const VALIDADE_MS = 12 * 60 * 60 * 1000;
const chave = (uid: string) => `pw_ultimo_estudio_${uid}`;

/** O retrato do programa, ou null quando ele está como o estúdio abre: não há o que repor. */
export function retratoDoPrograma(
  programa: Pick<StudioSceneState, 'sceneId' | 'graficos'>,
  relogio: RelogioDoCronometro,
  webinarId: string | null,
  agora: number,
): UltimoEstudio | null {
  const g = programa.graficos;
  const cenaId = programa.sceneId ?? CENA_INICIAL.id;
  if (cenaId === CENA_INICIAL.id && !g.banner && !g.ticker && !g.cronometro && !g.qr) return null;
  return {
    em: agora,
    webinarId,
    cenaId,
    bannerId: g.banner?.id ?? null,
    tickerId: g.ticker?.id ?? null,
    cronometro: g.cronometro ? { titulo: g.cronometro.titulo, relogio } : null,
    oferta: g.qr !== null,
  };
}

const texto = (v: unknown) => (typeof v === 'string' && v ? v : null);
const numero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** O que foi guardado, conferido campo a campo; null se for velho, de outro webinar ou não tiver o que repor. */
export function sanearUltimo(bruto: unknown, webinarId: string | null, agora: number): UltimoEstudio | null {
  if (!bruto || typeof bruto !== 'object') return null;
  const b = bruto as Record<string, unknown>;
  if (!numero(b.em) || b.em > agora + 60_000 || agora - b.em > VALIDADE_MS) return null;
  if (texto(b.webinarId) !== webinarId) return null;
  const c = b.cronometro as { titulo?: unknown; relogio?: Partial<RelogioDoCronometro> } | null | undefined;
  const r = c?.relogio;
  const cronometro =
    r && numero(r.duracao) && numero(r.restante) && (r.fimEm === null || numero(r.fimEm))
      ? { titulo: texto(c?.titulo) ?? '', relogio: { duracao: r.duracao, restante: r.restante, fimEm: r.fimEm } }
      : null;
  const ultimo: UltimoEstudio = {
    em: b.em,
    webinarId,
    cenaId: cenaPeloId(texto(b.cenaId) ?? undefined)?.id ?? CENA_INICIAL.id,
    bannerId: texto(b.bannerId),
    tickerId: texto(b.tickerId),
    cronometro,
    oferta: b.oferta === true,
  };
  const nada = ultimo.cenaId === CENA_INICIAL.id && !ultimo.bannerId && !ultimo.tickerId && !cronometro && !ultimo.oferta;
  return nada ? null : ultimo;
}

export function lerUltimo(uid: string, webinarId: string | null, agora = Date.now()): UltimoEstudio | null {
  try {
    return sanearUltimo(JSON.parse(localStorage.getItem(chave(uid)) ?? 'null'), webinarId, agora);
  } catch {
    return null;
  }
}

/** Guarda o retrato, ou apaga o guardado quando não há o que repor. */
export function guardarUltimo(uid: string, ultimo: UltimoEstudio | null) {
  try {
    if (ultimo) localStorage.setItem(chave(uid), JSON.stringify(ultimo));
    else localStorage.removeItem(chave(uid));
  } catch {
    // Sem armazenamento, a próxima visita só não oferece repor
  }
}

const lista = (itens: string[]) => (itens.length < 2 ? itens.join('') : `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`);

/**
 * O que o aviso diz que volta. Uma cena com tela não volta sozinha: o
 * navegador só compartilha a tela com um clique, e a cena entra junto com ela.
 */
export function fraseDoUltimo(u: UltimoEstudio, temTela: boolean): string {
  const cena = cenaPeloId(u.cenaId) ?? CENA_INICIAL;
  const esperaATela = precisaDaTela(cena) && !temTela;
  const itens = [
    cena.id !== CENA_INICIAL.id && !esperaATela && `a cena “${cena.nome}”`,
    u.bannerId && 'o banner',
    u.tickerId && 'o letreiro',
    u.cronometro && 'o cronômetro',
    u.oferta && 'a oferta',
  ].filter((i): i is string => !!i);
  return [
    itens.length > 0 && `Da última vez, o programa tinha ${lista(itens)}.`,
    esperaATela && `A cena “${cena.nome}” volta quando você compartilhar a tela.`,
  ]
    .filter(Boolean)
    .join(' ');
}
