import type { LigacaoComAPessoa, PalcoDaSala, PessoaDaSala } from './malha';

/**
 * Onde o convidado está, pelo que quem opera contou à sala (PalcoDaSala, na
 * presença). O convidado não tem outro jeito de saber se o público o vê.
 *
 * - `sem-anfitriao`: quem opera ainda não abriu o estúdio.
 * - `conectando`: quem opera está na sala, mas o som e a imagem ainda não passam.
 * - `sem-ligacao`: duas tentativas não deram certo; a rede de um dos dois pode estar barrando.
 * - `desconhecida`: quem opera está numa versão que não conta o palco.
 * - `bastidor`: na conversa, fora do programa.
 * - `no-palco`: posto no palco, mas o programa não o mostra nem deixa ouvir agora.
 * - `no-programa`: está no programa, sem live nem gravação.
 * - `gravando`: está no programa, que está sendo gravado, sem live.
 * - `no-ar`: está no programa, e ele chega a pelo menos um canal.
 */
export type SituacaoDoConvidado =
  | 'sem-anfitriao'
  | 'conectando'
  | 'sem-ligacao'
  | 'desconhecida'
  | 'bastidor'
  | 'no-palco'
  | 'no-programa'
  | 'gravando'
  | 'no-ar';

export function situacaoDoConvidado(meuId: string, pessoas: PessoaDaSala[]): SituacaoDoConvidado {
  const anfitrioes = pessoas.filter((p) => p.anfitriao);
  if (anfitrioes.length === 0) return 'sem-anfitriao';
  // Sem ligação, quem opera pode até ter posto a pessoa no palco, mas o que
  // chega ao público é um quadro sem imagem nem voz: "no ar" seria mentira
  if (anfitrioes.every((p) => p.ligacao !== 'ligada')) return anfitrioes.some((p) => p.ligacao === 'conectando') ? 'conectando' : 'sem-ligacao';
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

/** Se o programa mostra e deixa ouvir o convidado. Com duas abas de quem opera, basta uma. */
export function presencaNoPrograma(meuId: string, pessoas: PessoaDaSala[]): { visto: boolean; ouvido: boolean } {
  const programas = pessoas.map((p) => p.palco).filter((p): p is PalcoDaSala => p !== null && p.noPrograma.includes(meuId));
  return {
    visto: programas.some((p) => !p.soVoz.includes(meuId)),
    ouvido: programas.some((p) => !p.silenciados.includes(meuId)),
  };
}

type SituacaoComFrase = Exclude<SituacaoDoConvidado, 'sem-anfitriao' | 'desconhecida' | 'conectando' | 'sem-ligacao'>;

/** O que a página do convidado diz de cada situação: a palavra curta e a frase. */
export function leituraDaSituacao(situacao: SituacaoComFrase, { visto, ouvido }: { visto: boolean; ouvido: boolean }): { titulo: string; frase: string } {
  const aparece = visto && ouvido ? 'Você aparece no programa' : visto ? 'Você aparece no programa, sem som' : 'Só a sua voz está no programa';
  switch (situacao) {
    case 'bastidor':
      return { titulo: 'Bastidor', frase: 'Você está na conversa, fora do ar. O público não vê nem ouve você.' };
    case 'no-palco':
      // Não promete "no próximo corte": com um monitor só não há corte a esperar
      return { titulo: 'No palco, fora do ar', frase: 'Quem convidou está mostrando outra coisa agora. O público não vê nem ouve você.' };
    case 'no-programa':
      return { titulo: 'No programa, fora do ar', frase: `${aparece}, mas a live não começou e nada está sendo gravado.` };
    case 'gravando':
      return { titulo: 'Gravando', frase: `${aparece}, e ele está sendo gravado. A live ainda não começou.` };
    case 'no-ar':
      if (visto && ouvido) return { titulo: 'No ar', frase: 'O público está vendo e ouvindo você agora.' };
      if (visto) return { titulo: 'No ar, sem som', frase: 'O público está vendo você, mas não ouve: quem convidou silenciou a sua voz.' };
      return { titulo: 'No ar, só a voz', frase: 'O público está ouvindo você, mas não vê: a live mostra só a tela.' };
  }
}

/**
 * Onde um convidado está, para quem opera. Quem está no palco entra em todas
 * as cenas; na que mostra só a tela, entra só a voz. E na mesa de corte, quem
 * saiu do palco segue no programa até o próximo corte.
 */
export type LugarDoConvidado = 'conversa' | 'no-programa' | 'so-a-voz' | 'sem-som' | 'fora-do-programa' | 'ate-o-corte';

/** O retrato do palco de que o lugar de um convidado depende. */
export type PalcoDosConvidados = Pick<PalcoDaSala, 'noPalco' | 'noPrograma' | 'soVoz' | 'silenciados'>;

export function lugarDoConvidado(id: string, { noPalco, noPrograma, soVoz, silenciados }: PalcoDosConvidados): LugarDoConvidado {
  if (!noPrograma.includes(id)) return noPalco.includes(id) ? 'fora-do-programa' : 'conversa';
  if (!noPalco.includes(id)) return 'ate-o-corte';
  if (soVoz.includes(id)) return 'so-a-voz';
  return silenciados.includes(id) ? 'sem-som' : 'no-programa';
}

/**
 * Quem o programa mostra e deixa ouvir, a partir de quem está nele. `mostraPessoas`
 * é da cena: a que mostra só a tela deixa entrar só a voz. Quem não é visto nem
 * ouvido (só a tela, e silenciado) não está no programa.
 */
export function presencasDoPrograma(convidados: string[], mostraPessoas: boolean, silenciados: string[]): Pick<PalcoDaSala, 'noPrograma' | 'soVoz'> {
  if (mostraPessoas) return { noPrograma: convidados, soVoz: [] };
  const ouvidos = convidados.filter((id) => !silenciados.includes(id));
  return { noPrograma: ouvidos, soVoz: ouvidos };
}

/** O sinal, a palavra e a frase (a dica do cartão) de onde o convidado está. */
export interface LeituraDoLugar {
  sinal: string;
  palavra: string;
  frase: string;
  tom: 'acento' | 'aviso' | 'quieto';
}

export function leituraDoLugar(lugar: LugarDoConvidado, direto: boolean): LeituraDoLugar {
  switch (lugar) {
    case 'no-programa':
      return { sinal: '●', palavra: 'No palco', frase: 'No palco e no programa.', tom: 'acento' };
    case 'so-a-voz':
      return { sinal: '▲', palavra: 'No palco, só a voz', frase: 'O público ouve, mas não vê: esta cena mostra só a tela.', tom: 'aviso' };
    case 'sem-som':
      return { sinal: '▲', palavra: 'No palco, sem som', frase: 'O público vê, mas não ouve: você silenciou a voz no programa.', tom: 'aviso' };
    case 'fora-do-programa':
      return {
        sinal: '▲',
        palavra: 'No palco, fora do programa',
        frase: `No palco, mas fora do programa: não aparece nem é ouvido. ${direto ? 'A cena mostra só a tela, e a voz está silenciada.' : 'Entra no próximo corte.'}`,
        tom: 'aviso',
      };
    case 'ate-o-corte':
      return { sinal: '▲', palavra: 'No programa até o corte', frase: 'Fora do palco, mas segue no programa até o próximo corte.', tom: 'aviso' };
    case 'conversa':
      return { sinal: '○', palavra: 'Na conversa', frase: 'Na conversa, fora do programa.', tom: 'quieto' };
  }
}

/** A ligação vem antes do lugar: sem som nem imagem chegando, "No palco" não diz o que o público recebe. Null quando está ligada. */
export function leituraDaLigacao(ligacao: LigacaoComAPessoa): LeituraDoLugar | null {
  if (ligacao === 'ligada') return null;
  if (ligacao === 'conectando') return { sinal: '◐', palavra: 'Conectando…', frase: 'Conectando: o som e a imagem ainda não chegaram.', tom: 'quieto' };
  return {
    sinal: '✕',
    palavra: 'Sem conexão',
    frase: 'Está na sala, mas o som e a imagem não chegam: a rede de um de vocês pode estar barrando a chamada. O estúdio segue tentando.',
    tom: 'aviso',
  };
}

/**
 * O que a coluna Pessoas escreve sob o nome de alguém: só o que foge do
 * esperado, em até três palavras (a coluna fechada tem 70px). Null quando a
 * seção em que a pessoa está, palco ou bastidor, já diz tudo.
 */
export function excecaoDaPessoa(
  pessoa: Pick<PessoaDaSala, 'id' | 'ligacao'>,
  palco: PalcoDosConvidados,
): { sinal: string; palavra: string; tom: 'aviso' | 'quieto' } | null {
  if (pessoa.ligacao === 'conectando') return { sinal: '◐', palavra: 'Entrando', tom: 'quieto' };
  if (pessoa.ligacao === 'falhou') return { sinal: '✕', palavra: 'Sem sinal', tom: 'aviso' };
  switch (lugarDoConvidado(pessoa.id, palco)) {
    case 'so-a-voz':
      return { sinal: '▲', palavra: 'Só a voz', tom: 'aviso' };
    case 'sem-som':
      return { sinal: '▲', palavra: 'Sem som', tom: 'aviso' };
    case 'fora-do-programa':
      return { sinal: '▲', palavra: 'Fora', tom: 'aviso' };
    case 'ate-o-corte':
      return { sinal: '▲', palavra: 'Até o corte', tom: 'aviso' };
    // Silenciado fora do palco: quem o puser no palco precisa saber antes
    case 'conversa':
      return palco.silenciados.includes(pessoa.id) ? { sinal: '▲', palavra: 'Silenciado', tom: 'aviso' } : null;
    default:
      return null;
  }
}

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
    frase: `${onde} ${ficaramNoPalco > 0 ? 'O programa segue com quem ficou no palco.' : 'O programa segue só com você.'}`,
  };
}
