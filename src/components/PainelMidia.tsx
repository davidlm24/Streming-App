import { Trash2 } from 'lucide-react';
import type { ClipeNoPalco } from '../types';
import type { SituacaoDoClipe } from '../lib/playerDoClipe';
import { fraseDaFalhaDoEnvio, useMidiaDoEstudio, type ItemDeMidia } from '../context/MidiaDoEstudio';
import { useDestinoDoPalco, useModoDireto } from '../context/ModoDaMesa';
import { FORMATOS } from '../lib/midiaDaConta';
import { CartaoDoPalco, EnviarArquivo, EstadoNoPalco, FalhaNoPainel, NotaDaMidia } from './PecasDoPainel';
import { Button } from './ui/Button';
import { ErroDeCampo } from './ui/ErroDeCampo';
import { Switch } from './ui/Switch';
import { useConfirm } from './ui/ConfirmDialog';

/**
 * Os clipes de vídeo. Um clipe entra no lugar da tela e toca no programa a
 * partir do corte, com o som só ali, num player só (lib/playerDoClipe):
 * trocar de cena não o recomeça, e numa cena sem tela ele pausa e continua
 * quando a tela volta. No preview, um clipe que ainda não está no programa
 * fica parado no primeiro quadro; o que já está mostra o quadro do programa.
 *
 * Um clipe que não está neste navegador baixa da conta quando vai para o
 * preview, e entra nele assim que chega: baixar todos a cada entrada gastaria
 * o tráfego do plano.
 *
 * Antes o clipe começava a tocar assim que subia e entrava nos dois monitores
 * sem corte, com os controles do navegador por cima da imagem e o som em
 * dobro. O painel aceitava AVI e MKV, que o navegador não toca, e prometia
 * "transmitir". A trilha sonora saiu: tocava só no alto-falante de quem opera.
 */
/** O que vem depois de "no programa": só o que foge do normal, que é tocar. */
const PALAVRA_DA_SITUACAO: Record<SituacaoDoClipe, string | null> = {
  tocando: null,
  pausado: 'pausado',
  'no fim': 'no fim',
  bloqueado: 'parado',
};

/** Um clipe que ainda não está nesta aba diz como vem; o que já chegou não diz nada. */
function chegadaDoClipe(clipe: ItemDeMidia): string | null {
  if (clipe.chegada === 'na-conta') return 'Baixa da sua conta ao entrar.';
  if (clipe.chegada === 'na-fila') return 'Na fila para baixar da sua conta.';
  if (clipe.chegada === 'baixando') return clipe.progresso === null ? 'Baixando da sua conta…' : `Baixando da sua conta… ${clipe.progresso}%`;
  if (clipe.chegada === 'falhou') return 'Não abriu nesta tela.';
  return null;
}

