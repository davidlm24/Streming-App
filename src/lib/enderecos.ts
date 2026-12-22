import type { VisaoDoApp } from '../components/AppHeader';

/**
 * Cada tela do app tem um endereço e um título: o botão Voltar anda entre
 * elas, recarregar fica na mesma, e as abas se distinguem pelo nome.
 */
const TELAS: Record<VisaoDoApp, { caminho: string; titulo: string }> = {
  dashboard: { caminho: '/', titulo: 'Painel' },
  studio: { caminho: '/estudio', titulo: 'Estúdio' },
  webinars: { caminho: '/webinars', titulo: 'Webinars' },
  channels: { caminho: '/canais', titulo: 'Canais' },
  settings: { caminho: '/ajustes', titulo: 'Ajustes' },
  billing: { caminho: '/plano', titulo: 'Plano e cobrança' },
  profile: { caminho: '/cadastro', titulo: 'Dados de cadastro' },
  'super-admin': { caminho: '/admin', titulo: 'Administração' },
};

/** O título do site, para quem não entrou (o mesmo do index.html). */
export const TITULO_DO_SITE = 'PwStreamer · Seu webinar. Seu palco. Sua audiência.';

export interface TelaDoEndereco {
  visao: VisaoDoApp;
  /** Só no estúdio de um webinar (/estudio/<id>). */
  webinarId: string | null;
}

/** A tela de um endereço, ou null para um que o app não conhece (ou que não é de uma tela da conta). */
export function telaDoEndereco(caminho: string): TelaDoEndereco | null {
  const limpo = caminho.replace(/\/+$/, '') || '/';
  if (limpo === '/index.html') return { visao: 'dashboard', webinarId: null };
  const estudio = /^\/estudio\/([A-Za-z0-9_-]{1,80})$/.exec(limpo);
  if (estudio) return { visao: 'studio', webinarId: estudio[1] };
  const visao = (Object.keys(TELAS) as VisaoDoApp[]).find((v) => TELAS[v].caminho === limpo);
  return visao ? { visao, webinarId: null } : null;
}

export const enderecoDaTela = (visao: VisaoDoApp, webinarId?: string | null) =>
  visao === 'studio' && webinarId ? `${TELAS.studio.caminho}/${encodeURIComponent(webinarId)}` : TELAS[visao].caminho;

export const tituloDaTela = (visao: VisaoDoApp, webinar?: string) =>
  [visao === 'studio' && webinar?.trim(), TELAS[visao].titulo, 'PwStreamer'].filter(Boolean).join(' · ');
