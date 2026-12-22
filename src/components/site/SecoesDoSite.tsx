import { useEffect, useId, useState, type ReactNode } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { CalendarClock, Check, CircleAlert, FileText, Film, LoaderCircle, Mic, Pause, Play, Radio, ScrollText, Square, SwitchCamera, Type } from 'lucide-react';
import { EMAIL_DE_CONTATO } from '../../lib/contato';
import { PLANS } from '../../lib/plans';
import { Button } from '../ui/Button';
import { PlataformaIcone } from '../ui/PlataformaIcone';
import { Segmentado } from '../ui/Segmentado';
import { useTabs } from '../ui/Tabs';
import { CENAS_DA_DEMO, OFERTA_PADRAO, PalcoDeDemonstracao, type CenaDaDemo, type OfertaDaDemo } from './PalcoDeDemonstracao';

/*
 * As seções do site, na ordem do brief: canais, estúdio, webinars, ofertas,
 * ferramentas e perguntas. Cada exemplo é a interface refeita com dados de
 * demonstração e diz isso; nenhum fala com o servidor. Só se move o que a
 * pessoa aciona, e reduzir movimento corta todas as transições (MotionConfig
 * no início da página).
 */

const ENTRA = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: 0.22 } };

/** O cabeçalho de toda seção: rótulo, título e a frase que diz o que se vê. */
export function CabecaDaSecao({ id, rotulo, titulo, children }: { id: string; rotulo: string; titulo: string; children?: ReactNode }) {
  return (
    <div className="revelar flex flex-wrap items-end gap-x-12 gap-y-3">
      <div className="flex min-w-0 flex-[1_1_26rem] flex-col gap-3">
        <span className="text-xs font-medium text-[var(--ink-lo)]">{rotulo}</span>
        <h2 id={id} tabIndex={-1} className="text-balance text-3xl font-semibold leading-[1.08] tracking-tight text-[var(--ink-hi)] sm:text-4xl">
          {titulo}
        </h2>
      </div>
      {children && <div className="flex-[1_1_22rem] text-pretty text-[var(--ink-lo)]">{children}</div>}
    </div>
  );
}

/** A moldura dos exemplos: a borda de luz do pôster, em tamanho de seção. */
export function Moldura({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`revelar min-w-0 rounded-2xl bg-gradient-to-b from-white/15 to-white/[0.03] p-px ${className}`}>
      <div className="h-full overflow-hidden rounded-[15px] bg-[var(--surface)]">{children}</div>
    </div>
  );
}

function Demonstracao({ children = 'Demonstração com dados de exemplo.' }: { children?: ReactNode }) {
  return <p className="text-xs text-[var(--ink-dim)]">{children}</p>;
}

/* ── 3 · Canais ─────────────────────────────────────────────────────────── */

type FaseDoCanal = 'pronto' | 'conectando' | 'no-ar';

