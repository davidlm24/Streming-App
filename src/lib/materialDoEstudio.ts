/**
 * De que são feitas as superfícies do estúdio. O sólido é o padrão, escrito no
 * CSS sem atributo nenhum; o vidro só vale quando nada pede o contrário.
 */
export type MaterialDoEstudio = 'vidro' | 'solido';

export interface CondicoesDoMaterial {
  /** As três colunas (lg). Abaixo delas a página rola por baixo das barras presas. */
  telaLarga: boolean;
  /** O sistema pede menos transparência. */
  menosTransparencia: boolean;
  /** O sistema pede mais contraste. */
  maisContraste: boolean;
  /** O programa está perdendo quadros (lib/palco/vigiaDosQuadros): a imagem no ar vem antes do vidro. */
  perdendoQuadros: boolean;
}

export function materialDoEstudio({ telaLarga, menosTransparencia, maisContraste, perdendoQuadros }: CondicoesDoMaterial): MaterialDoEstudio {
  return telaLarga && !menosTransparencia && !maisContraste && !perdendoQuadros ? 'vidro' : 'solido';
}
