import { m } from 'motion/react';
import { CodigoQr } from '../CodigoQr';

/**
 * O programa de uma live de exemplo, desenhado em HTML para o site: o slide,
 * quem apresenta, o convidado, a oferta com QR code e o terço inferior. É
 * ilustração com dados de demonstração, não uma captura: as pessoas são
 * silhuetas e nada aqui fala com o estúdio de verdade.
 *
 * As cenas têm os nomes e a regra das do estúdio (lib/cenas): o convidado que
 * está no palco aparece em todas, ao lado de quem apresenta, e ninguém leva o
 * nome escrito em cima da imagem, porque o programa de verdade não escreve.
 *
 * As posições vêm em % do palco e o texto em cqw, como os gráficos do
 * estúdio, com um mínimo em px: no celular o palco tem 340px de largura, e a
 * oferta saía com letras de 5px.
 */

export type CenaDaDemo = 'camera' | 'lado' | 'grande';

export const CENAS_DA_DEMO: { valor: CenaDaDemo; rotulo: string }[] = [
  { valor: 'camera', rotulo: 'Só câmeras' },
  { valor: 'lado', rotulo: 'Lado a lado' },
  { valor: 'grande', rotulo: 'Câmera grande' },
];

interface Caixa {
  l: number;
  t: number;
  w: number;
  h: number;
  o?: number;
}

const caixa = (l: number, t: number, w: number, h: number, o = 1): Caixa => ({ l, t, w, h, o });

interface Layout {
  slide: Caixa;
  voce: Caixa;
  convidado: Caixa;
}

/** Cada cena só com quem apresenta e com o convidado no palco. */
const LAYOUTS: Record<CenaDaDemo, { sozinho: Layout; comConvidado: Layout }> = {
  camera: {
    sozinho: { slide: caixa(15, 15, 70, 70, 0), voce: caixa(0, 0, 100, 100), convidado: caixa(73.6, 30, 24, 24, 0) },
    comConvidado: { slide: caixa(15, 15, 70, 70, 0), voce: caixa(2.4, 22, 46.4, 46.4), convidado: caixa(51.2, 22, 46.4, 46.4) },
  },
  lado: {
    sozinho: { slide: caixa(2.4, 4.3, 69, 69), voce: caixa(73.6, 4.3, 24, 24), convidado: caixa(73.6, 31.3, 24, 24, 0) },
    comConvidado: { slide: caixa(2.4, 4.3, 69, 69), voce: caixa(73.6, 4.3, 24, 24), convidado: caixa(73.6, 31.3, 24, 24) },
  },
  grande: {
    sozinho: { slide: caixa(73.6, 4.3, 24, 24), voce: caixa(2.4, 4.3, 69, 69), convidado: caixa(37.6, 21.5, 33.8, 33.8, 0) },
    comConvidado: { slide: caixa(73.6, 4.3, 24, 24), voce: caixa(2.4, 21.5, 33.8, 33.8), convidado: caixa(37.6, 21.5, 33.8, 33.8) },
  },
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

/** Sem `https://`, alguns celulares pesquisam o texto do QR em vez de abrir a página. */
const enderecoDoQr = (link: string) => (/^[a-z][a-z0-9+.-]*:/i.test(link) ? link : `https://${link}`);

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
  const { slide, voce, convidado } = LAYOUTS[cena][convidadoNoPalco ? 'comConvidado' : 'sozinho'];

  return (
    <div
      role="img"
      aria-label={descricao}
      className={`relative aspect-video overflow-hidden rounded-xl bg-[var(--color-n-0)] transition-shadow duration-300 [container-type:inline-size] ${
        noAr ? 'shadow-[0_0_0_1.5px_var(--color-sig),0_0_48px_rgb(217_31_45/0.25)]' : 'shadow-[0_0_0_1px_var(--line-ctl)]'
      }`}
    >
      {/* O slide mede o texto por si mesmo: encolhe inteiro, como um PDF, na cena em que é o menor */}
      <Peca c={slide} className="bg-[var(--color-n-96)] text-[var(--color-n-3)] [container-type:inline-size]">
        <div className="absolute inset-0 flex flex-col justify-between" style={{ padding: '5% 5.5%' }}>
          <div className="flex flex-col" style={{ gap: '2cqw' }}>
            <div className="font-semibold text-[var(--color-n-36)]" style={{ fontSize: '2.9cqw' }}>
              Aula aberta · Precificação para confeitaria
            </div>
            <div className="max-w-[72%] font-bold leading-[1.08] tracking-tight" style={{ fontSize: '6.4cqw' }}>
              Quanto cobrar por um bolo?
            </div>
          </div>
          <div className="flex" style={{ gap: '0.6cqw', height: '5.8cqw' }}>
            <span className="bg-[var(--color-n-3)]" style={{ flex: 34 }} />
            <span className="bg-[var(--color-n-36)]" style={{ flex: 12 }} />
            <span className="bg-[var(--color-n-70)]" style={{ flex: 26 }} />
            <span className="bg-[var(--color-brand)]" style={{ flex: 28 }} />
          </div>
        </div>
      </Peca>

      <Peca c={voce} className="bg-gradient-to-br from-[var(--color-n-28)] to-[var(--color-n-10)]">
        <Silhueta claro />
      </Peca>

      <Peca c={convidado} escala={convidado.o === 0 ? 0.92 : 1} className="bg-gradient-to-br from-[var(--color-n-22)] to-[var(--color-n-6)]">
        <Silhueta />
      </Peca>

      <Peca c={caixa(58.6, 71.5, 39, 24.2, ofertaNoPrograma ? 1 : 0)} className="bg-[var(--color-n-96)] text-[var(--color-n-3)]">
        <div className="absolute inset-0 flex items-center" style={{ padding: '0 1.2cqw', gap: '1.4cqw' }}>
          <span className="block shrink-0 bg-white" style={{ width: '11.2cqw', height: '11.2cqw' }}>
            <CodigoQr texto={enderecoDoQr(oferta.link || OFERTA_PADRAO.link)} className="block h-full w-full" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate font-bold leading-tight" style={{ fontSize: 'max(1.9cqw, 10px)' }}>
              {oferta.titulo || ' '}
            </div>
            <div className="truncate font-bold leading-tight tabular-nums" style={{ fontSize: 'max(2.5cqw, 12px)' }}>
              {oferta.preco || ' '}
            </div>
            {/* Num palco estreito a dica não cabe em letra que se leia */}
            <div className="hidden leading-snug text-[var(--color-n-36)] @min-[44rem]:block" style={{ fontSize: '1.4cqw' }}>
              Aponte a câmera do celular para o código.
            </div>
          </div>
        </div>
      </Peca>

      <Peca c={caixa(2.4, 78, 44, 17.7)} className="bg-[var(--color-n-99)] text-[var(--color-n-3)]">
        <div className="absolute inset-0 flex flex-col justify-center" style={{ padding: '0 5%', gap: '0.3cqw' }}>
          <div className="truncate font-bold leading-tight tracking-tight" style={{ fontSize: 'max(2.3cqw, 11px)' }}>
            Marina Duarte
          </div>
          <div className="truncate font-medium leading-tight" style={{ fontSize: 'max(1.6cqw, 9px)' }}>
            Confeiteira na Doces da Marina
          </div>
        </div>
      </Peca>
    </div>
  );
}
