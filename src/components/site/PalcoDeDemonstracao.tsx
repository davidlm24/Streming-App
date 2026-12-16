import { m } from 'motion/react';
import { CodigoQr } from '../CodigoQr';

/**
 * O programa de uma live de exemplo, desenhado em HTML para o site: o slide,
 * quem apresenta, o convidado, a oferta com QR code e o terço inferior. É
 * ilustração com dados de demonstração, não uma captura: as pessoas são
 * silhuetas e nada aqui fala com o estúdio de verdade.
 *
 * As posições vêm em % do palco e o texto em cqw, como os gráficos do
 * estúdio: o mesmo desenho serve no herói, numa seção estreita e no celular.
 */

export type CenaDaDemo = 'camera' | 'slide' | 'pessoas' | 'lado';

export const CENAS_DA_DEMO: { valor: CenaDaDemo; rotulo: string }[] = [
  { valor: 'camera', rotulo: 'Câmera' },
  { valor: 'slide', rotulo: 'Slide e você' },
  { valor: 'pessoas', rotulo: 'Slide e pessoas' },
  { valor: 'lado', rotulo: 'Lado a lado' },
];

interface Caixa {
  l: number;
  t: number;
  w: number;
  h: number;
  o?: number;
}

const caixa = (l: number, t: number, w: number, h: number, o = 1): Caixa => ({ l, t, w, h, o });

const LAYOUTS: Record<CenaDaDemo, { slide: Caixa; voce: Caixa; convidado: Caixa }> = {
  camera: { slide: caixa(15, 15, 70, 70, 0), voce: caixa(0, 0, 100, 100), convidado: caixa(73.6, 30, 24, 24, 0) },
  slide: { slide: caixa(2.4, 4.3, 72, 72), voce: caixa(76.4, 4.3, 21.2, 21.2), convidado: caixa(76.4, 28, 21.2, 21.2, 0) },
  pessoas: { slide: caixa(2.4, 4.3, 69, 69), voce: caixa(73.6, 4.3, 24, 24), convidado: caixa(73.6, 31.3, 24, 24) },
  lado: { slide: caixa(15, 15, 70, 70, 0), voce: caixa(2.4, 8, 46.4, 46.4), convidado: caixa(51.2, 8, 46.4, 46.4) },
};

const MOVIMENTO = { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const };

/** Uma caixa do palco: anda e muda de tamanho com a cena (no reduzir movimento, corta). */
function Peca({ c, className = '', children, escala = 1 }: { c: Caixa; className?: string; children: React.ReactNode; escala?: number }) {
  return (
    <m.div
      aria-hidden="true"
      initial={false}
      animate={{ left: `${c.l}%`, top: `${c.t}%`, width: `${c.w}%`, height: `${c.h}%`, opacity: c.o ?? 1, scale: escala }}
      transition={{ ...MOVIMENTO, opacity: { duration: 0.28 } }}
      className={`absolute overflow-hidden ${className}`}
    >
      {children}
    </m.div>
  );
}

function Silhueta({ claro }: { claro?: boolean }) {
  return (
    <svg viewBox="0 0 100 56" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
      <circle cx="50" cy="23" r="10.5" fill={claro ? 'var(--color-n-80)' : 'var(--color-n-70)'} />
      <path d="M26 56c0-13 11-19 24-19s24 6 24 19z" fill={claro ? 'var(--color-n-58)' : 'var(--color-n-46)'} />
    </svg>
  );
}

function NomeNaImagem({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="absolute bottom-[5%] left-[3%] bg-black/60 font-medium text-white"
      style={{ fontSize: '1.15cqw', padding: '0.25cqw 0.7cqw' }}
    >
      {children}
    </span>
  );
}

export interface OfertaDaDemo {
  titulo: string;
  preco: string;
  link: string;
}

export const OFERTA_PADRAO: OfertaDaDemo = {
  titulo: 'Curso completo',
  preco: 'R$ 197,00',
  link: 'example.com/curso',
};

