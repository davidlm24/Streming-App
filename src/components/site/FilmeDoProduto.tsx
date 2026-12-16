import { useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { Button } from '../ui/Button';

/**
 * O filme de 40 segundos: uma gravação do estúdio de verdade, com legendas
 * em pt-BR, transcrição e controles nativos (o brief, seção 3).
 *
 * Ainda não foi gravado: falta a imagem de quem apresenta (a câmera de teste
 * só mostra um padrão). Enquanto `FILME` for null, a página não mostra o
 * botão nem o player, e o herói fica com a demonstração interativa. Para
 * publicar: ponha o MP4, o pôster e o .vtt em `public/filme/` e preencha
 * `FILME`. O vídeo só desce quando alguém aperta para assistir; o pôster é
 * o que carrega antes.
 */
export const FILME = null as { mp4: string; poster: string; legendas: string } | null;

/** Os capítulos e a transcrição: o roteiro do brief, que o filme vai seguir. */
export const CAPITULOS: { inicio: number; legenda: string }[] = [
  { inicio: 0, legenda: 'Abra seu webinar no estúdio.' },
  { inicio: 5, legenda: 'Confira o som, a câmera e os canais.' },
  { inicio: 11, legenda: 'Receba convidados e escolha quem aparece.' },
  { inicio: 18, legenda: 'Apresente seus slides com o roteiro à mão.' },
  { inicio: 25, legenda: 'Mostre sua oferta na hora certa.' },
  { inicio: 33, legenda: 'Grave a apresentação no seu computador.' },
];

const tempo = (s: number) => `0:${String(s).padStart(2, '0')}`;

export function FilmeDoProduto() {
  const [tocando, setTocando] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  if (!FILME) return null;

  const pular = (s: number) => {
    setTocando(true);
    requestAnimationFrame(() => {
      if (!video.current) return;
      video.current.currentTime = s;
      void video.current.play().catch(() => undefined);
    });
  };

  return (
    <figure className="flex flex-col gap-3">
      <div className="relative aspect-video overflow-hidden rounded-xl bg-[var(--color-n-0)]">
        {tocando && !falhou ? (
          <video
            ref={video}
            src={FILME.mp4}
            poster={FILME.poster}
            controls
            autoPlay
            playsInline
            preload="metadata"
            onError={() => setFalhou(true)}
            className="h-full w-full"
          >
            <track kind="captions" srcLang="pt-BR" label="Português" src={FILME.legendas} default />
          </video>
        ) : (
          <>
            <img src={FILME.poster} alt="O estúdio do PwStreamer, no início do filme" width={1280} height={720} decoding="async" className="h-full w-full object-cover" />
            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
              {falhou ? (
                <p className="max-w-sm px-6 text-center text-sm text-white">O filme não carregou. A transcrição, abaixo, conta o mesmo.</p>
              ) : (
                <Button size="lg" onClick={() => setTocando(true)} icon={<Play size={18} aria-hidden="true" />}>
                  Assistir à demonstração <span className="font-mono text-sm font-normal tabular-nums">0:40</span>
                </Button>
              )}
            </div>
          </>
        )}
      </div>
      <figcaption className="flex flex-col gap-2">
        <ol className="grid gap-1 sm:grid-cols-3 lg:grid-cols-6" aria-label="Capítulos do filme">
          {CAPITULOS.map((c) => (
            <li key={c.inicio}>
              <button
                type="button"
                onClick={() => pular(c.inicio)}
                className="flex w-full flex-col gap-0.5 rounded-lg p-2 text-left text-sm text-[var(--ink-lo)] transition-colors duration-150 hover:bg-[var(--panel)] hover:text-[var(--ink-hi)] cursor-pointer"
              >
                <span className="font-mono text-xs tabular-nums">{tempo(c.inicio)}</span>
                {c.legenda}
              </button>
            </li>
          ))}
        </ol>
        <details className="text-sm text-[var(--ink-lo)]">
          <summary className="min-h-11 cursor-pointer content-center">Transcrição</summary>
          <p className="text-pretty">{CAPITULOS.map((c) => c.legenda).join(' ')}</p>
        </details>
      </figcaption>
    </figure>
  );
}