export function SecaoCanais() {
  const [fase, setFase] = useState<FaseDoCanal>('pronto');
  useEffect(() => {
    if (fase !== 'conectando') return;
    const id = window.setTimeout(() => setFase('no-ar'), 1400);
    return () => window.clearTimeout(id);
  }, [fase]);

  const estadoDoYoutube =
    fase === 'pronto' ? (
      <>
        <Check size={14} aria-hidden="true" /> pronto
      </>
    ) : fase === 'conectando' ? (
      <>
        <LoaderCircle size={14} aria-hidden="true" className="animate-spin motion-reduce:animate-none" /> conectando…
      </>
    ) : (
      <>
        <Radio size={14} aria-hidden="true" className="text-[var(--color-sig-lift)]" /> recebendo a live
      </>
    );

  return (
    <section id="canais" aria-labelledby="canais-titulo" className="scroll-mt-20">
      <CabecaDaSecao id="canais-titulo" rotulo="Canais" titulo="Uma live, os seus canais.">
        <p>
          O PwStreamer envia a live por RTMP: você cola o servidor e a chave que a plataforma mostra, sem entrar com a conta dela aqui.
          Quantos canais recebem ao mesmo tempo depende do plano.
        </p>
      </CabecaDaSecao>
      <div className="mt-8 grid gap-3 lg:grid-cols-[7fr_5fr]">
        <Moldura>
          <div className="flex flex-col gap-2 p-5 sm:p-6">
            <ul className="flex flex-col gap-1.5" aria-label="Canais da demonstração">
              <li className="flex min-h-12 items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 text-sm text-[var(--ink-hi)]">
                <PlataformaIcone plataforma="youtube" />
                <span className="min-w-0 flex-1 truncate">YouTube · Doces da Marina</span>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-[var(--ink-lo)]" aria-live="polite">
                  {estadoDoYoutube}
                </span>
              </li>
              <li className="flex min-h-12 items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 text-sm text-[var(--ink-hi)]">
                <PlataformaIcone plataforma="facebook" />
                <span className="min-w-0 flex-1 truncate">Facebook · Marina Duarte</span>
                <span className="inline-flex items-center gap-1.5 text-[var(--ink-lo)]">
                  <CircleAlert size={14} aria-hidden="true" /> sem chave
                </span>
              </li>
              <li className="flex min-h-12 items-center gap-3 rounded-xl border border-dashed border-[var(--line-ctl)] px-3 text-sm text-[var(--ink-lo)]">
                <PlataformaIcone plataforma="custom" />
                <span className="min-w-0 flex-1 truncate">Twitch, LinkedIn, Kick e outros</span>
                <span>servidor e chave</span>
              </li>
            </ul>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <Demonstracao />
              <Button
                variant={fase === 'pronto' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setFase(fase === 'pronto' ? 'conectando' : 'pronto')}
              >
                {fase === 'pronto' ? 'Simular a entrada ao vivo' : 'Voltar ao ensaio'}
              </Button>
            </div>
          </div>
        </Moldura>
        <Moldura>
          <dl className="flex h-full flex-col justify-center gap-5 p-5 text-sm sm:p-6">
            <div>
              <dt className="font-medium text-[var(--ink-hi)]">Antes de entrar</dt>
              <dd className="mt-1 text-pretty text-[var(--ink-lo)]">O painel e o estúdio dizem quem vai receber a live e o que falta em cada canal, como uma chave em branco.</dd>
            </div>
            <div>
              <dt className="font-medium text-[var(--ink-hi)]">Durante a live</dt>
              <dd className="mt-1 text-pretty text-[var(--ink-lo)]">Cada canal mostra se está no ar, religando ou fora, com o motivo. Dá para tentar de novo ou tirar um canal sem parar os outros.</dd>
            </div>
          </dl>
        </Moldura>
      </div>
    </section>
  );
}

/* ── 4 · Estúdio ────────────────────────────────────────────────────────── */

type CloseUp = 'cenas' | 'convidados' | 'corte';

const CLOSE_UPS: { id: CloseUp; rotulo: string; frase: string }[] = [
  { id: 'cenas', rotulo: 'Cenas', frase: 'Só a câmera, o slide ao lado ou a câmera maior que ele: um toque troca o que o público vê, e quem está no palco segue aparecendo.' },
  { id: 'convidados', rotulo: 'Convidados', frase: 'Quem entra pelo link espera nos bastidores. Você escolhe quem aparece, e a pessoa vê na tela dela quando está no ar.' },
  { id: 'corte', rotulo: 'Corte e fusão', frase: 'Com a mesa de corte, você monta a próxima cena no preview e leva ao programa num corte seco ou numa fusão.' },
];

function CloseUpCenas() {
  const [cena, setCena] = useState<CenaDaDemo>('lado');
  return (
    <div className="flex flex-col gap-3">
      <PalcoDeDemonstracao cena={cena} convidadoNoPalco ofertaNoPrograma={false} descricao={`Demonstração da cena ${CENAS_DA_DEMO.find((c) => c.valor === cena)!.rotulo}.`} />
      {/* Num celular estreito as cenas podem não caber numa linha: a fileira rola de lado, sem alargar a página */}
      <div className="max-w-full overflow-x-auto">
            <div className="w-max">
        <Segmentado<CenaDaDemo> rotulo="Cenas" opcoes={CENAS_DA_DEMO} valor={cena} onChange={setCena} />
      </div>
      </div>
    </div>
  );
}

