/**
 * A agenda em grupos: a próxima live, as seguintes, as anteriores e as sem
 * data.
 *
 * Antes, "a próxima" era o primeiro de uma ordenação crescente por horário:
 * um webinar de setembro ocupava o lugar da próxima live em dezembro. Aqui a
 * próxima é a mais cedo que ainda não passou. Um horário que passou não prova
 * que a live acabou, então a que começou há pouco (até JANELA_DA_LIVE_MS)
 * continua sendo a próxima, com o roteiro à mão.
 *
 * Webinars antigos guardam só texto livre ("Amanhã, às 19:30") e nenhum
 * horário: ficam no próprio grupo, sem palpite de data.
 */

export interface ItemDaAgenda {
  id: string;
  /** Horário em ISO 8601, quando existe. */
  startsAt?: string;
}

/** Quanto tempo depois do horário a live ainda conta como a próxima. */
export const JANELA_DA_LIVE_MS = 3 * 60 * 60 * 1000;

export interface Agenda<T extends ItemDaAgenda> {
  /** A próxima live: a mais cedo que não passou, ou a que começou há pouco. */
  proxima?: T;
  /** `proxima` vem do grupo sem data (não há nenhuma com horário pela frente). */
  proximaSemData: boolean;
  /** Já começou (dentro da janela). */
  proximaComecou: boolean;
  /** As seguintes, da mais cedo para a mais tarde, sem a próxima. */
  proximos: T[];
  /** As que passaram, da mais recente para a mais antiga. */
  anteriores: T[];
  /** Texto livre, sem horário: na ordem da lista. */
  semData: T[];
}

const horario = (w: ItemDaAgenda) => {
  if (!w.startsAt) return null;
  const t = Date.parse(w.startsAt);
  return Number.isNaN(t) ? null : t;
};

export function organizarAgenda<T extends ItemDaAgenda>(webinars: T[], agora = Date.now()): Agenda<T> {
  const datados = webinars.filter((w) => horario(w) !== null).sort((a, b) => horario(a)! - horario(b)!);
  const semData = webinars.filter((w) => horario(w) === null);
  const pelaFrente = datados.filter((w) => horario(w)! >= agora - JANELA_DA_LIVE_MS);
  const anteriores = datados.filter((w) => horario(w)! < agora - JANELA_DA_LIVE_MS).reverse();

  if (pelaFrente.length > 0) {
    const [proxima, ...proximos] = pelaFrente;
    return { proxima, proximaSemData: false, proximaComecou: horario(proxima)! <= agora, proximos, anteriores, semData };
  }
  // Nenhuma com horário pela frente: uma sem data pode ser a próxima, dita como sem data
  if (semData.length > 0) {
    const [proxima, ...resto] = semData;
    return { proxima, proximaSemData: true, proximaComecou: false, proximos: [], anteriores, semData: resto };
  }
  return { proxima: undefined, proximaSemData: false, proximaComecou: false, proximos: [], anteriores, semData };
}

/** "Começa em 2 h 14 min", "Começa em 8 min", "Começou há 12 min". Null quando falta mais de um dia. */
export function contagem(startsAt: string | undefined, agora = Date.now()): string | null {
  const t = startsAt ? Date.parse(startsAt) : NaN;
  if (Number.isNaN(t)) return null;
  const diferenca = t - agora;
  const minutos = Math.round(Math.abs(diferenca) / 60_000);
  if (diferenca > 24 * 60 * 60 * 1000) return null;
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  const tempo = h > 0 ? `${h} h${m ? ` ${m} min` : ''}` : `${Math.max(m, 1)} min`;
  return diferenca >= 0 ? `Começa em ${tempo}` : `Começou há ${tempo}`;
}

/** O fuso deste navegador em palavras: "horário de Brasília" no fuso de São Paulo, senão o nome que o navegador dá. */
export function fusoHorario(): string {
  try {
    const zona = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zona === 'America/Sao_Paulo') return 'horário de Brasília';
    const nome = new Intl.DateTimeFormat('pt-BR', { timeZoneName: 'long' }).formatToParts(new Date()).find((p) => p.type === 'timeZoneName')?.value;
    return nome ?? zona;
  } catch {
    return '';
  }
}
