import type { GeometriaDoCard } from '../../types';
import { medidasDoCard, type LayoutDoPalco } from '../cenas';

/**
 * As medidas do palco em vídeo: 1280 × 720 a 30 qps (a decisão da etapa 1;
 * 1080p vem depois, atrás de um seletor). O CSS do palco mede os gráficos em
 * fração do palco (cqw/cqh); aqui a mesma fração vira px do canvas, para o
 * vídeo composto e os monitores HTML mostrarem a mesma imagem.
 */

export const LARGURA_DO_PALCO = 1280;
export const ALTURA_DO_PALCO = 720;
export const QPS_DO_PALCO = 30;

/** 1 cqw do CSS do palco, em px do canvas. */
export const umCqw = LARGURA_DO_PALCO / 100;
/** 1 cqh do CSS do palco, em px do canvas. */
export const umCqh = ALTURA_DO_PALCO / 100;

/**
 * O CSS fixa borda e raio do card em px, desenhados num monitor de ~640 de
 * largura; o canvas tem o dobro disso, então cada px fixo dobra.
 */
export const ESCALA_DE_PX_FIXO = LARGURA_DO_PALCO / 640;

/** Os tokens que o canvas não lê do CSS (o console, escuro sempre). */
export const TINTAS_DO_PALCO = {
  palco: '#000000',
  raise: '#2C2F34',
  inkHi: '#F0F5F9',
  ink: '#D9E1EA',
  inkLo: '#A2ACB7',
  fundoDeGrafico: 'rgb(11 13 16 / 0.92)',
  textoDeGrafico: 'rgb(255 255 255)',
  textoDeGrafico2: 'rgb(255 255 255 / 0.78)',
} as const;