function CloseUpConvidados() {
  const [noPalco, setNoPalco] = useState<Record<string, boolean>>({ rafael: false, ana: true });
  const pessoas = [
    { id: 'rafael', nome: 'Rafael Lima' },
    { id: 'ana', nome: 'Ana Souza' },
  ];
  return (
    <ul className="flex flex-col gap-2" aria-label="Pessoas na sala da demonstração">
      {pessoas.map((p) => {
        const palco = noPalco[p.id];
        return (
          <li key={p.id} className="flex min-h-16 items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3">
            <span aria-hidden="true" className="h-10 w-16 shrink-0 rounded-md bg-gradient-to-br from-[var(--color-n-22)] to-[var(--color-n-6)]" />
            <span className="flex min-w-0 flex-1 flex-col leading-tight">
              <span className="truncate text-sm text-[var(--ink-hi)]">{p.nome}</span>
              <span className={`text-xs ${palco ? 'font-medium text-[var(--ink-hi)]' : 'text-[var(--ink-lo)]'}`}>{palco ? 'No palco' : 'Nos bastidores'}</span>
            </span>
            <Button variant="ghost" size="sm" aria-pressed={palco} onClick={() => setNoPalco((n) => ({ ...n, [p.id]: !palco }))}>
              {palco ? 'Tirar do palco' : 'Pôr no palco'}
            </Button>
          </li>
        );
      })}
    </ul>
  );
}

function CloseUpCorte() {
  const [preview, setPreview] = useState<CenaDaDemo>('grande');
  const [programa, setPrograma] = useState<CenaDaDemo>('lado');
  const [fusao, setFusao] = useState(false);
  const levar = (comFusao: boolean) => {
    setFusao(comFusao);
    setPrograma(preview);
    setPreview(programa);
  };
  const nome = (c: CenaDaDemo) => CENAS_DA_DEMO.find((x) => x.valor === c)!.rotulo;
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <figure className="flex flex-col gap-1.5">
          <figcaption className="text-xs text-[var(--ink-lo)]">
            <span className="font-medium text-[var(--ink-hi)]">Preview</span> · {nome(preview)}
          </figcaption>
          <PalcoDeDemonstracao cena={preview} convidadoNoPalco ofertaNoPrograma={false} descricao={`Preview: ${nome(preview)}.`} />
        </figure>
        <figure className="flex flex-col gap-1.5">
          <figcaption className="text-xs text-[var(--ink-lo)]">
            <span className="font-medium text-[var(--ink-hi)]">Programa</span> · {nome(programa)}
          </figcaption>
          <AnimatePresence mode="popLayout" initial={false}>
            <m.div
              key={programa}
              initial={{ opacity: fusao ? 0 : 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: fusao ? 0 : 1, transition: { duration: fusao ? 0.4 : 0 } }}
              transition={{ duration: fusao ? 0.4 : 0 }}
            >
              <PalcoDeDemonstracao cena={programa} convidadoNoPalco ofertaNoPrograma={false} descricao={`Programa: ${nome(programa)}.`} />
            </m.div>
          </AnimatePresence>
        </figure>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => levar(false)}>
          Corte
        </Button>
        <Button variant="ghost" size="sm" onClick={() => levar(true)}>
          Fusão
        </Button>
      </div>
    </div>
  );
}

