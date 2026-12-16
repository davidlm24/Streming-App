/**
 * Põe o foco no <main> da tela, tornando-o focável pelo código se preciso.
 * Serve ao link "Pular para o conteúdo" e a quem volta de uma tela que sumiu
 * (o estúdio): sem isso o foco caía no <body> e o primeiro Tab voltava ao logo.
 */
export function focarNoConteudo(): boolean {
  const principal = document.querySelector<HTMLElement>('main');
  if (!principal) return false;
  const alvo = principal.querySelector<HTMLElement>('h1') ?? principal;
  if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
  alvo.focus({ preventScroll: alvo === principal });
  return true;
}

/**
 * O primeiro Tab de cada tela: escondido até receber o foco, ele pula o
 * cabeçalho e leva ao conteúdo.
 */
export function PularParaOConteudo() {
  return (
    <a
      href="#conteudo"
      onClick={(e) => {
        if (focarNoConteudo()) e.preventDefault();
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[var(--z-toast)] focus:rounded-xl focus:bg-[var(--surface)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-[var(--ink-hi)] focus:shadow-[var(--shadow-ctl)] focus:ring-1 focus:ring-[var(--line)]"
    >
      Pular para o conteúdo
    </a>
  );
}