export interface Caixa {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A fonte dos gráficos: a mesma do palco HTML (`--font-sans`), senão o programa sai com outra letra que o preview. */
export const fonteDoPalco = (px: number, peso = 400) => `${peso} ${Math.round(px)}px "IBM Plex Sans", system-ui, sans-serif`;

/** O recorte da origem para object-fit: cover numa caixa w × h. */
export function recorteDeCapa(nw: number, nh: number, w: number, h: number) {
  const escala = Math.max(w / nw, h / nh);
  return { sx: (nw - w / escala) / 2, sy: (nh - h / escala) / 2, sw: w / escala, sh: h / escala };
}

/** A caixa de object-fit: contain dentro de outra, centrada. */
export function caixaContida(nw: number, nh: number, dentro: Caixa): Caixa {
  const escala = Math.min(dentro.w / nw, dentro.h / nh);
  const w = nw * escala;
  const h = nh * escala;
  return { x: dentro.x + (dentro.w - w) / 2, y: dentro.y + (dentro.h - h) / 2, w, h };
}

/**
 * Onde cada fonte fica quando câmera e tela dividem o palco. As margens e o
 * vão são 1,6% da largura (o p-[1.6%] e o gap-[1.6%] do palco HTML), e a
 * fonte menor fica em 16:9, centrada na altura — as contas do StudioPreview.
 */
export function caixasDaDivisao(divisao: 'metades' | 'maior-e-menor'): { primeira: Caixa; segunda: Caixa } {
  const m = 1.6 * umCqw;
  const util = LARGURA_DO_PALCO - 3 * m;
  if (divisao === 'metades') {
    const w = util / 2;
    const h = (w * 9) / 16;
    const y = (ALTURA_DO_PALCO - h) / 2;
    return { primeira: { x: m, y, w, h }, segunda: { x: m + w + m, y, w, h } };
  }
  const maior = util * 0.75;
  const menor = util - maior;
  const hMenor = (menor * 9) / 16;
  return {
    primeira: { x: m, y: m, w: maior, h: ALTURA_DO_PALCO - 2 * m },
    segunda: { x: m + maior + m, y: (ALTURA_DO_PALCO - hMenor) / 2, w: menor, h: hMenor },
  };
}

/** Quebra um texto em linhas que cabem em maxW, com a fonte já posta no contexto. */
export function quebrarLinhas(ctx: CanvasRenderingContext2D, texto: string, maxW: number): string[] {
  const palavras = texto.split(/\s+/).filter(Boolean);
  if (palavras.length === 0) return [];
  const linhas: string[] = [];
  let atual = '';
  for (const palavra of palavras) {
    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (!atual || ctx.measureText(tentativa).width <= maxW) atual = tentativa;
    else {
      linhas.push(atual);
      atual = palavra;
    }
  }
  linhas.push(atual);
  return linhas;
}

/**
 * As caixas da grade: todos no palco em caixas 16:9 iguais, como numa
 * chamada. 1 fica inteira, 2 lado a lado, 3 e 4 em duas colunas, de 5 em
 * diante em três. A última fileira incompleta fica centrada, como no Meet.
 * O preview em HTML divide os mesmos números por LARGURA/ALTURA_DO_PALCO
 * para virar porcentagem: é a MESMA grade nos dois monitores.
 */
export function caixasDaGrade(quantos: number): Caixa[] {
  const n = Math.max(1, quantos);
  if (n === 1) return [{ x: 0, y: 0, w: LARGURA_DO_PALCO, h: ALTURA_DO_PALCO }];
  const m = 1.6 * umCqw;
  const colunas = n <= 2 ? 2 : n <= 4 ? 2 : 3;
  const fileiras = Math.ceil(n / colunas);
  const larguraDaCelula = (LARGURA_DO_PALCO - m * (colunas + 1)) / colunas;
  const alturaDaCelula = (ALTURA_DO_PALCO - m * (fileiras + 1)) / fileiras;
  const caixas: Caixa[] = [];
  for (let i = 0; i < n; i++) {
    const fileira = Math.floor(i / colunas);
    const nestaFileira = Math.min(colunas, n - fileira * colunas);
    const coluna = i - fileira * colunas;
    const celula: Caixa = {
      x: (LARGURA_DO_PALCO - nestaFileira * larguraDaCelula - (nestaFileira - 1) * m) / 2 + coluna * (larguraDaCelula + m),
      y: m + fileira * (alturaDaCelula + m),
      w: larguraDaCelula,
      h: alturaDaCelula,
    };
    caixas.push(caixaContida(16, 9, celula));
  }
  return caixas;
}

/** N caixas 16:9 iguais e juntas, no meio de uma região, com as colunas que as deixam maiores. */
export function gradeNaRegiao(quantos: number, regiao: Caixa): Caixa[] {
  const m = 1.6 * umCqw;
  let w = 0;
  let colunas = 1;
  for (let c = 1; c <= quantos; c++) {
    const fileiras = Math.ceil(quantos / c);
    const cabe = Math.min((regiao.w - m * (c - 1)) / c, (((regiao.h - m * (fileiras - 1)) / fileiras) * 16) / 9);
    if (cabe > w + 0.01) {
      w = cabe;
      colunas = c;
    }
  }
  const h = (w * 9) / 16;
  const fileiras = Math.ceil(quantos / colunas);
  const y0 = regiao.y + (regiao.h - fileiras * h - (fileiras - 1) * m) / 2;
  return Array.from({ length: quantos }, (_, i) => {
    const fileira = Math.floor(i / colunas);
    const nesta = Math.min(colunas, quantos - fileira * colunas);
    const x0 = regiao.x + (regiao.w - nesta * w - (nesta - 1) * m) / 2;
    return { x: x0 + (i - fileira * colunas) * (w + m), y: y0 + fileira * (h + m), w, h };
  });
}

/** O card da câmera, em px do canvas. */
export function caixaDoCard(card: GeometriaDoCard): Caixa {
  const { largura, altura } = medidasDoCard(card);
  return {
    x: (card.x / 100) * LARGURA_DO_PALCO,
    y: (card.y / 100) * ALTURA_DO_PALCO,
    w: (largura / 100) * LARGURA_DO_PALCO,
    h: (altura / 100) * ALTURA_DO_PALCO,
  };
}

/**
 * Os cards dos convidados na cena Tela com câmera: do formato do card de quem
 * opera, saindo dele para dentro do palco. Primeiro empilhados na mesma borda,
 * que cobre menos do meio da tela; depois em colunas ao lado. Encolhem até
 * caberem todos.
 */
export function caixasDosCards(card: GeometriaDoCard, quantos: number): Caixa[] {
  const dono = caixaDoCard(card);
  const m = 1.6 * umCqw;
  const paraEsquerda = dono.x + dono.w / 2 > LARGURA_DO_PALCO / 2;
  const paraCima = dono.y + dono.h / 2 > ALTURA_DO_PALCO / 2;
  let caixas: Caixa[] = [];
  for (let escala = 1; escala > 0.1; escala -= 0.1) {
    const w = dono.w * escala;
    const h = dono.h * escala;
    caixas = [];
    for (let coluna = 0; caixas.length < quantos; coluna++) {
      const x =
        coluna === 0
          ? paraEsquerda ? dono.x + dono.w - w : dono.x
          : paraEsquerda ? dono.x - coluna * (w + m) : dono.x + dono.w + m + (coluna - 1) * (w + m);
      if (x < 0 || x + w > LARGURA_DO_PALCO) break;
      for (let fileira = 0; caixas.length < quantos; fileira++) {
        // Na borda do card, a pilha começa depois dele; ao lado, na mesma linha dele
        const y =
          coluna === 0
            ? paraCima ? dono.y - (fileira + 1) * (h + m) : dono.y + dono.h + m + fileira * (h + m)
            : paraCima ? dono.y + dono.h - h - fileira * (h + m) : dono.y + fileira * (h + m);
        if (y < 0 || y + h > ALTURA_DO_PALCO) break;
        caixas.push({ x, y, w, h });
      }
    }
    if (caixas.length === quantos) break;
  }
  return caixas;
}

/**
 * Onde ficam a tela e as pessoas quando há convidados no palco: quem opera
 * primeiro, os convidados depois. Cada cena guarda a sua ideia — a tela maior,
 * metade a metade, as pessoas maiores — e a região que era da câmera passa a
 * ser de todos. O preview e o canvas do programa usam estas mesmas caixas
 * (Regra do Preview Fiel). `emCard`: as pessoas ficam em cards sobre a tela.
 */
export function caixasComConvidados(
  layout: LayoutDoPalco,
  { temTela, convidados, card }: { temTela: boolean; convidados: number; card: GeometriaDoCard },
): { tela: Caixa | null; pessoas: Caixa[]; emCard: boolean } {
  const pessoas = convidados + 1;
  if (!temTela) return { tela: null, pessoas: caixasDaGrade(pessoas), emCard: false };
  if (layout === 'picture-in-picture' || layout === 'presentation') {
    return { tela: { x: 0, y: 0, w: LARGURA_DO_PALCO, h: ALTURA_DO_PALCO }, pessoas: [caixaDoCard(card), ...caixasDosCards(card, convidados)], emCard: true };
  }
  const m = 1.6 * umCqw;
  const naAltura = (c: Caixa): Caixa => ({ ...c, y: m, h: ALTURA_DO_PALCO - 2 * m });
  if (layout === 'dual') {
    const { primeira, segunda } = caixasDaDivisao('metades');
    return { tela: segunda, pessoas: gradeNaRegiao(pessoas, naAltura(primeira)), emCard: false };
  }
  const { primeira, segunda } = caixasDaDivisao('maior-e-menor');
  if (layout === 'camera-em-destaque') return { tela: segunda, pessoas: gradeNaRegiao(pessoas, primeira), emCard: false };
  return { tela: primeira, pessoas: gradeNaRegiao(pessoas, naAltura(segunda)), emCard: false };
}
