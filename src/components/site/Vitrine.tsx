import { useState } from 'react';
import { LazyMotion, MotionConfig, domAnimation, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { ListaDePlanos, SeletorDePeriodo, type Periodo } from '../ListaDePlanos';
import { AcaoDeTexto } from '../ui/AcaoDeTexto';
import { Button } from '../ui/Button';
import { DemoDoEstudio } from './DemoDoEstudio';
import { FILME, FilmeDoProduto } from './FilmeDoProduto';
import { CabecaDaSecao, SecaoCanais, SecaoEstudio, SecaoFerramentas, SecaoOfertas, SecaoPerguntas, SecaoWebinars } from './SecoesDoSite';

/**
 * Tudo do início abaixo do título: a demonstração do estúdio e as seções, na
 * ordem do brief. Vem num pedaço à parte, com o Motion (LazyMotion com as
 * animações de DOM): o título pinta com o primeiro script, e quem entra na
 * conta não baixa nada disto. Reduzir movimento zera a duração de tudo.
 */
export function Vitrine({ onCriarConta, onEntrar }: { onCriarConta: () => void; onEntrar: () => void }) {
  const [periodo, setPeriodo] = useState<Periodo>('mensal');
  const reduzir = useReducedMotion();

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={reduzir ? { duration: 0 } : undefined}>
        <div className="mt-10 flex flex-col gap-28 sm:gap-36">
          <div className="w-full text-left">
            <h2 className="sr-only">Experimente o estúdio</h2>
            <DemoDoEstudio />
          </div>

          {FILME && (
            <section aria-labelledby="filme-titulo" className="scroll-mt-20">
              <CabecaDaSecao id="filme-titulo" rotulo="Filme" titulo="Uma aula, do começo ao fim, em 40 segundos." />
              <div className="mt-8">
                <FilmeDoProduto />
              </div>
            </section>
          )}

          <SecaoCanais />
          <SecaoEstudio />
          <SecaoWebinars />
          <SecaoOfertas />
          <SecaoFerramentas />

          <section id="planos" aria-labelledby="inicio-planos" className="scroll-mt-20">
            <CabecaDaSecao id="inicio-planos" rotulo="Planos" titulo="Comece grátis. Escolha depois.">
              <p>A assinatura abre em breve, por aqui mesmo. Hoje nenhuma cobrança é feita.</p>
            </CabecaDaSecao>
            <div className="revelar mt-8">
              <SeletorDePeriodo periodo={periodo} onChange={setPeriodo} />
              <div className="mt-6 border-t border-[var(--line)]">
                <ListaDePlanos periodo={periodo} semLinhaInicial />
              </div>
            </div>
          </section>

          <SecaoPerguntas />

          <section aria-labelledby="inicio-fecho" className="revelar flex flex-col items-center gap-5 text-center">
            <h2 id="inicio-fecho" className="text-balance text-4xl font-semibold leading-[1.04] tracking-tight text-[var(--ink-hi)] sm:text-5xl">
              Comece pelo teste grátis.
            </h2>
            <p className="text-[var(--ink-lo)]">30 dias com o estúdio inteiro, sem cartão.</p>
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
              <Button size="lg" onClick={onCriarConta}>
                Começar grátis <ArrowRight size={18} aria-hidden="true" />
              </Button>
              <AcaoDeTexto sublinhada onClick={onEntrar} className="min-h-11">
                Já tenho conta
              </AcaoDeTexto>
            </div>
          </section>
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}
