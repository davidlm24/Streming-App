/** O token da sala: aleatório e impossível de adivinhar; o link é o segredo, como no Meet. */
export function novoTokenDeSala(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export const TOKEN_DE_SALA = /^[0-9a-f]{32}$/;

// ── O token de quem opera ───────────────────────────────────────────────────
// Ele é da CONTA (`salaToken` em studio_settings.transmission): o mesmo link em
// todo computador. Só no navegador, a mesma conta aberta em outra máquina tinha
// outro link, e quem abria o primeiro esperava para sempre. O navegador guarda
// uma cópia para o link existir antes de o banco responder e para o link já
// mandado daqui virar o da conta, quando ela ainda não tem nenhum.
const CHAVE_DO_TOKEN = (uid: string) => `pw_sala_do_estudio_${uid}`;

export function lerOuCriarTokenDaSala(uid: string): string {
  try {
    const salvo = localStorage.getItem(CHAVE_DO_TOKEN(uid));
    if (salvo && TOKEN_DE_SALA.test(salvo)) return salvo;
  } catch {
    // Sem armazenamento (aba privada): um token só desta sessão
  }
  const novo = novoTokenDeSala();
  guardarTokenDaSala(uid, novo);
  return novo;
}

export function guardarTokenDaSala(uid: string, token: string) {
  try {
    localStorage.setItem(CHAVE_DO_TOKEN(uid), token);
  } catch {
    // Sem armazenamento, a cópia não existe; o link da conta continua valendo
  }
}

/** O que fazer quando o banco diz (ou não) o link da conta: seguir o dela, gravar o daqui, ou nada. */
export function acertoDoToken(daConta: string | null, daqui: string, bancoRespondeu: boolean): 'seguir-a-conta' | 'gravar-na-conta' | 'nada' {
  if (daConta) return daConta === daqui ? 'nada' : 'seguir-a-conta';
  return bancoRespondeu ? 'gravar-na-conta' : 'nada';
}
