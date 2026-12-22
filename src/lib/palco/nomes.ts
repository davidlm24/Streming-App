import { ALTURA_DO_PALCO, umCqh, umCqw, type Caixa } from './medidas';

/**
 * Os nomes escritos sobre as pessoas no programa. Com duas pessoas ou mais na
 * tela, quem assiste não sabia quem estava falando. Sozinho, quem opera já
 * tem o banner para se apresentar, e a etiqueta seria só mais um texto.
 *
 * O preview (HTML) e o programa (canvas) usam estas mesmas medidas, como as
 * caixas das pessoas (Regra do Preview Fiel).
 */
export interface EtiquetaDoNome {
  /** O tamanho do texto, em px do palco de 1280 × 720. */
  px: number;
  /** A borda esquerda da etiqueta, ou o meio dela quando `centrada`. */
  x: number;
  /** O pé da etiqueta. */
  base: number;
  larguraMaxima: number;
  centrada: boolean;
}

/** As folgas da etiqueta, em frações do tamanho do texto. */
export const FOLGA_DA_ETIQUETA = { x: 0.6, y: 0.3, linha: 1.25 } as const;
export const alturaDaEtiqueta = (px: number) => px * (FOLGA_DA_ETIQUETA.linha + 2 * FOLGA_DA_ETIQUETA.y);

/**
 * Onde fica o nome numa caixa: embaixo à esquerda, acima do ticker quando ele
 * passa por ali. No card redondo o canto não existe, e o nome fica no meio.
 * Null numa caixa pequena demais: um nome que ninguém lê só suja a imagem.
 */
export function etiquetaDoNome(caixa: Caixa, { comTicker, redonda }: { comTicker: boolean; redonda: boolean }): EtiquetaDoNome | null {
  if (caixa.w < 110 || caixa.h < 64) return null;
  const px = Math.min(1.7 * umCqw, Math.max(13, caixa.h * 0.085));
  const folga = px * 0.6;
  const peDaCaixa = redonda ? caixa.y + caixa.h * 0.9 : caixa.y + caixa.h - folga;
  const teto = comTicker ? ALTURA_DO_PALCO - 6.5 * umCqh - folga : ALTURA_DO_PALCO;
  return {
    px,
    x: redonda ? caixa.x + caixa.w / 2 : caixa.x + folga,
    base: Math.min(peDaCaixa, teto),
    larguraMaxima: redonda ? caixa.w * 0.7 : caixa.w - 2 * folga,
    centrada: redonda,
  };
}

const NOME_MAXIMO = 32;

/**
 * O nome como vai ao ar. O convidado escreve o dele: sem quebras de linha,
 * sem caracteres invisíveis (os que invertem a direção do texto bagunçariam
 * a etiqueta) e com um tamanho máximo.
 */
export function nomeParaOAr(nome: string): string {
  const limpo = nome
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const letras = Array.from(limpo);
  return letras.length > NOME_MAXIMO ? `${letras.slice(0, NOME_MAXIMO - 1).join('').trimEnd()}…` : limpo;
}
