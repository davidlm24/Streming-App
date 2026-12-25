import { forwardRef, type HTMLAttributes } from 'react';

interface LampadaProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /**
   * `ok` é um disco (pronto), `aviso` um triângulo (pede cuidado), `desligada`
   * um anel, `andamento` meia lua. Sem estado, é o disco da cor do texto, o da
   * placa "No ar".
   */
  estado?: 'ok' | 'aviso' | 'desligada' | 'andamento';
}

/**
 * A lâmpada do sistema v6. Nunca aparece sem a palavra ao lado, e por isso é
 * decorativa: o leitor de tela lê a palavra. A aparência mora em `.lampada` no
 * index.css.
 */
export const Lampada = forwardRef<HTMLSpanElement, LampadaProps>(function Lampada({ estado, className = '', ...resto }, ref) {
  return <span ref={ref} {...resto} className={`lampada ${estado ? `lampada--${estado}` : ''} ${className}`.replace(/\s+/g, ' ').trim()} aria-hidden="true" />;
});
