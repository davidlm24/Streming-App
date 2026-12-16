import { useEffect, useMemo, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import type { Destination } from '../types';
import { estadoDoCanal, nomeDaPlataforma } from '../lib/canais';
import { assinaturaDosDestinos, fraseDaDivergencia, fraseDaFalta, resumoDosDestinos } from '../lib/destinos';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { PlataformaIcone } from './ui/PlataformaIcone';

/**
 * A confirmação de "Entrar ao vivo": quem vai receber a live, pelo nome, e o
 * que diverge do que o webinar planejou.
 *
 * Era um diálogo de uma frase ("Entrar ao vivo em 2 canais?"), e a transmissão
 * pegava os canais prontos DEPOIS do clique: um canal ligado noutra aba
 * enquanto a pergunta estava aberta entrava sem ser visto. Agora a lista à
 * vista é a lista enviada (`onConfirmar` devolve exatamente esses canais), e
 * se ela mudar com o diálogo aberto, o botão pede para conferir de novo antes
 * de entrar.
 *
 * Em `revisao`, é a mesma lista sem a pergunta: o "Ver" dos canais no estúdio
 * mostra quem vai receber, em vez de abrir o formulário de conectar canal.
 */
export function ConfirmarAoVivo({
  aberto,
  revisao = false,
  canais,
  planejadas,
  avisos,
  direto,
  onConfirmar,
  onCancelar,
  onRevisarCanais,
}: {
  aberto: boolean;
  /** Só mostrar quem recebe, sem entrar ao vivo. */
  revisao?: boolean;
  /** Os canais da conta, ao vivo: a confirmação acompanha cada mudança. */
  canais: Destination[];
  /** O que o webinar planejou; sem webinar (ou sem canais nele), não há comparação. */
  planejadas?: string[];
  /** O que o público vai receber de errado: sem microfone, mudo, sem câmera. */
  avisos: string[];
  direto: boolean;
  onConfirmar: (destinatarios: Destination[]) => void;
  onCancelar: () => void;
  onRevisarCanais: () => void;
}) {
  const resumo = useMemo(() => resumoDosDestinos(canais, planejadas), [canais, planejadas]);
  const assinatura = assinaturaDosDestinos(canais);
  // A lista que a pessoa viu ao abrir, ou ao conferir de novo
  const [vista, setVista] = useState(assinatura);
  useEffect(() => {
    if (aberto) setVista(assinaturaDosDestinos(canais));
    // Só ao abrir: depois, a diferença entre `vista` e a assinatura atual é o aviso
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto]);
  const mudou = aberto && !revisao && vista !== assinatura;
  const n = resumo.recebem.length;
  const divergencia = fraseDaDivergencia(resumo);
  const extras = new Set(resumo.extras.map((e) => e.id));

  const confirmar = () => {
    if (mudou) {
      setVista(assinatura);
      return;
    }
    onConfirmar(canais.filter((c) => estadoDoCanal(c) === 'pronto'));
  };

  return (
    <Modal
      isOpen={aberto}
      onClose={onCancelar}
      title={revisao ? 'Quem recebe a live' : n === 1 ? `Entrar ao vivo em ${resumo.recebem[0].nome}?` : `Entrar ao vivo em ${n} canais?`}
      description={
        revisao
          ? 'Os canais que vão receber o programa quando você entrar ao vivo.'
          : `O programa começa a ir para os canais abaixo assim que a conexão abrir.${direto ? '' : ' O que está no preview continua fora do ar até o corte.'}`
      }
      size="lg"
      footer={
        revisao ? (
          <>
            <Button variant="ghost" onClick={onRevisarCanais}>
              Configurar canais
            </Button>
            <Button onClick={onCancelar}>Fechar</Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={onCancelar}>
              Cancelar
            </Button>
            <Button variant="ghost" onClick={onRevisarCanais}>
              Revisar canais
            </Button>
            <Button onClick={confirmar} disabled={n === 0}>
              {mudou ? 'Conferir a nova lista' : avisos.length || (resumo.temPlano && !resumo.confere) ? 'Entrar mesmo assim' : 'Entrar ao vivo'}
            </Button>
          </>
        )
      }
    >
      {mudou && (
        <p role="alert" className="mb-4 flex items-start gap-2 text-sm text-[var(--ink-hi)] text-pretty">
          <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
          Os canais mudaram enquanto esta janela estava aberta. Confira a lista de novo antes de entrar.
        </p>
      )}

      <h3 className="text-xs font-medium text-[var(--ink-dim)]">{revisao ? 'Vão receber' : 'Vão receber a live'}</h3>
      {n === 0 ? (
        <p className="mt-2 text-sm text-[var(--ink-hi)]">Nenhum canal ligado está pronto.</p>
      ) : (
        <ul className="mt-1 divide-y divide-[var(--line)]">
          {resumo.recebem.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-2.5">
              <PlataformaIcone plataforma={r.plataforma} className="shrink-0 text-[var(--ink-hi)]" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--ink-hi)]">{r.nome}</span>
              <span className="text-xs text-[var(--ink-lo)]">
                {nomeDaPlataforma(r.plataforma)}
                {extras.has(r.id) && ' · fora do plano'}
              </span>
            </li>
          ))}
        </ul>
      )}

      {resumo.faltando.length > 0 && (
        <>
          <h3 className="mt-4 text-xs font-medium text-[var(--ink-dim)]">Planejados que não vão receber</h3>
          <ul className="mt-1 divide-y divide-[var(--line)]">
            {resumo.faltando.map((f) => (
              <li key={f.plataforma} className="flex items-center gap-3 py-2.5">
                <PlataformaIcone plataforma={f.plataforma} className="shrink-0 text-[var(--ink-hi)]" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--ink-hi)]">{f.nomePlanejado}</span>
                <span className="flex items-center gap-1 text-xs text-[var(--ink-hi)]">
                  <CircleAlert size={12} aria-hidden="true" />
                  {fraseDaFalta(f)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {(divergencia || (!revisao && avisos.length > 0)) && (
        <div className="mt-4 space-y-1.5 text-sm text-[var(--ink-hi)] text-pretty">
          {divergencia && <p>{divergencia}</p>}
          {!revisao && avisos.map((a) => (
            <p key={a}>{a}</p>
          ))}
        </div>
      )}
    </Modal>
  );
}
