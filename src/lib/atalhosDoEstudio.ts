/**
 * Os atalhos do teclado no estúdio: M para o microfone, V para a câmera e
 * Alt + número para as cenas. As teclas de uma letra só podem ser desligadas
 * (WCAG 2.1.4): quem comanda por voz dispara letras sem querer.
 */
export type AcaoDoAtalho = { tipo: 'microfone' } | { tipo: 'camera' } | { tipo: 'cena'; indice: number };

export interface TeclaApertada {
  key: string;
  code: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  repeat: boolean;
}

export function acaoDaTecla(t: TeclaApertada, { letras, cenas }: { letras: boolean; cenas: number }): AcaoDoAtalho | null {
  // Ctrl + Alt é o AltGr de muitos teclados: ali o número escreve um símbolo
  if (t.repeat || t.ctrlKey || t.metaKey || t.shiftKey) return null;
  if (t.altKey) {
    // Pelo `code`: no Mac, Option + 1 chega como "¡"
    const numero = /^(?:Digit|Numpad)([1-9])$/.exec(t.code);
    const indice = numero ? Number(numero[1]) - 1 : -1;
    return indice >= 0 && indice < cenas ? { tipo: 'cena', indice } : null;
  }
  if (!letras) return null;
  const tecla = t.key.toLowerCase();
  if (tecla === 'm') return { tipo: 'microfone' };
  if (tecla === 'v') return { tipo: 'camera' };
  return null;
}

/** Onde uma tecla escreve ou escolhe alguma coisa, ela não é atalho. */
const ONDE_SE_ESCREVE =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]), textarea, select, [contenteditable]:not([contenteditable="false"]), [role="menu"], [role="listbox"], [role="combobox"]';

/** Se o foco está num campo ou num menu, ou se há um diálogo aberto por cima do estúdio. */
export function tecladoOcupado(alvo: EventTarget | null): boolean {
  if (document.querySelector('[aria-modal="true"]')) return true;
  return alvo instanceof Element && alvo.closest(ONDE_SE_ESCREVE) !== null;
}