export function SecaoEstudio() {
  const [aba, setAba] = useState<CloseUp>('cenas');
  const abas = useTabs('site-estudio', CLOSE_UPS.map((c) => c.id), aba, setAba);
  const atual = CLOSE_UPS.find((c) => c.id === aba)!;
  return (
    <section id="estudio" aria-labelledby="estudio-titulo" className="scroll-mt-20">
      <CabecaDaSecao id="estudio-titulo" rotulo="Estúdio" titulo="A mesa inteira no navegador.">
        <p>Câmera, tela, slides, convidados e gráficos num console só. As ferramentas ficam em cinco grupos, ao lado do programa.</p>
      </CabecaDaSecao>
      <Moldura className="mt-8">
        <div className="grid lg:grid-cols-[18rem_1fr]">
          <div className="flex flex-col gap-4 border-b border-[var(--line)] p-5 sm:p-6 lg:border-b-0 lg:border-r">
            <div {...abas.tablist} aria-label="Partes do estúdio" className="flex gap-1 lg:flex-col">
              {CLOSE_UPS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  {...abas.tab(c.id)}
                  onClick={() => setAba(c.id)}
                  className={`min-h-11 rounded-xl px-3 text-left text-sm transition-colors duration-150 cursor-pointer ${
                    c.id === aba ? 'bg-[var(--sel)] font-medium text-[var(--sel-ink)] ring-1 ring-[var(--sel-line)]' : 'text-[var(--ink-lo)] hover:bg-[var(--fill)] hover:text-[var(--ink-hi)]'
                  }`}
                >
                  {c.rotulo}
                </button>
              ))}
            </div>
            <p className="text-pretty text-sm text-[var(--ink-lo)]">{atual.frase}</p>
            <div className="mt-auto">
              <Demonstracao />
            </div>
          </div>
          <div {...abas.panel(aba)} className="min-w-0 p-5 sm:p-6">
            <AnimatePresence mode="wait" initial={false}>
              <m.div key={aba} {...ENTRA}>
                {aba === 'cenas' ? <CloseUpCenas /> : aba === 'convidados' ? <CloseUpConvidados /> : <CloseUpCorte />}
              </m.div>
            </AnimatePresence>
          </div>
        </div>
      </Moldura>
    </section>
  );
}

/* ── 5 · Webinars ───────────────────────────────────────────────────────── */

type Passo = 'agendar' | 'preparar' | 'apresentar';

const PASSOS: { id: Passo; rotulo: string }[] = [
  { id: 'agendar', rotulo: '1 · Agendar' },
  { id: 'preparar', rotulo: '2 · Preparar' },
  { id: 'apresentar', rotulo: '3 · Apresentar' },
];

function Linha({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 py-2.5 text-sm">
      {ok ? <Check size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--ink-lo)]" /> : <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--ink-hi)]" />}
      <span className="text-pretty text-[var(--ink-hi)]">{children}</span>
    </li>
  );
}

