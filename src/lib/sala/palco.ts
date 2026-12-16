import type { PalcoDaSala, PessoaDaSala } from './malha';

/**
 * Onde o convidado está, pelo que quem opera contou à sala (PalcoDaSala, na
 * presença). O convidado não tem outro jeito de saber se o público o vê.
 *
 * - `sem-anfitriao`: quem opera ainda não abriu o estúdio.
 * - `desconhecida`: quem opera está numa versão que não conta o palco.
 * - `bastidor`: na conversa, fora do programa.
 * - `no-palco`: posto no palco, mas o programa ainda não o mostra (a mesa de corte espera o corte).
 * - `no-programa`: o programa o mostra, sem live nem gravação.
 * - `gravando`: o programa o mostra e está sendo gravado, sem live.
 * - `no-ar`: o programa o mostra e chega a pelo menos um canal.
 */
export type SituacaoDoConvidado = 'sem-anfitriao' | 'desconhecida' | 'bastidor' | 'no-palco' | 'no-programa' | 'gravando' | 'no-ar';

export function situacaoDoConvidado(meuId: string, pessoas: PessoaDaSala[]): SituacaoDoConvidado {
  const anfitrioes = pessoas.filter((p) => p.anfitriao);
  if (anfitrioes.length === 0) return 'sem-anfitriao';
  const palcos = anfitrioes.map((p) => p.palco).filter((p): p is PalcoDaSala => p !== null);
  if (palcos.length === 0) return 'desconhecida';
  // Duas abas de quem opera: vale a que mais expõe o convidado. Dizer "no ar"
  // a mais é um susto; dizer "fora do ar" a mais é falar sem saber que é ouvido.
  const programas = palcos.filter((p) => p.noPrograma.includes(meuId));
  if (programas.some((p) => p.aoVivo)) return 'no-ar';
  if (programas.some((p) => p.gravando)) return 'gravando';
  if (programas.length > 0) return 'no-programa';
  if (palcos.some((p) => p.noPalco.includes(meuId))) return 'no-palco';
  return 'bastidor';
}

/** O que a página do convidado diz de cada situação: a palavra curta e a frase. */
export const FRASE_DA_SITUACAO: Record<Exclude<SituacaoDoConvidado, 'sem-anfitriao' | 'desconhecida'>, { titulo: string; frase: string }> = {
  bastidor: { titulo: 'Bastidor', frase: 'Você está na conversa, fora do ar. O público não vê nem ouve você.' },
  'no-palco': { titulo: 'No palco, fora do ar', frase: 'Você entra no programa no próximo corte de quem opera. Por enquanto o público não vê nem ouve você.' },
  'no-programa': { titulo: 'No programa, fora do ar', frase: 'Você aparece no programa, mas a live não começou e nada está sendo gravado.' },
  gravando: { titulo: 'Gravando', frase: 'Você aparece no programa, e ele está sendo gravado. A live ainda não começou.' },
  'no-ar': { titulo: 'No ar', frase: 'O público está vendo e ouvindo você agora.' },
};

/**
 * O aviso a quem opera quando um convidado sai da sala. Só quem estava no
 * palco ou no programa rende aviso: quem saiu do bastidor não muda nada no ar.
 */
export function avisoDeSaida(saida: {
  nome: string;
  estavaNoPalco: boolean;
  estavaNoPrograma: boolean;
  /** O modo direto: o programa segue o preview sozinho. Com a mesa de corte, só o corte o muda. */
  direto: boolean;
  /** Quantos convidados seguem no palco. */
  ficaramNoPalco: number;
  aoVivo: boolean;
}): { titulo: string; frase: string } | null {
  const { nome, estavaNoPalco, estavaNoPrograma, direto, ficaramNoPalco, aoVivo } = saida;
  if (!estavaNoPalco && !estavaNoPrograma) return null;
  const titulo = `${nome} saiu da sala`;
  if (!estavaNoPrograma) return { titulo, frase: 'Estava no palco, fora do programa: nada mudou no ar.' };
  const onde = aoVivo ? 'Estava no programa, ao vivo.' : 'Estava no programa.';
  if (!direto) return { titulo, frase: `${onde} O programa mostra "Saiu da sala" no lugar de ${nome} até o próximo corte.` };
  return {
    titulo,
    frase: `${onde} ${ficaramNoPalco > 0 ? 'O programa segue na Grade com quem ficou no palco.' : 'O programa voltou para a sua câmera.'}`,
  };
}
