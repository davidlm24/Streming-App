import { useEffect, useRef, useState } from 'react';
import { CircleAlert, Check, LoaderCircle, QrCode, UserPlus } from 'lucide-react';
import { Button } from '../ui/Button';
import { Segmentado } from '../ui/Segmentado';
import { CENAS_DA_DEMO, PalcoDeDemonstracao, type CenaDaDemo } from './PalcoDeDemonstracao';

type Ar = 'ensaio' | 'conectando' | 'no-ar';

const relogio = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/**
 * O estúdio no herói: troque a cena, chame o convidado, mostre a oferta e
 * entre ao vivo — de mentira, e a tela diz isso. O relógio do ar é a única
 * coisa que anda sozinha, e só depois de alguém apertar "Entrar ao vivo".
 */
export function DemoDoEstudio() {
  const [cena, setCena] = useState<CenaDaDemo>('pessoas');
  const [palco, setPalco] = useState(true);
  const [oferta, setOferta] = useState(true);
  const [ar, setAr] = useState<Ar>('ensaio');
  const [segundos, setSegundos] = useState(0);
  const conexao = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (ar !== 'no-ar') return;
    const id = window.setInterval(() => setSegundos((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [ar]);
  useEffect(() => () => window.clearTimeout(conexao.current), []);

  const alternarAr = () => {
    window.clearTimeout(conexao.current);
    if (ar === 'ensaio') {
      setAr('conectando');
      setSegundos(0);
      conexao.current = window.setTimeout(() => setAr('no-ar'), 1600);
    } else {
      setAr('ensaio');
      setSegundos(0);
    }
  };

  const noAr = ar === 'no-ar';
  const nomeDaCena = CENAS_DA_DEMO.find((c) => c.valor === cena)!.rotulo;
  const descricao = `Demonstração do programa na cena ${nomeDaCena}: ${palco && cena !== 'camera' ? 'Marina e o convidado Rafael' : 'Marina'}${
    cena === 'camera' ? '' : ', o slide da aula'
  }${oferta ? ', e a oferta Curso completo por R$ 197,00 com QR code' : ''}.`;

  return (
    <div className="rounded-2xl bg-gradient-to-b from-white/20 to-white/[0.04] p-px shadow-[0_40px_120px_rgb(0_0_0/0.7)]">
      <div className="overflow-hidden rounded-[15px] bg-[var(--bg)]">
        <div className="flex h-11 items-center gap-2.5 border-b border-[var(--line)] px-3.5 text-sm">
          <span className="text-[var(--ink-lo)]">Estúdio</span>
          <span aria-hidden="true" className="text-[var(--ink-dim)]">
            /
          </span>
          <span className="min-w-0 truncate font-medium text-[var(--ink-hi)]">Aula aberta: precificação para confeitaria</span>
          <span
            className={`ml-auto inline-flex h-7 shrink-0 items-center gap-2 rounded-xl px-2.5 font-semibold transition-colors duration-200 ${
              noAr ? 'bg-[var(--color-sig)]/15 text-[var(--color-sig-lift)]' : 'bg-white/[0.06] text-[var(--ink-lo)]'
            }`}
          >
            <span aria-hidden="true" className={`h-[7px] w-[7px] rounded-full ${noAr ? 'bg-[var(--color-sig)]' : 'bg-[var(--color-n-36)]'}`} />
            {ar === 'ensaio' ? 'Ensaio' : ar === 'conectando' ? 'Conectando' : 'Ao vivo'}
            <span className="font-mono font-medium tabular-nums text-[var(--ink-hi)]">{relogio(segundos)}</span>
          </span>
        </div>

        <div className="px-3 pt-3 sm:px-4 sm:pt-4">
          <PalcoDeDemonstracao cena={cena} convidadoNoPalco={palco} ofertaNoPrograma={oferta} noAr={noAr} descricao={descricao} />
        </div>

        <div className="flex flex-wrap items-center gap-2 px-3 py-3 sm:px-4">
          <div className="max-w-full overflow-x-auto">
            <div className="w-max">
            <Segmentado<CenaDaDemo> rotulo="Cenas da demonstração" opcoes={CENAS_DA_DEMO} valor={cena} onChange={setCena} />
          </div>
          </div>
          <Button variant="ghost" size="sm" aria-pressed={palco} onClick={() => setPalco((v) => !v)} icon={<UserPlus size={16} aria-hidden="true" />}>
            {palco ? 'Rafael no palco' : 'Pôr Rafael no palco'}
          </Button>
          <Button variant="ghost" size="sm" aria-pressed={oferta} onClick={() => setOferta((v) => !v)} icon={<QrCode size={16} aria-hidden="true" />}>
            {oferta ? 'Oferta no programa' : 'Mostrar oferta'}
          </Button>
          <Button variant={ar === 'ensaio' ? 'primary' : 'danger'} size="sm" onClick={alternarAr} className="sm:ml-auto">
            {ar === 'ensaio' ? 'Entrar ao vivo' : 'Encerrar'}
          </Button>
        </div>

        {/* Só a fase é anunciada: o relógio, que muda a cada segundo, fica de fora */}
        <p role="status" className="sr-only">
          {ar === 'ensaio' ? '' : ar === 'conectando' ? 'Demonstração: conectando aos canais.' : 'Demonstração: ao vivo no YouTube.'}
        </p>
        <div
          className="flex min-h-10 flex-wrap items-center gap-x-6 gap-y-1.5 border-t border-[var(--line)] px-3 py-2 text-xs text-[var(--ink-lo)] sm:px-4"
        >
          <span className="inline-flex items-center gap-1.5">
            {ar === 'conectando' ? (
              <LoaderCircle size={13} aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
            ) : (
              <Check size={13} aria-hidden="true" />
            )}
            <span className="text-[var(--ink-hi)]">YouTube · Doces da Marina</span>
            {ar === 'ensaio' ? 'pronto' : ar === 'conectando' ? 'conectando…' : `no ar há ${relogio(segundos)}`}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CircleAlert size={13} aria-hidden="true" />
            <span className="text-[var(--ink-hi)]">Facebook · Marina Duarte</span>
            fora desta live: sem chave
          </span>
          <span className="sm:ml-auto">Demonstração: nada sai desta página.</span>
        </div>
      </div>
    </div>
  );
}