export function SecaoWebinars() {
  const [passo, setPasso] = useState<Passo>('agendar');
  const abas = useTabs('site-webinar', PASSOS.map((p) => p.id), passo, setPasso);
  return (
    <section id="webinars" aria-labelledby="webinars-titulo" className="scroll-mt-20">
      <CabecaDaSecao id="webinars-titulo" rotulo="Webinars" titulo="Agende, prepare, apresente.">
        <p>O agendamento guarda a data e os canais planejados. O roteiro você escreve depois, no teleprompter do estúdio. Nada vai ao ar sozinho: é você quem entra ao vivo, no estúdio, depois de conferir quem recebe.</p>
      </CabecaDaSecao>
      <Moldura className="mt-8">
        <div {...abas.tablist} aria-label="Passos de um webinar" className="flex gap-6 overflow-x-auto border-b border-[var(--line)] px-5 sm:px-6">
          {PASSOS.map((p) => (
            <button
              key={p.id}
              type="button"
              {...abas.tab(p.id)}
              onClick={() => setPasso(p.id)}
              className={`min-h-12 shrink-0 text-sm transition-colors duration-150 cursor-pointer ${
                p.id === passo ? 'font-semibold text-[var(--ink-hi)] shadow-[inset_0_-2px_0_var(--acento)]' : 'text-[var(--ink-lo)] hover:text-[var(--ink-hi)]'
              }`}
            >
              {p.rotulo}
            </button>
          ))}
        </div>
        <div {...abas.panel(passo)} className="grid gap-6 p-5 sm:p-6 md:grid-cols-[1fr_1fr]">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-[var(--ink-lo)]">Próxima live</span>
            <span className="text-lg font-semibold tracking-tight text-[var(--ink-hi)]">Aula aberta: precificação para confeitaria</span>
            <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--ink-lo)]">
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock size={14} aria-hidden="true" /> Quinta, 20:00 · horário de Brasília
              </span>
              <span className="inline-flex items-center gap-1.5">
                <PlataformaIcone plataforma="youtube" size={14} /> YouTube
              </span>
              <span className="inline-flex items-center gap-1.5">
                <PlataformaIcone plataforma="facebook" size={14} /> Facebook
              </span>
            </span>
            <div className="mt-auto pt-4">
              <Demonstracao />
            </div>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <m.div key={passo} {...ENTRA} className="min-w-0">
              {passo === 'agendar' && (
                <div className="flex flex-col gap-3 text-sm">
                  <p className="text-pretty text-[var(--ink-hi)]">Título, data e hora, e os canais que você pretende usar.</p>
                  <p className="text-pretty text-[var(--ink-lo)]">O plano fica salvo na conta. Na hora, quem recebe de fato são os canais ligados e prontos.</p>
                  <Button size="sm" onClick={() => setPasso('preparar')} className="self-start">
                    Próximo: preparar
                  </Button>
                </div>
              )}
              {passo === 'preparar' && (
                <div className="flex flex-col gap-3">
                  <ul className="divide-y divide-[var(--line)]">
                    <Linha ok>Câmera e microfone liberados neste navegador.</Linha>
                    <Linha ok>YouTube · Doces da Marina vai receber a live.</Linha>
                    <Linha ok={false}>Facebook estava no plano e não vai receber: falta a chave.</Linha>
                  </ul>
                  <Button size="sm" onClick={() => setPasso('apresentar')} className="self-start">
                    Próximo: apresentar
                  </Button>
                </div>
              )}
              {passo === 'apresentar' && (
                <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-4 text-sm">
                  <p className="font-semibold text-[var(--ink-hi)]">Entrar ao vivo em Doces da Marina?</p>
                  <p className="mt-1 text-pretty text-[var(--ink-lo)]">O estúdio mostra a lista final antes de começar. Se um canal mudar com a janela aberta, ele pede para conferir de novo.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setPasso('agendar')}>
                      Recomeçar
                    </Button>
                  </div>
                </div>
              )}
            </m.div>
          </AnimatePresence>
        </div>
      </Moldura>
    </section>
  );
}

/* ── 6 · Ofertas ────────────────────────────────────────────────────────── */

export function SecaoOfertas() {
  const [oferta, setOferta] = useState<OfertaDaDemo>(OFERTA_PADRAO);
  const id = useId();
  const campo = (chave: keyof OfertaDaDemo, rotulo: string, max: number, dica?: string) => (
    <label className="flex flex-col gap-1.5 text-sm text-[var(--ink-hi)]" htmlFor={`${id}-${chave}`}>
      {rotulo}
      <input
        id={`${id}-${chave}`}
        value={oferta[chave]}
        maxLength={max}
        onChange={(e) => setOferta((o) => ({ ...o, [chave]: e.target.value }))}
        className="h-11 rounded-xl border border-[var(--line-ctl)] bg-[var(--well)] px-3 text-sm text-[var(--ink-hi)]"
      />
      {dica && <span className="text-xs text-[var(--ink-lo)]">{dica}</span>}
    </label>
  );
  return (
    <section id="ofertas" aria-labelledby="ofertas-titulo" className="scroll-mt-20">
      <CabecaDaSecao id="ofertas-titulo" rotulo="Ofertas" titulo="Mostre a oferta na hora certa.">
        <p>O QR code entra no programa com o título e o preço que você escreveu e leva ao link que você colou: a sua página de vendas. A compra acontece lá, fora do PwStreamer.</p>
      </CabecaDaSecao>
      <Moldura className="mt-8">
        <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1fr_20rem]">
          <PalcoDeDemonstracao
            cena="lado"
            convidadoNoPalco={false}
            ofertaNoPrograma
            oferta={oferta}
            descricao={`Demonstração: o slide da aula com a oferta ${oferta.titulo || 'sem título'}, ${oferta.preco || 'sem preço'}, e um QR code para ${oferta.link || OFERTA_PADRAO.link}.`}
          />
          <div className="flex flex-col gap-4">
            {campo('titulo', 'Título', 40)}
            {campo('preco', 'Preço', 20)}
            {campo('link', 'Link', 80, 'Escreva e aponte o celular: o QR é de verdade, gerado neste navegador.')}
            <Demonstracao />
          </div>
        </div>
      </Moldura>
    </section>
  );
}

