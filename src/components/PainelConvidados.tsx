import { useState } from 'react';
import { Check, Copy, MicOff, RefreshCw, UserX, Volume2, VolumeX } from 'lucide-react';
import type { PessoaDaSala } from '../lib/sala/malha';
import { leituraDaLigacao, leituraDoLugar, lugarDoConvidado, type PalcoDosConvidados } from '../lib/sala/palco';
import { useModoDireto } from '../context/ModoDaMesa';
import { AcaoDeTexto } from './ui/AcaoDeTexto';
import { Button } from './ui/Button';
import { Switch } from './ui/Switch';
import { useToast } from './ui/Toast';

/**
 * O painel Convidados: o link da sala e quem já entrou por ele.
 *
 * O link é o segredo da sala, como no Meet: quem o tem entra na conversa.
 * Entrar na conversa não é ir ao ar — "Pôr no palco" é o que leva o
 * convidado às cenas, e o corte é o que o leva ao programa. O
 * limite de pessoas no palco é o do plano, contando quem opera.
 *
 * O retorno da conversa (quem opera ouvindo os convidados) NÃO mora aqui:
 * mora no Estudio (MonitoresDaSala), que fica montado com qualquer
 * ferramenta aberta. Para o ar, a voz de cada um só entra quando ele está
 * no programa (SomDoPrograma.convidadosNoAr).
 */
interface PainelConvidadosProps {
  link: string;
  onNovoLink: () => void;
  conectada: boolean;
  pessoas: PessoaDaSala[];
  /** Quem está no palco, e quem o programa mostra e deixa ouvir agora. */
  palco: PalcoDosConvidados;
  /** Quem saiu da sala nesta sessão, do mais recente ao mais antigo. */
  saidas: { id: string; nome: string; em: number }[];
  /** Pessoas no palco no máximo, contando quem opera (o plano manda). */
  limiteDePessoas: number;
  onPalco: (id: string, entra: boolean) => void;
  /** Corta (ou devolve) a voz de um convidado no programa; na conversa ele segue sendo ouvido. */
  onSilenciar: (id: string, cala: boolean) => void;
  /** Encerra a chamada com um convidado; pergunta antes. */
  onTirar: (id: string) => void;
  /** Refaz a ligação com quem está na sala sem som nem imagem. */
  onTentarDeNovo: (id: string) => void;
  /** Os nomes sobre as pessoas no programa; vale na hora. */
  nomesNoPrograma: boolean;
  onNomesNoPrograma: (ligados: boolean) => void;
}

