// O que o painel e o estúdio dizem antes de entrar ao vivo. Fica num lugar só
// para os dois não discordarem: antes, uma conta com o teste vencido ouvia
// "Pronto para entrar ao vivo" nos dois, e só o servidor recusava, depois da
// confirmação, num aviso que sumia em segundos.

/** A permissão de câmera e microfone deste navegador, lida sem pedir nada. */
export type PermissaoDosAparelhos = 'liberada' | 'a-pedir' | 'bloqueada' | 'desconhecida';

/** Se há câmera e microfone neste aparelho. `null` quando não deu para saber. */
export interface AparelhosPresentes {
  camera: boolean;
  microfone: boolean;
}

export interface LinhaDeProntidao {
  ok: boolean;
  frase: string;
  /** Um atalho para resolver o que falta, quando há um. */
  acao?: 'planos';
}

/**
 * A linha dos aparelhos. Permissão dada não é aparelho presente: com a
 * permissão liberada e nenhuma câmera ligada, a linha dizia "liberados" e o
 * estúdio, logo depois, "Nenhuma câmera encontrada". A ausência só é afirmada
 * com a permissão liberada, porque antes dela alguns navegadores escondem a
 * lista de aparelhos e a falta seria um engano.
 */
export function linhaDosAparelhos(
  permissao: PermissaoDosAparelhos,
  presentes: AparelhosPresentes | null,
): LinhaDeProntidao | null {
  if (permissao === 'bloqueada') {
    return { ok: false, frase: 'Câmera ou microfone bloqueados. Permita no cadeado da barra de endereço.' };
  }
  if (permissao === 'a-pedir') {
    return { ok: false, frase: 'Câmera e microfone: o navegador vai pedir permissão ao entrar no estúdio.' };
  }
  if (permissao === 'desconhecida') return null;
  if (presentes && !presentes.camera && !presentes.microfone) {
    return { ok: false, frase: 'Nenhuma câmera nem microfone encontrados neste aparelho. Conecte os dois antes de entrar ao vivo.' };
  }
  if (presentes && !presentes.camera) {
    return { ok: false, frase: 'Nenhuma câmera encontrada neste aparelho. Sem ela, o programa mostra só o seu nome.' };
  }
  if (presentes && !presentes.microfone) {
    return { ok: false, frase: 'Nenhum microfone encontrado neste aparelho. Sem ele, o público não ouve você.' };
  }
  return presentes
    ? { ok: true, frase: 'Câmera e microfone liberados neste navegador.' }
    : { ok: true, frase: 'Câmera e microfone permitidos neste navegador.' };
}

export interface SituacaoDoAr {
  /** O servidor transmite? `null` enquanto a resposta não chega. */
  transmissaoDisponivel: boolean | null;
  /** A conta está sem plano ativo (teste vencido ou assinatura parada). O servidor recusa a live. */
  contaSemPlano: boolean;
  /** Canais ligados com servidor e chave. */
  canaisProntos: number;
  /** Algum canal ligado, pronto ou não. */
  algumLigado: boolean;
}

/**
 * Por que "Entrar ao vivo" não age agora, ou `null` se nada impede. A ordem é
 * a do conserto: sem o motor no servidor nada adianta; sem plano, canal pronto
 * também não; e só então os canais.
 */
export function impedimentoDoAr({ transmissaoDisponivel, contaSemPlano, canaisProntos, algumLigado }: SituacaoDoAr): string | null {
  if (transmissaoDisponivel === false) return 'A transmissão para os canais ainda não está configurada neste servidor.';
  if (contaSemPlano) return 'Sua conta está sem um plano ativo, e entrar ao vivo precisa de um.';
  if (canaisProntos === 0) {
    return algumLigado
      ? 'Falta o servidor ou a chave de um canal ligado. Complete o canal em Canais.'
      : 'Nenhum canal ligado. Ligue um canal com servidor e chave em Canais.';
  }
  return null;
}

/**
 * O teste que acaba antes da próxima live. Hoje tudo está pronto, e no dia o
 * servidor recusaria a live: o painel dizia "Tudo pronto" para as duas coisas.
 * `null` quando não há o que avisar (plano pago, live sem horário ou antes do
 * fim do teste). Com o teste já vencido, quem fala é a linha da transmissão.
 */
export function linhaDoTeste({
  emTeste,
  fimDoTeste,
  inicioDaLive,
  agora,
}: {
  emTeste: boolean;
  fimDoTeste?: string;
  inicioDaLive?: string;
  agora: number;
}): LinhaDeProntidao | null {
  if (!emTeste || !fimDoTeste || !inicioDaLive) return null;
  const fim = Date.parse(fimDoTeste);
  const inicio = Date.parse(inicioDaLive);
  if (Number.isNaN(fim) || Number.isNaN(inicio) || fim <= agora || inicio < fim) return null;
  const data = new Date(fim);
  const dia = data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  // No mesmo dia, só a data não explicaria "antes desta live"
  const mesmoDia = data.toDateString() === new Date(inicio).toDateString();
  const quando = mesmoDia ? `${dia}, às ${data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : dia;
  return { ok: false, frase: `Seu teste termina em ${quando}, antes desta live. No dia, entrar ao vivo vai pedir um plano.`, acao: 'planos' };
}

/** A linha da transmissão no painel, com as mesmas regras do estúdio. */
export function linhaDaTransmissao(situacao: SituacaoDoAr): LinhaDeProntidao {
  const { transmissaoDisponivel, contaSemPlano, canaisProntos } = situacao;
  if (transmissaoDisponivel === false) {
    return { ok: false, frase: 'A transmissão para os canais ainda não está configurada neste servidor: por enquanto, o estúdio ensaia e grava neste computador.' };
  }
  if (contaSemPlano) {
    return {
      ok: false,
      frase: 'Sua conta está sem um plano ativo: o estúdio ensaia e grava neste computador, mas entrar ao vivo precisa de um plano.',
      acao: 'planos',
    };
  }
  if (canaisProntos === 0) {
    return { ok: false, frase: 'Nenhum canal pronto: até um canal ligado ter servidor e chave, o estúdio só ensaia e grava neste computador.' };
  }
  const nCanais = `${canaisProntos} ${canaisProntos === 1 ? 'canal' : 'canais'}`;
  return transmissaoDisponivel
    ? { ok: true, frase: `Pronto para entrar ao vivo em ${nCanais}, pelo botão Entrar ao vivo do estúdio.` }
    : { ok: true, frase: `${nCanais} com servidor e chave.` };
}