/* ── 7 · Ferramentas ────────────────────────────────────────────────────── */

const ROTEIRO = [
  'Boa noite! Hoje a gente fala de preço.',
  'Primeiro: quanto custa o seu ingrediente?',
  'Depois: quanto vale a sua hora?',
  'E por fim: qual margem faz sentido?',
  'Fica até o fim: tem oferta especial.',
];

function Ferramenta({ Icone, titulo, legenda, children }: { Icone: typeof Film; titulo: string; legenda: string; children: ReactNode }) {
  return (
    <Moldura>
      <div className="flex h-full flex-col gap-3 p-5">
        <div className="flex items-center gap-2 text-sm font-medium text-[var(--ink-hi)]">
          <Icone size={16} aria-hidden="true" className="text-[var(--ink-lo)]" />
          {titulo}
        </div>
        <div className="flex min-h-24 flex-1 flex-col justify-center gap-2">{children}</div>
        <p className="text-pretty text-xs text-[var(--ink-lo)]">{legenda}</p>
      </div>
    </Moldura>
  );
}

function useRelogio(ligado: boolean) {
  const [s, setS] = useState(0);
  useEffect(() => {
    if (!ligado) return;
    setS(0);
    const id = window.setInterval(() => setS((v) => v + 1), 1000);
    return () => window.clearInterval(id);
  }, [ligado]);
  return s;
}