export function PainelMidia({
  clipeNoPreview,
  clipeNoPrograma,
  situacaoNoPrograma,
  telaNoPrograma,
  onTocarNoPrograma,
  onClipe,
  pedido,
  onPedir,
}: {
  clipeNoPreview: ClipeNoPalco | null;
  /** O id do clipe que está no programa. */
  clipeNoPrograma: string | null;
  /** Como está o clipe do programa; null sem clipe no programa. */
  situacaoNoPrograma: SituacaoDoClipe | null;
  /** A cena do programa desenha a tela. Sem ela, "Tocar de novo" só volta ao começo. */
  telaNoPrograma: boolean;
  /** Toca o clipe do programa: do começo, se chegou ao fim. Vale na hora, como iniciar o cronômetro. */
  onTocarNoPrograma: () => void;
  onClipe: (clipe: ClipeNoPalco | null) => void;
  /** O id do clipe pedido que ainda está chegando da conta: entra sozinho quando chegar. */
  pedido: string | null;
  onPedir: (id: string) => void;
}) {
  const destino = useDestinoDoPalco();
  const direto = useModoDireto();
  const midia = useMidiaDoEstudio();
  const clipes = midia.itens.clipe;
  const falha = midia.falhaDoEnvio?.tipo === 'clipe' ? midia.falhaDoEnvio : null;
  const confirmar = useConfirm();

  const porNoPreview = (clipe: ItemDeMidia) => {
    if (clipe.url) {
      onClipe({ id: clipe.id, nome: clipe.nome, url: clipe.url });
      return;
    }
    onPedir(clipe.id);
    midia.baixar(clipe.id);
  };

  const excluir = async (clipe: { id: string; nome: string }) => {
    const ok = await confirmar({
      title: `Excluir ${clipe.nome}?`,
      description: `O arquivo sai da sua conta, em todos os aparelhos. Se estiver no programa, ${direto ? 'sai dele agora' : 'continua lá até o próximo corte'}.`,
      confirmLabel: 'Excluir o clipe',
      destructive: true,
    });
    if (!ok || !(await midia.excluir(clipe.id))) return;
    if (clipeNoPreview?.id === clipe.id) onClipe(null);
  };

  return (
    <div className="flex flex-col gap-2 px-3 pb-4">
      {/* Enquanto a conta não responde, nada: dizer "nenhum" antes de saber seria mentira */}
      {midia.leitura === 'pronta' && clipes.length === 0 && (
        <p className="px-1 text-pretty text-xs text-[var(--ink-lo)]">
          Nenhum clipe ainda. Um clipe aparece no lugar da tela compartilhada e toca no programa {direto ? 'na hora' : 'a partir do corte'}, com o som.
        </p>
      )}
      {midia.leitura === 'pronta' && clipes.length > 0 && (
        <ul aria-label="Clipes de vídeo" className="flex flex-col gap-2">
          {clipes.map((clipe) => {
            const noPreview = clipeNoPreview?.id === clipe.id;
            const noPrograma = clipeNoPrograma === clipe.id;
            const situacao = noPrograma ? situacaoNoPrograma : null;
            const chegada = chegadaDoClipe(clipe);
            // Enquanto procura a cópia ou baixa, espera; sem cópia, baixa e entra ao chegar
            const chegando = clipe.chegada === 'abrindo' || clipe.chegada === 'na-fila' || clipe.chegada === 'baixando';
            return (
              <li key={clipe.id}>
                <CartaoDoPalco
                  titulo={clipe.nome}
                  detalhe={chegada ? <span className="tabular-nums">{chegada}</span> : undefined}
                  estado={
                    <EstadoNoPalco
                      noPrograma={noPrograma}
                      noPreview={noPreview}
                      extra={situacao && PALAVRA_DA_SITUACAO[situacao] && <span className="text-[var(--ink-lo)]">{PALAVRA_DA_SITUACAO[situacao]}</span>}
                    />
                  }
                  interruptor={
                    <Switch
                      rotulo={`Mostrar ${clipe.nome} no ${destino}`}
                      checked={noPreview || pedido === clipe.id}
                      ocupado={chegando}
                      onChange={(liga) => (liga ? porNoPreview(clipe) : onClipe(null))}
                    />
                  }
                  acoes={[{ rotulo: 'Excluir…', icone: <Trash2 size={14} />, perigo: true, onSelect: () => void excluir(clipe) }]}
                >
                  {situacao === 'no fim' ? (
                    <Button variant="ghost" size="sm" onClick={onTocarNoPrograma} className="max-lg:min-h-11">
                      {telaNoPrograma ? 'Tocar de novo' : 'Voltar ao começo'}
                    </Button>
                  ) : (
                    situacao === 'bloqueado' && <FalhaNoPainel frase="O navegador não deixou o clipe tocar no programa." onTentarDeNovo={onTocarNoPrograma} />
                  )}
                </CartaoDoPalco>
              </li>
            );
          })}
        </ul>
      )}

      <EnviarArquivo
        rotulo="Enviar vídeo (MP4 ou WebM, até 50 MB)"
        aceita={FORMATOS.clipe.join(',')}
        progresso={midia.enviando.clipe}
        onArquivo={(arquivo) => void midia.enviar('clipe', arquivo)}
      />
      {falha && <ErroDeCampo id="erro-do-envio-de-video">{fraseDaFalhaDoEnvio('clipe', falha.motivo)}</ErroDeCampo>}
      <div className="px-1">
        <NotaDaMidia tipo="clipe" />
      </div>
      {clipes.length > 0 && (
        <p className="px-1 text-pretty text-xs text-[var(--ink-lo)]">Numa cena sem tela, o clipe pausa, e continua quando a tela volta.</p>
      )}
    </div>
  );
}
