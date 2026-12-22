import { useEffect, useRef, type CSSProperties } from 'react';

/** O nível abaixo do qual o medidor fica vazio, em dBFS. */
const PISO_DB = -60;
/** Quanto cada barrinha responde ao nível: as do meio sobem mais, como num sinal de voz. */
const PESOS = [0.55, 0.9, 1.15, 0.7];

const paraNivel = (db: number) => Math.min(1, Math.max(0, (db - PISO_DB) / -PISO_DB));

/**
 * O nível do microfone, lido do próprio stream pelo Web Audio, em quatro
 * barrinhas ao lado do ícone (estúdio v5): dentro do ladrilho, dizem que a voz
 * está chegando sem ocupar outro lugar da barra. A leitura em dB e o pico
 * saíram: durante a live, a pergunta é "estou sendo ouvido?".
 *
 * O medidor antigo era `Math.random` imitando fala. Este mede o RMS do sinal a
 * cada quadro e escreve direto no DOM, sem re-render do React. Em silêncio as
 * barras ficam no mínimo, e não somem: apagadas, pareceriam defeito.
 */
export function MedidorDeAudio({ stream, mudo }: { stream: MediaStream | null; mudo: boolean }) {
  const barrasRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const barras = barrasRef.current;
    const trilha = stream?.getAudioTracks()[0];
    if (!barras) return;
    barras.style.setProperty('--nivel', '0');
    if (!stream || !trilha || mudo) return;

    let contexto: AudioContext | null = null;
    let quadro = 0;
    try {
      contexto = new AudioContext();
      void contexto.resume();
      const fonte = contexto.createMediaStreamSource(new MediaStream([trilha]));
      const analisador = contexto.createAnalyser();
      analisador.fftSize = 1024;
      fonte.connect(analisador);
      const amostras = new Float32Array(analisador.fftSize);

      const medir = () => {
        analisador.getFloatTimeDomainData(amostras);
        let soma = 0;
        for (let i = 0; i < amostras.length; i++) soma += amostras[i] * amostras[i];
        const rms = Math.sqrt(soma / amostras.length);
        const db = rms > 0 ? Math.max(PISO_DB, 20 * Math.log10(rms)) : PISO_DB;
        barras.style.setProperty('--nivel', paraNivel(db).toFixed(3));
        quadro = requestAnimationFrame(medir);
      };
      quadro = requestAnimationFrame(medir);
    } catch {
      // Sem Web Audio (ou sem permissão), o medidor fica no mínimo em vez de inventar um nível.
    }

    return () => {
      cancelAnimationFrame(quadro);
      void contexto?.close();
    };
  }, [stream, mudo]);

  return (
    <span ref={barrasRef} aria-hidden="true" style={{ '--nivel': 0 } as CSSProperties} className="flex h-3.5 items-end gap-0.5">
      {PESOS.map((peso) => (
        <span
          key={peso}
          className="h-full w-[3px] origin-bottom rounded-[1px] bg-current"
          style={{ transform: `scaleY(clamp(0.2, calc(var(--nivel) * ${peso}), 1))` }}
        />
      ))}
    </span>
  );
}