export function PalcoDeDemonstracao({
  cena,
  convidadoNoPalco,
  ofertaNoPrograma,
  oferta = OFERTA_PADRAO,
  noAr = false,
  descricao,
}: {
  cena: CenaDaDemo;
  convidadoNoPalco: boolean;
  ofertaNoPrograma: boolean;
  oferta?: OfertaDaDemo;
  noAr?: boolean;
  /** O que o leitor de tela ouve no lugar da imagem. */
  descricao: string;
}) {
  const atual = LAYOUTS[cena];
  let voce = atual.voce;
  let convidado = { ...atual.convidado };
  if (cena === 'lado' && !ofertaNoPrograma) {
    voce = caixa(2.4, 26.8, 46.4, 46.4);
    convidado = caixa(51.2, 26.8, 46.4, 46.4);
  }
  if (!convidadoNoPalco || cena === 'camera') convidado = { ...convidado, o: 0 };
  const qr = cena === 'lado' ? caixa(74.6, 60, 23, 35) : caixa(73.6, 58.3, 24, 37.4);
  if (!ofertaNoPrograma) qr.o = 0;

  return (
    <div
      role="img"
      aria-label={descricao}
      className={`relative aspect-video overflow-hidden rounded-xl bg-[var(--color-n-0)] transition-shadow duration-300 [container-type:inline-size] ${
        noAr ? 'shadow-[0_0_0_1.5px_var(--color-sig),0_0_48px_rgb(217_31_45/0.25)]' : 'shadow-[0_0_0_1px_var(--line-ctl)]'
      }`}
    >
      <Peca c={atual.slide} className="bg-[var(--color-n-96)] text-[var(--color-n-3)]">
        <div className="absolute inset-0 flex flex-col justify-between" style={{ padding: '5% 5.5%' }}>
          <div className="flex flex-col" style={{ gap: '1.4cqw' }}>
            <div className="font-semibold text-[var(--color-n-36)]" style={{ fontSize: '1.35cqw' }}>
              Aula aberta · Precificação para confeitaria
            </div>
            <div className="max-w-[72%] font-bold leading-[1.08] tracking-tight" style={{ fontSize: '4.2cqw' }}>
              Quanto cobrar por um bolo?
            </div>
          </div>
          <div className="flex" style={{ gap: '0.4cqw', height: '4cqw' }}>
            <span className="bg-[var(--color-n-3)]" style={{ flex: 34 }} />
            <span className="bg-[var(--color-n-36)]" style={{ flex: 12 }} />
            <span className="bg-[var(--color-n-70)]" style={{ flex: 26 }} />
            <span className="bg-[var(--color-brand)]" style={{ flex: 28 }} />
          </div>
        </div>
      </Peca>

      <Peca c={voce} className="bg-gradient-to-br from-[var(--color-n-28)] to-[var(--color-n-10)]">
        <Silhueta claro />
        <NomeNaImagem>Marina Duarte</NomeNaImagem>
      </Peca>

      <Peca c={convidado} escala={convidado.o === 0 ? 0.92 : 1} className="bg-gradient-to-br from-[var(--color-n-22)] to-[var(--color-n-6)]">
        <Silhueta />
        <NomeNaImagem>Rafael Lima · convidado</NomeNaImagem>
      </Peca>

      <Peca c={qr} className="bg-[var(--color-n-96)] text-[var(--color-n-3)]">
        <div className="absolute inset-0 flex flex-col" style={{ padding: '6%', gap: '0.8cqw' }}>
          <div className="flex items-center" style={{ gap: '1cqw' }}>
            <span className="block shrink-0 bg-white" style={{ width: '8.4cqw', height: '8.4cqw' }}>
              <CodigoQr texto={oferta.link || OFERTA_PADRAO.link} className="block h-full w-full" />
            </span>
            <div className="min-w-0">
              <div className="truncate font-bold leading-tight" style={{ fontSize: '1.35cqw' }}>
                {oferta.titulo || ' '}
              </div>
              <div className="truncate font-bold tabular-nums" style={{ fontSize: '1.9cqw' }}>
                {oferta.preco || ' '}
              </div>
            </div>
          </div>
          <div className="leading-snug text-[var(--color-n-36)]" style={{ fontSize: '1.05cqw' }}>
            Aponte a câmera do celular para o código.
          </div>
        </div>
      </Peca>

      <Peca c={caixa(2.4, 78, 40, 17, cena === 'lado' ? 0 : 1)} className="bg-[var(--color-n-99)] text-[var(--color-n-3)]">
        <div className="absolute inset-0 flex flex-col justify-center" style={{ padding: '0 5%', gap: '0.3cqw' }}>
          <div className="font-bold leading-tight tracking-tight" style={{ fontSize: '2.3cqw' }}>
            Marina Duarte
          </div>
          <div className="font-medium" style={{ fontSize: '1.35cqw' }}>
            Confeiteira e professora · Doces da Marina
          </div>
        </div>
      </Peca>
    </div>
  );
}
