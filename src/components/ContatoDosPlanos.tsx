import { Mail } from 'lucide-react';
import { EMAIL_DE_CONTATO, linkDeContato } from '../lib/contato';

/**
 * A saída de quem precisa de um plano enquanto a assinatura não abre. O
 * endereço fica à vista ao lado do botão: quem usa o e-mail no navegador não
 * tem programa para o `mailto:` abrir, e o clique não faria nada.
 */
export function ContatoDosPlanos({ destaque = false, className = '' }: { destaque?: boolean; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${className}`}>
      <a href={linkDeContato('Plano do PwStreamer')} className={`btn ${destaque ? '' : 'btn--ghost'} min-h-11`}>
        <Mail size={16} aria-hidden="true" />
        Falar com a gente
      </a>
      <p className="text-sm text-[var(--ink-lo)]">
        ou escreva para <span className="select-all text-[var(--ink-hi)]">{EMAIL_DE_CONTATO}</span>
      </p>
    </div>
  );
}
