import { Suspense, lazy } from 'react';
import { ArrowRight } from 'lucide-react';
import { AcaoDeTexto } from './ui/AcaoDeTexto';
import { Button } from './ui/Button';

// A demonstração e as seções descem num pedaço à parte, com o Motion: o
// título e as duas ações pintam com o primeiro script (é o maior elemento da
// primeira tela, o que conta para o LCP), e o resto chega logo depois
const Vitrine = lazy(() => import('./site/Vitrine').then((m) => ({ default: m.Vitrine })));

interface InicioPublicoProps {
  onCriarConta: () => void;
  onEntrar: () => void;
}

/**
 * O início do site público, na direção D (fase 6 do redesenho): o título com
 * as duas ações, e logo abaixo o estúdio que se experimenta ali mesmo; depois
 * canais, estúdio, webinars, ofertas, ferramentas, planos e perguntas.
 *
 * Cada exemplo é a interface refeita com dados de demonstração e diz isso;
 * nenhum conversa com o servidor. A captura do Painel com o contorno sob o
 * mouse saiu: só funcionava com mouse e mostrava uma tela, não o produto.
 * O filme de 40 segundos entra quando for gravado (site/FilmeDoProduto).
 */
export function InicioPublico({ onCriarConta, onEntrar }: InicioPublicoProps) {
  const verComoFunciona = () => {
    const alvo = document.getElementById('estudio-titulo');
    if (!alvo) return;
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    alvo.closest('section')?.scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'start' });
    alvo.focus({ preventScroll: true });
  };

  return (
    <main className="site flex-1">
      <div className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <section id="produto" aria-labelledby="inicio-titulo" className="flex scroll-mt-20 flex-col items-center gap-5 pt-14 text-center sm:pt-20">
          <h1
            id="inicio-titulo"
            tabIndex={-1}
            className="text-balance text-4xl font-semibold leading-[1.02] tracking-[-0.045em] text-[var(--ink-hi)] sm:text-6xl lg:text-7xl"
          >
            Seu webinar. Seu palco.
            <br />
            Sua audiência.
          </h1>
          <p className="max-w-xl text-pretty text-lg text-[var(--ink-lo)]">
            Uma live para vários canais ao mesmo tempo, com slides, convidados e a sua oferta num QR code, direto do navegador.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <Button size="lg" onClick={onCriarConta}>
              Começar grátis <ArrowRight size={18} aria-hidden="true" />
            </Button>
            <Button variant="ghost" size="lg" onClick={verComoFunciona}>
              Ver como funciona
            </Button>
          </div>
          <p className="text-sm text-[var(--ink-lo)]">
            30 dias grátis, sem cartão. Já tem conta?{' '}
            <AcaoDeTexto sublinhada onClick={onEntrar} className="-my-3 min-h-11">
              Entrar
            </AcaoDeTexto>
          </p>
        </section>

        {/* Enquanto a vitrine desce, o lugar da demonstração fica guardado: nada pula quando ela chega */}
        <Suspense
          fallback={
            <div aria-hidden="true" className="mt-10 rounded-2xl border border-[var(--line)]">
              <div className="h-11 border-b border-[var(--line)]" />
              <div className="px-3 pt-3 sm:px-4 sm:pt-4">
                <div className="aspect-video rounded-xl bg-[var(--color-n-0)]" />
              </div>
              <div className="h-[13.25rem] sm:h-[6.5rem]" />
            </div>
          }
        >
          <Vitrine onCriarConta={onCriarConta} onEntrar={onEntrar} />
        </Suspense>
      </div>
    </main>
  );
}
