import { useEffect } from 'react';

const FOCAVEIS =
  'button:not(:disabled, [tabindex="-1"]), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex="0"]';

const primeiroFocavel = (el: Element) => [...el.querySelectorAll<HTMLElement>(FOCAVEIS)].find((x) => x.getClientRects().length > 0);

/**
 * O foco não cai no <body> quando o controle que o tinha some da tela.
 *
 * No estúdio, muito botão some ao ser usado ou por conta própria: "Ligar o
 * microfone" leva junto o cartão dele, o convidado sai da sala, o recado
 * acaba, um menu fecha. Quem usa teclado voltava ao começo da página a cada
 * vez. Aqui o foco passa ao primeiro controle do pedaço mais próximo que ficou.
 *
 * Quem tem um lugar melhor para o foco o põe antes (num efeito de layout) ou
 * depois: esta rede só age se ele estiver no <body>. `idDaReserva` é para onde
 * ele vai quando nada em volta ficou.
 */
export function useFocoSeguro(idDaReserva: string) {
  useEffect(() => {
    let ultimo: Element | null = null;
    let emVolta: Element[] = [];
    const entrou = (e: FocusEvent) => {
      const alvo = e.target as Element;
      // O foco num diálogo não conta: ao fechar, vale o controle que o abriu
      if (alvo.closest('[role="dialog"], [role="alertdialog"]')) return;
      ultimo = alvo;
      emVolta = [];
      for (let el = alvo.parentElement; el && el !== document.body && el.id !== 'root'; el = el.parentElement) {
        emVolta.push(el);
        // Acima daqui, o primeiro controle já é o "Pular para o conteúdo"
        if (el.matches('main, header')) break;
      }
    };
    const saiu = (e: FocusEvent) => {
      const alvo = e.target as Element;
      if (e.relatedTarget || !document.hasFocus()) return;
      // Clicar no vazio tira o foco de propósito; sumir da tela, não
      queueMicrotask(() => {
        if (alvo === ultimo && alvo.isConnected) ultimo = null;
      });
    };
    const observador = new MutationObserver(() => {
      if (!ultimo || ultimo.isConnected || document.activeElement !== document.body) return;
      ultimo = null;
      for (const el of emVolta) {
        const alvo = el.isConnected ? primeiroFocavel(el) : undefined;
        if (!alvo) continue;
        alvo.focus({ preventScroll: true });
        return;
      }
      document.getElementById(idDaReserva)?.focus({ preventScroll: true });
    });
    document.addEventListener('focusin', entrou);
    document.addEventListener('focusout', saiu);
    // O corpo inteiro, e não só o estúdio: o diálogo que fecha mora fora dele
    observador.observe(document.body, { childList: true, subtree: true });
    return () => {
      document.removeEventListener('focusin', entrou);
      document.removeEventListener('focusout', saiu);
      observador.disconnect();
    };
  }, [idDaReserva]);
}