export function SecaoFerramentas() {
  const [pagina, setPagina] = useState(4);
  const [linha, setLinha] = useState(0);
  const [banner, setBanner] = useState(true);
  const [espelho, setEspelho] = useState(true);
  const [tocando, setTocando] = useState(false);
  const [gravando, setGravando] = useState(false);
  const [gravado, setGravado] = useState<number | null>(null);
  const tempo = useRelogio(gravando);
  const clipe = useRelogio(tocando);
  useEffect(() => {
    if (clipe >= 12) setTocando(false);
  }, [clipe]);

  return (
    <section id="ferramentas" aria-labelledby="ferramentas-titulo" className="scroll-mt-20">
      <CabecaDaSecao id="ferramentas-titulo" rotulo="Ferramentas" titulo="Tudo o que a aula pede, à mão.">
        <p>Cada quadro abaixo é um pedaço do estúdio com dados de exemplo. O PDF e a gravação ficam no seu computador; os clipes, os logos e os fundos ficam guardados na sua conta.</p>
      </CabecaDaSecao>
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Ferramenta Icone={FileText} titulo="Slides em PDF" legenda="Abra o PDF no estúdio e passe as páginas no programa. O arquivo não sai do seu computador.">
          <div className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-sm text-[var(--ink-hi)]">precificacao-aula-1.pdf</span>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-lo)]" aria-live="polite">
              {pagina} / 18
            </span>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" disabled={pagina <= 1} onClick={() => setPagina((p) => p - 1)}>
              Anterior
            </Button>
            <Button variant="ghost" size="sm" disabled={pagina >= 18} onClick={() => setPagina((p) => p + 1)}>
              Próxima
            </Button>
          </div>
        </Ferramenta>

        <Ferramenta Icone={ScrollText} titulo="Teleprompter" legenda="O roteiro rola na hora que você quiser, numa janela à parte perto da câmera. O público não vê.">
          <div className="relative h-20 overflow-hidden rounded-lg bg-[var(--bg)] px-3">
            <m.ul animate={{ y: -linha * 32 }} transition={{ duration: 0.3 }} className="pt-6">
              {ROTEIRO.map((t, i) => (
                <li key={t} className={`flex h-8 items-center text-sm ${i === linha ? 'text-[var(--ink-hi)]' : 'text-[var(--ink-dim)]'}`}>
                  {t}
                </li>
              ))}
            </m.ul>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setLinha((l) => (l + 1) % ROTEIRO.length)} className="self-start">
            Próxima linha
          </Button>
        </Ferramenta>

        <Ferramenta Icone={Film} titulo="Clipes de vídeo" legenda="Uma vinheta ou um depoimento entra no programa com o som, sem sair do estúdio.">
          <div className="h-1.5 overflow-hidden rounded-full bg-[var(--fill-2)]" role="progressbar" aria-label="Clipe de exemplo" aria-valuemin={0} aria-valuemax={12} aria-valuenow={clipe}>
            <div className="h-full bg-[var(--ink-hi)] transition-[width] duration-1000 ease-linear motion-reduce:transition-none" style={{ width: `${(clipe / 12) * 100}%` }} />
          </div>
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs tabular-nums text-[var(--ink-lo)]">0:{String(clipe).padStart(2, '0')} / 0:12</span>
            <Button variant="ghost" size="sm" aria-pressed={tocando} onClick={() => setTocando((v) => !v)} icon={tocando ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}>
              {tocando ? 'Pausar' : 'Tocar'}
            </Button>
          </div>
        </Ferramenta>

        <Ferramenta Icone={Type} titulo="Banners e terço inferior" legenda="Nome, chamada, letreiro e logo, na cor da sua marca, dentro da área segura.">
          <div className="relative h-16 overflow-hidden rounded-lg bg-[var(--color-n-0)]">
            <AnimatePresence initial={false}>
              {banner && (
                <m.div
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.25 }}
                  className="absolute bottom-2 left-2 bg-[var(--color-n-99)] px-2 py-1 text-[var(--color-n-3)]"
                >
                  <div className="text-xs font-bold leading-tight">Marina Duarte</div>
                  <div className="text-xs">Doces da Marina</div>
                </m.div>
              )}
            </AnimatePresence>
          </div>
          <Button variant="ghost" size="sm" aria-pressed={banner} onClick={() => setBanner((v) => !v)} className="self-start">
            {banner ? 'Tirar o banner' : 'Mostrar o banner'}
          </Button>
        </Ferramenta>

        <Ferramenta Icone={SwitchCamera} titulo="Câmera" legenda="Qualidade, enquadramento, espelho e croma, ajustados no próprio estúdio.">
          <div className="relative h-16 overflow-hidden rounded-lg bg-gradient-to-br from-[var(--color-n-28)] to-[var(--color-n-10)]">
            <m.svg
              viewBox="0 0 100 56"
              preserveAspectRatio="xMidYMax meet"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full"
              animate={{ scaleX: espelho ? -1 : 1 }}
              transition={{ duration: 0.25 }}
            >
              <circle cx="38" cy="23" r="10.5" fill="var(--color-n-80)" />
              <path d="M14 56c0-13 11-19 24-19s24 6 24 19z" fill="var(--color-n-58)" />
            </m.svg>
          </div>
          <Button variant="ghost" size="sm" aria-pressed={espelho} onClick={() => setEspelho((v) => !v)} className="self-start">
            Espelhar a imagem
          </Button>
        </Ferramenta>

        <Ferramenta Icone={Mic} titulo="Gravação no computador" legenda="O programa vira um arquivo .webm baixado pelo navegador quando você para. Nada fica guardado no PwStreamer.">
          <div className="flex items-center justify-between gap-2" aria-live="polite">
            <span className="text-sm text-[var(--ink-hi)]">
              {gravando ? (
                <>
                  Gravando <span className="font-mono tabular-nums">{`0:${String(tempo).padStart(2, '0')}`}</span>
                </>
              ) : gravado !== null ? (
                `aula-gravada.webm (0:${String(gravado).padStart(2, '0')}) no seu computador`
              ) : (
                'Pronto para gravar'
              )}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            aria-pressed={gravando}
            onClick={() => {
              if (gravando) setGravado(tempo);
              else setGravado(null);
              setGravando((v) => !v);
            }}
            icon={gravando ? <Square size={14} aria-hidden="true" /> : <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[var(--ink-hi)]" />}
            className="self-start"
          >
            {gravando ? 'Parar e baixar' : 'Gravar'}
          </Button>
        </Ferramenta>
      </div>
    </section>
  );
}