export function PainelConvidados({ link, onNovoLink, conectada, pessoas, palco, saidas, limiteDePessoas, onPalco, onSilenciar, onTirar, onTentarDeNovo, nomesNoPrograma, onNomesNoPrograma }: PainelConvidadosProps) {
  const direto = useModoDireto();
  const toast = useToast();
  const [copiado, setCopiado] = useState(false);
  const { noPalco, silenciados } = palco;
  const lugares = Math.max(0, limiteDePessoas - 1 - noPalco.length);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      toast.error('Não deu para copiar', 'Copie o link do campo com Ctrl+C.');
    }
  };

  return (
    <div className="space-y-6 p-4">
      <section aria-labelledby="convite-da-sala">
        <h3 id="convite-da-sala" className="text-sm font-medium text-[var(--ink-hi)]">
          Convite
        </h3>
        <p className="mt-1 text-pretty text-xs text-[var(--ink-lo)]">
          Quem abrir este link entra na conversa com você, sem conta — e fica fora do ar até você pôr no palco. O link é o mesmo em todos os seus computadores.
        </p>
        <div className="mt-2 flex items-center gap-2">
          <input
            readOnly
            value={link}
            onFocus={(e) => e.currentTarget.select()}
            aria-label="Link da sala de convidados"
            className="h-11 min-w-0 flex-1 rounded-2xl border border-[var(--line-ctl)] bg-[var(--well)] px-3 font-mono text-xs text-[var(--ink)]"
          />
          <Button variant="ghost" onClick={() => void copiar()} icon={copiado ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />} className="min-h-11 shrink-0">
            {copiado ? 'Copiado' : 'Copiar'}
          </Button>
        </div>
        <AcaoDeTexto tamanho="xs" icone={<RefreshCw size={12} aria-hidden="true" />} onClick={onNovoLink} className="mt-2 min-h-11 text-left">
          Gerar um link novo (o antigo deixa de valer)
        </AcaoDeTexto>
      </section>

      <section aria-labelledby="nomes-no-programa" className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 id="nomes-no-programa" className="text-sm font-medium text-[var(--ink-hi)]">
            Nomes no programa
          </h3>
          <p className="mt-1 text-pretty text-xs text-[var(--ink-lo)]">
            Com duas pessoas ou mais na tela, o público vê o nome de cada uma. O convidado escreve o dele; desligar tira todos na hora.
          </p>
        </div>
        <Switch checked={nomesNoPrograma} onChange={onNomesNoPrograma} rotulo="Mostrar os nomes no programa" />
      </section>

      <section aria-labelledby="quem-esta-na-sala">
        <h3 id="quem-esta-na-sala" className="text-sm font-medium text-[var(--ink-hi)]">
          Na sala
        </h3>
        {pessoas.length === 0 ? (
          <p className="mt-1 text-pretty text-xs text-[var(--ink-lo)]">
            {!conectada ? 'Conectando à sala…' : saidas.length > 0 ? 'Ninguém na sala agora. Quem saiu pode voltar pelo mesmo link.' : 'Ninguém entrou ainda. Mande o link do convite.'}
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {pessoas.map((p) => {
              const estaNoPalco = noPalco.includes(p.id);
              const lugar = leituraDaLigacao(p.ligacao) ?? leituraDoLugar(lugarDoConvidado(p.id, palco), direto);
              const calado = silenciados.includes(p.id);
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-[var(--panel)] p-2">
                  <div className="h-12 w-[4.75rem] shrink-0 overflow-hidden rounded-lg bg-[var(--stage)]">
                    {p.camera && !p.semVideo ? (
                      <video
                        ref={(el) => {
                          if (el && el.srcObject !== p.camera) el.srcObject = p.camera;
                        }}
                        autoPlay
                        playsInline
                        muted
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div aria-hidden="true" className="flex h-full w-full items-center justify-center text-sm font-medium text-[var(--ink-lo)]">
                        {p.nome.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-sm text-[var(--ink-hi)]">
                      <span className="truncate">{p.nome}</span>
                      {p.mudo && <MicOff size={12} aria-label="mudo" className="shrink-0 text-[var(--ink-lo)]" />}
                    </p>
                  </div>
                  {/* As ações vão na linha de baixo: ao lado do nome, na coluna estreita, o botão o cortava */}
                  <p className={`w-full text-pretty px-1 text-xs ${lugar.tom === 'aviso' ? 'text-[var(--aviso)]' : 'text-[var(--ink-lo)]'}`}>
                    {lugar.tom === 'aviso' && <span aria-hidden="true">{lugar.sinal} </span>}
                    {lugar.frase}
                    {calado && !noPalco.includes(p.id) && ' A voz está silenciada para quando entrar no programa.'}
                  </p>
                  <div className="flex w-full flex-wrap items-center gap-x-4 px-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onPalco(p.id, !estaNoPalco)}
                      disabled={!estaNoPalco && lugares === 0}
                      title={
                        !estaNoPalco && lugares === 0
                          ? `O plano põe até ${limiteDePessoas} pessoas na tela, contando você.`
                          : !estaNoPalco && direto
                            ? 'Entra no programa na hora, ao lado de quem já está na cena'
                            : undefined
                      }
                      className="min-h-11 shrink-0"
                    >
                      {estaNoPalco ? 'Tirar do palco' : 'Pôr no palco'}
                    </Button>
                    {p.ligacao === 'falhou' && (
                      <AcaoDeTexto tamanho="xs" sublinhada icone={<RefreshCw size={12} aria-hidden="true" />} onClick={() => onTentarDeNovo(p.id)} className="min-h-11">
                        Tentar conectar agora
                      </AcaoDeTexto>
                    )}
                    <AcaoDeTexto
                      tamanho="xs"
                      icone={calado ? <Volume2 size={12} aria-hidden="true" /> : <VolumeX size={12} aria-hidden="true" />}
                      onClick={() => onSilenciar(p.id, !calado)}
                      className="min-h-11"
                    >
                      {calado ? 'Devolver a voz ao programa' : 'Silenciar no programa'}
                    </AcaoDeTexto>
                    <AcaoDeTexto tamanho="xs" icone={<UserX size={12} aria-hidden="true" />} onClick={() => onTirar(p.id)} className="min-h-11">
                      Tirar da sala
                    </AcaoDeTexto>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {saidas.length > 0 && (
          <ul className="mt-2 space-y-1" aria-label="Quem saiu da sala">
            {saidas.map((s) => (
              <li key={s.id} className="text-pretty text-xs text-[var(--ink-lo)]">
                {s.nome} saiu às{' '}
                {new Date(s.em).toLocaleTimeString('pt-BR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </li>
            ))}
          </ul>
        )}
        {pessoas.length > 0 && (
          <p className="mt-2 text-pretty text-xs text-[var(--ink-lo)]">
            {lugares === 0
              ? `O palco está cheio: o plano põe até ${limiteDePessoas} pessoas na tela, contando você.`
              : `Cabem mais ${lugares} no palco (${limiteDePessoas} pessoas na tela pelo plano, contando você).`}
          </p>
        )}
      </section>
    </div>
  );
}
