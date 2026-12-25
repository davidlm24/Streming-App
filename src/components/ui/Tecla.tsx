import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

export type TomDaTecla = 'normal' | 'discreta' | 'acao' | 'perigo' | 'lancar' | 'armada';

interface TeclaProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * `acao` é a ação principal da tela; `perigo`, só dentro de uma confirmação;
   * `lancar` é a de entrar ao vivo, uma no produto inteiro; `armada` é a que
   * leva ao ar o que espera no preview; `discreta` não tem corpo.
   */
  tom?: TomDaTecla;
  /** 30, 36 e 40px de altura. A tecla `lancar` tem sempre 40. */
  tamanho?: 'p' | 'normal' | 'g';
  /** O glifo à esquerda da palavra. Decorativo: a palavra já diz o que a tecla faz. */
  icone?: ReactNode;
  /** Obrigatória: é a palavra que dá nome à tecla. Só com o glifo, use `TeclaDeIcone`. */
  children: ReactNode;
}

const TOM: Record<TomDaTecla, string> = {
  normal: '',
  discreta: 'tecla--discreta',
  acao: 'tecla--acao',
  perigo: 'tecla--perigo',
  lancar: 'tecla--lancar',
  armada: 'tecla--armada',
};

const TAMANHO = { p: 'tecla--p', normal: '', g: 'tecla--g' } as const;

const classes = (...partes: string[]) => partes.filter(Boolean).join(' ');

/**
 * A tecla do sistema v6: a única coisa sólida e com lado na mesa, porque só o
 * que se aperta tem lado. A aparência mora em `.tecla` no index.css.
 */
export const Tecla = forwardRef<HTMLButtonElement, TeclaProps>(function Tecla(
  { tom = 'normal', tamanho = 'normal', icone, className = '', children, type, ...resto },
  ref,
) {
  return (
    <button ref={ref} type={type ?? 'button'} className={classes('tecla', TAMANHO[tamanho], TOM[tom], className)} {...resto}>
      {icone}
      {children}
    </button>
  );
});

interface TeclaDeIconeProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  /** Obrigatório: uma tecla só com o glifo, sem nome, é muda para leitor de tela. */
  rotulo: string;
  /** `lancar` e `armada` ficam de fora: o que elas fazem se lê na palavra. */
  tom?: Exclude<TomDaTecla, 'lancar' | 'armada'>;
  tamanho?: 'p' | 'normal' | 'g';
  children: ReactNode;
}

/** A tecla quadrada, só com o glifo. O nome acessível é parte da assinatura. */
export const TeclaDeIcone = forwardRef<HTMLButtonElement, TeclaDeIconeProps>(function TeclaDeIcone(
  { rotulo, tom = 'normal', tamanho = 'normal', className = '', children, type, ...resto },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      className={classes('tecla', 'tecla--quadrada', TAMANHO[tamanho], TOM[tom], className)}
      {...resto}
      // Depois do resto: o TypeScript não confere atributo com hífen, e um aria-label vindo ali apagava o nome
      aria-label={rotulo}
    >
      {children}
    </button>
  );
});