/* ── 9 · Perguntas ──────────────────────────────────────────────────────── */

const PLANO_DO_RTMP_PROPRIO = PLANS.find((plano) => plano.rtmpProprio)?.name ?? 'Standard';

const PERGUNTAS: { p: string; r: string }[] = [
  {
    p: 'Preciso instalar alguma coisa?',
    r: 'Não. O estúdio abre no navegador do computador, atualizado, como o Chrome ou o Edge. O navegador pede permissão para a câmera e o microfone na primeira vez.',
  },
  {
    p: 'Como o convidado entra?',
    r: 'Pelo link da sala, sem conta e sem instalar nada. Ele espera nos bastidores até você pôr no palco, e a página dele diz quando está no ar. Quantas pessoas aparecem juntas depende do plano.',
  },
  {
    p: 'Para quais plataformas eu transmito?',
    r: `Para YouTube, Facebook, Twitch, LinkedIn, Kick e outras: você cola o servidor e a chave que a plataforma mostra. Um servidor RTMP próprio entra a partir do plano ${PLANO_DO_RTMP_PROPRIO}. O número de canais ao mesmo tempo depende do plano.`,
  },
  {
    p: 'Onde o público assiste?',
    r: 'Nos canais que você conecta, como o YouTube e o Facebook. O PwStreamer não tem uma página para assistir nem para se inscrever: divulgue o link da live no canal.',
  },
  {
    p: 'Dá para apresentar pelo celular?',
    r: 'Para entrar ao vivo, use um computador. Pelo celular, você cuida da agenda, dos canais e da conta.',
  },
  {
    p: 'Onde fica a gravação?',
    r: 'No seu computador. Quando você para, o navegador baixa um arquivo .webm. O PwStreamer não guarda a gravação.',
  },
  {
    p: 'Como funciona o teste grátis?',
    r: 'São 30 dias com o estúdio inteiro, sem cartão. A assinatura abre em breve, por aqui mesmo; hoje nenhuma cobrança é feita.',
  },
  {
    p: 'E quando os 30 dias acabam?',
    r: `O estúdio continua abrindo para montar cenas e gravar no seu computador, mas entrar ao vivo pede um plano. Nada é cobrado sozinho. Enquanto a assinatura não abre, escreva para ${EMAIL_DE_CONTATO}.`,
  },
  {
    p: 'O PwStreamer vende pela oferta do QR code?',
    r: 'Não. O QR leva ao link que você escreveu. A venda, o pagamento e a entrega acontecem na sua página, fora do PwStreamer.',
  },
];

export function SecaoPerguntas() {
  return (
    <section id="perguntas" aria-labelledby="perguntas-titulo" className="scroll-mt-20">
      <CabecaDaSecao id="perguntas-titulo" rotulo="Perguntas" titulo="Antes de começar." />
      <div className="mt-8 divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {PERGUNTAS.map(({ p, r }) => (
          <details key={p} className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-base font-medium text-[var(--ink-hi)] [&::-webkit-details-marker]:hidden">
              {p}
              <span aria-hidden="true" className="text-xl leading-none text-[var(--ink-lo)] transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none">
                +
              </span>
            </summary>
            <p className="max-w-3xl pb-5 text-pretty text-[var(--ink-lo)]">{r}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
