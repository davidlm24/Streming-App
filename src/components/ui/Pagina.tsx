import type { ReactNode, Ref } from 'react';

/**
 * Esqueleto das páginas da casca (Painel, Canais, Webinars, Configurações):
 * uma coluna só, a mesma largura e o mesmo respiro em todas. Antes cada
 * tela escolhia o seu `max-w-*`, o seu padding e o tamanho do seu título.
 */
export function Pagina({ children }: { children: ReactNode }) {
  return (
    <main className="flex-1 w-full">
      <div className="mx-auto w-full max-w-3xl px-4 pb-24 pt-12 sm:px-6 sm:pt-16">{children}</div>
    </main>
  );
}

/**
 * Título da página, uma linha de contexto e, à direita, a ação da página.
 * `refDoTitulo` torna o título focável pelo código (`useFocoNaLista` o usa
 * quando a lista fica vazia).
 */
export function CabecalhoDePagina({
  titulo,
  descricao,
  acao,
  refDoTitulo,
}: {
  titulo: string;
  descricao?: string;
  acao?: ReactNode;
  refDoTitulo?: Ref<HTMLHeadingElement>;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 ref={refDoTitulo} tabIndex={refDoTitulo ? -1 : undefined} className="text-3xl font-semibold tracking-tight text-[var(--ink-hi)]">
          {titulo}
        </h1>
        {descricao && <p className="mt-2 max-w-prose text-sm text-[var(--ink-lo)]">{descricao}</p>}
      </div>
      {acao && <div className="shrink-0">{acao}</div>}
    </div>
  );
}

/**
 * Seção de página: título pequeno, separada por uma linha. Com `cartao`
 * (sistema v4, Ajustes e Canais), a seção vira um cartão de 16px de raio,
 * com o título dentro; as páginas ainda não migradas seguem com a linha.
 * `acao` fica à direita do título (ex.: Mensal/Anual na lista de planos).
 * `contagem` vai ao lado do título, em `text-sm` `--ink-lo` ("12
 * cadastrados"), como a contagem dos canais no Painel.
 */
export function SecaoDePagina({
  id,
  titulo,
  contagem,
  acao,
  cartao = false,
  children,
}: {
  id: string;
  titulo: string;
  contagem?: ReactNode;
  acao?: ReactNode;
  cartao?: boolean;
  children: ReactNode;
}) {
  const cabecalho = (
    <h2 id={id} className="text-base font-semibold text-[var(--ink-hi)]">
      {titulo}
      {contagem && <span className="ml-2 text-sm font-normal text-[var(--ink-lo)]">{contagem}</span>}
    </h2>
  );
  return (
    <section
      aria-labelledby={id}
      className={
        cartao
          ? 'mt-5 rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 pb-1 pt-4 first-of-type:mt-8'
          : 'mt-12 border-t border-[var(--line)] pt-6'
      }
    >
      {acao ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          {cabecalho}
          {acao}
        </div>
      ) : (
        cabecalho
      )}
      {children}
    </section>
  );
}
