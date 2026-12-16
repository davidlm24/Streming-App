import { useEffect, useState, type ReactNode } from 'react';
import { Check, CircleAlert, Loader2, X } from 'lucide-react';
import { acoesDoCanal, leituraDoCanal, type CanalDaLive, type TomDoCanal } from '../lib/canaisDaLive';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';

/** O estado de cada canal por ícone e palavra, nunca só por cor. */
const ICONES: Record<TomDoCanal, ReactNode> = {
  ok: <Check size={16} aria-hidden="true" />,
  esperando: <Loader2 size={16} aria-hidden="true" className="motion-safe:animate-spin" />,
  atencao: <CircleAlert size={16} aria-hidden="true" />,
  falha: <X size={16} aria-hidden="true" />,
};

/**
 * Os canais desta live, com o que o motor disse de cada um: no ar, conectando,
 * sem resposta, religando ou caído, desde quando e por quê.
 *
 * Mora aqui, e não no formulário de Canais, porque aquele formulário diz se
 * um canal está configurado ("Pronto": tem servidor e chave), não se está
 * recebendo a live — no ar, as duas coisas divergem, e era o formulário que
 * o contador da barra abria.
 *
 * Por canal: "Tentar de novo" no caído (o motor zera as quedas e tenta já)
 * e "Tirar da live" num canal ativo, menos o último — tirar o último é
 * encerrar, e isso é "Encerrar transmissão". A resposta volta do motor como
 * estado do canal; até lá, o botão espera.
 */
export function CanaisDaLive({
  aberto,
  onFechar,
  canais,
  onConfigurar,
  onTentarDeNovo,
  onTirar,
}: {
  aberto: boolean;
  onFechar: () => void;
  canais: CanalDaLive[];
  /** Abre o formulário de Canais (servidor e chave), que vale para a próxima live. */
  onConfigurar: () => void;
  onTentarDeNovo: (id: string) => void;
  /** Pode pedir confirmação; resolve true quando o pedido foi feito ao motor. */
  onTirar: (id: string) => Promise<boolean>;
}) {
  // "Há 40 s" anda sozinho enquanto o diálogo está aberto
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    if (!aberto) return;
    setAgora(Date.now());
    const id = window.setInterval(() => setAgora(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [aberto]);

  // O pedido em curso por canal, guardado com o estado em que foi feito: quando o motor responde, o
  // estado muda e o botão volta. Um pedido que o motor ignorou (o canal mudou nesse meio tempo) solta em 8 s
  const [pedidos, setPedidos] = useState<Record<string, { estado: string; em: number }>>({});
  const esperando = (c: CanalDaLive) => pedidos[c.id]?.estado === c.estado && agora - pedidos[c.id].em < 8000;
  const pedir = (c: CanalDaLive, estado: string) => {
    const em = Date.now();
    setAgora(em);
    setPedidos((p) => ({ ...p, [c.id]: { estado, em } }));
  };
  const noAr = canais.filter((c) => c.estado === 'no-ar').length;

  return (
    <Modal
      isOpen={aberto}
      onClose={onFechar}
      title="Canais desta live"
      description={
        noAr === 0
          ? 'Nenhum canal está recebendo a live agora.'
          : `${noAr} de ${canais.length} ${canais.length === 1 ? 'canal recebe' : 'canais recebem'} a live agora.`
      }
      size="md"
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => {
              onFechar();
              onConfigurar();
            }}
          >
            Configurar canais
          </Button>
          <Button onClick={onFechar}>Fechar</Button>
        </>
      }
    >
      <ul className="divide-y divide-[var(--line)]">
        {canais.map((canal) => {
          const leitura = leituraDoCanal(canal, agora);
          const acoes = acoesDoCanal(canal, canais);
          const alta = leitura.tom !== 'esperando';
          return (
            <li key={canal.id} className="flex items-start gap-3 py-3">
              <span className={`mt-0.5 shrink-0 ${alta ? 'text-[var(--ink-hi)]' : 'text-[var(--ink-lo)]'}`}>{ICONES[leitura.tom]}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-[var(--ink-hi)]">
                  <span className="font-medium">{canal.nome}</span>
                  <span className="text-[var(--ink-lo)]"> · {leitura.palavra}</span>
                </p>
                <p className={`mt-0.5 text-pretty text-xs ${leitura.tom === 'atencao' || leitura.tom === 'falha' ? 'text-[var(--ink-hi)]' : 'text-[var(--ink-lo)]'}`}>
                  {leitura.frase}
                </p>
              </div>
              {(acoes.tentarDeNovo || acoes.tirar) && (
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {acoes.tentarDeNovo && (
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={esperando(canal)}
                      aria-label={`Tentar de novo: ${canal.nome}`}
                      onClick={() => {
                        pedir(canal, canal.estado);
                        onTentarDeNovo(canal.id);
                      }}
                    >
                      Tentar de novo
                    </Button>
                  )}
                  {acoes.tirar && (
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={esperando(canal)}
                      aria-label={`Tirar da live: ${canal.nome}`}
                      onClick={async () => {
                        const estado = canal.estado;
                        if (await onTirar(canal.id)) pedir(canal, estado);
                      }}
                    >
                      Tirar da live
                    </Button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-pretty text-xs text-[var(--ink-lo)]">
        Mudar o servidor ou a chave em Configurar canais vale para a próxima live; esta segue com o que foi enviado ao entrar.
      </p>
    </Modal>
  );
}
