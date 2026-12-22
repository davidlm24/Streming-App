import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronRight, ChevronsLeft, Link2, MicOff, RefreshCw, UserPlus, UserX, Users, Volume2, VolumeX } from 'lucide-react';
import type { PessoaDaSala } from '../lib/sala/malha';
import { excecaoDaPessoa, leituraDaLigacao, leituraDoLugar, lugarDoConvidado, type PalcoDosConvidados } from '../lib/sala/palco';
import { useModoDireto } from '../context/ModoDaMesa';
import { Button } from './ui/Button';
import { ControleDoDock } from './ui/ControleDoDock';
import { Menu, type ItemDeMenu } from './ui/Menu';
import { Switch } from './ui/Switch';

/**
 * As pessoas na chamada, começando por quem opera (estúdio v5): a coluna da
 * esquerda no computador e a ferramenta Pessoas no celular, com as mesmas
 * peças. Era uma faixa sob o palco E uma ferramenta à direita, que mostravam
 * as mesmas pessoas com ações diferentes, ligadas por um "Abrir a sala" que
 * não abria sala nenhuma.
 *
 * O link é o segredo da sala, como no Meet: quem o tem entra na conversa.
 * Entrar na conversa não é ir ao ar: "Pôr no palco" é o que leva o convidado
 * às cenas. O retorno da conversa (quem opera ouvindo os convidados) NÃO mora
 * aqui: mora no Estudio, que fica montado com a coluna aberta ou fechada.
 */
export interface PessoasProps {
  /** A câmera de quem opera, para o cartão "Você". */
  localStream: MediaStream | null;
  /** O nome de quem opera: a inicial fica no lugar da câmera quando ela não mostra ninguém. */
  nome: string;
  cameraDesligada: boolean;
  mudo: boolean;
  /** O programa chega a pelo menos um canal. */
  aoVivo: boolean;
  link: string;
  onNovoLink: () => void;
  conectada: boolean;
  pessoas: PessoaDaSala[];
  /** Quem está no palco, e quem o programa mostra e deixa ouvir agora. */
  palco: PalcoDosConvidados;
  /** Quem saiu da sala nesta sessão, do mais recente ao mais antigo. */
  saidas: { id: string; nome: string; em: number }[];
  /** Quem chegou e quem opera ainda não viu. */
  chegadas: string[];
  onVistas: () => void;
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

/** `trilho` é a coluna fechada, só com os rostos; `coluna`, aberta; `celular`, a ferramenta na largura da tela. */
type Forma = 'trilho' | 'coluna' | 'celular';

/** Quanto tempo o botão de palco ignora cliques depois que a lista muda: o segundo clique de um duplo caía em outra pessoa. */
const TRAVA_MS = 400;

const TAMANHO: Record<Forma, string> = { trilho: 'h-[2.375rem] w-14', coluna: 'w-18', celular: 'h-[2.625rem] w-18' };

function Miniatura({ stream, semVideo, inicial, mudo, forma, className = '' }: { stream: MediaStream | null; semVideo: boolean; inicial: string; mudo: boolean; forma: Forma; className?: string }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-lg bg-[var(--stage)] ${TAMANHO[forma]} ${className}`}>
      {stream && !semVideo ? (
        <video
          ref={(el) => {
            if (el && el.srcObject !== stream) el.srcObject = stream;
          }}
          autoPlay
          playsInline
          muted
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true" className="flex h-full w-full items-center justify-center text-sm font-medium text-[var(--ink-lo)]">
          {inicial}
        </span>
      )}
      {mudo && (
        <span className="absolute bottom-0.5 left-0.5 inline-flex rounded bg-[var(--panel)] p-0.5 text-[var(--aviso)]">
          <MicOff size={12} aria-label="mudo" />
        </span>
      )}
    </span>
  );
}

const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0] || nome;

/** Uma linha curta sob o nome: o que foge do esperado, em sinal e palavra. */
function Excecao({ sinal, palavra, tom }: { sinal: string; palavra: string; tom: 'aviso' | 'quieto' }) {
  return (
    <span className={`text-xs leading-4 ${tom === 'aviso' ? 'text-[var(--aviso)]' : 'text-[var(--ink-lo)]'}`}>
      <span aria-hidden="true">{sinal}</span> {palavra}
    </span>
  );
}

const LINHA: Record<Forma, string> = {
  trilho: 'flex flex-col items-center gap-1 text-center text-xs font-medium leading-4 text-[var(--ink)]',
  coluna: 'flex gap-2.5 rounded-xl border border-[var(--tecla)] bg-[var(--panel)] p-2',
  celular: 'flex items-center gap-2.5',
};

/** Quem opera: abre o palco, porque a câmera dele está sempre nas cenas. Não tem botão: ninguém se tira do palco. */
function Voce({ localStream, nome, cameraDesligada, mudo, forma }: Pick<PessoasProps, 'localStream' | 'nome' | 'cameraDesligada' | 'mudo'> & { forma: Forma }) {
  return (
    <li className={LINHA[forma]}>
      <Miniatura stream={localStream} semVideo={cameraDesligada} inicial={nome.charAt(0).toUpperCase() || 'V'} mudo={mudo} forma={forma} className={forma === 'coluna' ? 'h-[2.625rem]' : ''} />
      <span className={forma === 'trilho' ? '' : 'self-center text-sm font-medium text-[var(--ink-hi)]'}>Você</span>
    </li>
  );
}

function Convidado({
  pessoa,
  palco,
  forma,
  chegou,
  cheio,
  limiteDePessoas,
  aoAlternar,
  onSilenciar,
  onTirar,
  onTentarDeNovo,
}: Pick<PessoasProps, 'palco' | 'limiteDePessoas' | 'onSilenciar' | 'onTirar' | 'onTentarDeNovo'> & {
  pessoa: PessoaDaSala;
  forma: Forma;
  chegou: boolean;
  cheio: boolean;
  aoAlternar: (id: string, entra: boolean) => void;
}) {
  const direto = useModoDireto();
  const noPalco = palco.noPalco.includes(pessoa.id);
  const calado = palco.silenciados.includes(pessoa.id);
  const excecao = excecaoDaPessoa(pessoa, palco) ?? (chegou ? { sinal: '▲', palavra: 'Chegou', tom: 'aviso' as const } : null);
  const leitura = leituraDaLigacao(pessoa.ligacao) ?? leituraDoLugar(lugarDoConvidado(pessoa.id, palco), direto);
  const frase = calado && !noPalco ? `${leitura.frase} A voz está silenciada para quando entrar no programa.` : leitura.frase;
  // O que está errado fica escrito: numa dica, quem usa toque ou teclado não chegava ao porquê
  const porque = excecao?.tom === 'aviso' && !chegou && <span className="text-pretty text-xs leading-4 text-[var(--ink-lo)]">{frase}</span>;
  const semLugar = !noPalco && cheio;
  const itens: ItemDeMenu[] = [
    {
      rotulo: calado ? 'Devolver a voz ao programa' : 'Silenciar no programa',
      icone: calado ? <Volume2 size={14} /> : <VolumeX size={14} />,
      onSelect: () => onSilenciar(pessoa.id, !calado),
    },
    ...(pessoa.ligacao === 'falhou' ? [{ rotulo: 'Tentar conectar agora', icone: <RefreshCw size={14} />, onSelect: () => onTentarDeNovo(pessoa.id) }] : []),
    { rotulo: 'Tirar da sala…', icone: <UserX size={14} />, perigo: true, onSelect: () => onTirar(pessoa.id) },
  ];
  return (
    <li id={`pessoa-${pessoa.id}`} tabIndex={-1} aria-label={`${pessoa.nome}. ${chegou ? 'Chegou agora. ' : ''}${frase}`} title={frase} className={`${LINHA[forma]} ${forma === 'trilho' ? '' : 'outline-offset-2'}`}>
      <Miniatura
        stream={pessoa.camera}
        semVideo={!!pessoa.semVideo}
        inicial={pessoa.nome.charAt(0).toUpperCase()}
        mudo={!!pessoa.mudo}
        forma={forma}
        className={`${forma === 'coluna' ? 'h-16' : ''} ${chegou && forma === 'trilho' ? 'outline-2 outline-[var(--aviso)]' : ''}`}
      />
      {forma === 'trilho' ? (
        <>
          <span className="max-w-full truncate px-0.5">{primeiroNome(pessoa.nome)}</span>
          {excecao && <Excecao {...excecao} />}
        </>
      ) : (
        <div className={`flex min-w-0 flex-1 ${forma === 'coluna' ? 'flex-col gap-1' : 'items-center gap-2'}`}>
          <div className={`flex min-w-0 items-center gap-1.5 ${forma === 'coluna' ? 'min-h-7' : 'flex-1'}`}>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium text-[var(--ink-hi)]">{pessoa.nome}</span>
              {forma === 'celular' && excecao && <Excecao {...excecao} />}
              {forma === 'celular' && porque}
            </span>
            {forma === 'coluna' && <Menu flutuante rotulo={`Mais ações para ${pessoa.nome}`} itens={itens} classeDoGatilho={PONTINHOS} />}
          </div>
          {forma === 'coluna' && excecao && (
            <span className="flex flex-col">
              <Excecao {...excecao} />
              {porque}
            </span>
          )}
          <Button
            data-palco
            variant="ghost"
            size="sm"
            onClick={() => aoAlternar(pessoa.id, !noPalco)}
            disabled={semLugar}
            title={
              semLugar
                ? `O plano põe até ${limiteDePessoas} pessoas na tela, contando você.`
                : !noPalco && direto
                  ? 'Entra no programa na hora, ao lado de quem já está na cena'
                  : undefined
            }
            aria-label={`${noPalco ? 'Tirar do palco' : 'Pôr no palco'}: ${pessoa.nome}`}
            className={forma === 'coluna' ? 'w-full px-1' : 'min-h-11 shrink-0'}
          >
            {noPalco ? 'Tirar do palco' : 'Pôr no palco'}
          </Button>
          {forma === 'celular' && <Menu flutuante rotulo={`Mais ações para ${pessoa.nome}`} itens={itens} classeDoGatilho={`${PONTINHOS} size-11`} />}
        </div>
      )}
    </li>
  );
}

const PONTINHOS =
  'inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-lo)] transition-colors duration-150 hover:bg-[var(--tecla)] hover:text-[var(--ink-hi)] cursor-pointer';

/** O convite: copiar é o botão; ver o link e trocá-lo ficam no menu ao lado. */
function useConvite(link: string, aoFalhar?: () => void) {
  const [copiado, setCopiado] = useState(false);
  const [linkAVista, setLinkAVista] = useState(false);
  const relogio = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(relogio.current), []);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      window.clearTimeout(relogio.current);
      relogio.current = window.setTimeout(() => setCopiado(false), 2500);
    } catch {
      // Sem a área de transferência, o link aparece para copiar à mão
      setLinkAVista(true);
      aoFalhar?.();
    }
  };
  return { copiado, copiar, linkAVista, setLinkAVista };
}

function PeDoConvite({
  link,
  onNovoLink,
  convite,
  temGente,
  nomesNoPrograma,
  onNomesNoPrograma,
  className = '',
}: Pick<PessoasProps, 'link' | 'onNovoLink' | 'nomesNoPrograma' | 'onNomesNoPrograma'> & {
  convite: ReturnType<typeof useConvite>;
  temGente: boolean;
  className?: string;
}) {
  const { copiado, copiar, linkAVista, setLinkAVista } = convite;
  return (
    <div className={`flex shrink-0 flex-col gap-2.5 border-t border-[var(--line)] p-2.5 ${className}`}>
      {temGente && (
        <div className="flex min-h-7 items-center justify-between gap-3 px-1.5 text-sm text-[var(--ink)]" title="Com duas pessoas ou mais na tela, o público vê o nome de cada uma. O convidado escreve o dele.">
          <span aria-hidden="true">Nomes no programa</span>
          <Switch checked={nomesNoPrograma} onChange={onNomesNoPrograma} rotulo="Nomes no programa" />
        </div>
      )}
      {linkAVista && (
        <input
          readOnly
          autoFocus
          value={link}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Link da sala de convidados"
          className="h-11 w-full min-w-0 rounded-xl border px-3 font-mono text-xs"
        />
      )}
      <div className="flex gap-1.5">
        <Button variant="ghost" onClick={() => void copiar()} icon={<UserPlus size={18} aria-hidden="true" />} title="Copia o link da sala. Quem abrir entra na conversa, fora do ar." className="min-w-0 flex-1 max-sm:min-h-11">
          {copiado ? 'Link copiado' : 'Convidar'}
        </Button>
        <Menu
          flutuante
          rotulo="Mais opções do convite"
          classeDoGatilho="inline-flex size-10 items-center justify-center rounded-xl bg-[var(--tecla)] text-[var(--ink-hi)] transition-colors duration-150 hover:bg-[var(--tecla-2)] cursor-pointer max-sm:size-11"
          itens={[
            { rotulo: linkAVista ? 'Esconder o link' : 'Mostrar o link', icone: <Link2 size={14} />, onSelect: () => setLinkAVista(!linkAVista) },
            { rotulo: 'Gerar um link novo…', icone: <RefreshCw size={14} />, onSelect: onNovoLink },
          ]}
        />
      </div>
    </div>
  );
}

/** As duas listas: quem está no palco, com quem opera na frente, e quem espera no bastidor. */
function Listas({ forma, chegadas, onPalco, ...p }: PessoasProps & { forma: Forma }) {
  const direto = useModoDireto();
  const { pessoas, palco, limiteDePessoas, aoVivo, conectada, saidas } = p;
  const noPalco = pessoas.filter((x) => palco.noPalco.includes(x.id));
  const noBastidor = pessoas.filter((x) => !palco.noPalco.includes(x.id));
  const cheio = limiteDePessoas - 1 - palco.noPalco.length <= 0;
  const fechada = forma === 'trilho';

  // A lista mudou de lugar sob o ponteiro: por um instante, o clique não vale
  const mudouEm = useRef(0);
  const chave = `${forma}|${noPalco.map((x) => x.id).join()}|${noBastidor.map((x) => x.id).join()}`;
  useEffect(() => {
    mudouEm.current = Date.now();
  }, [chave]);
  // Ir de uma lista à outra remonta o cartão, e sair da sala o desmonta: o
  // foco vai atrás da pessoa ou, sem ela, ao título do palco. Só se caiu no <body>.
  const focarDepois = useRef<string | null>(null);
  const refDoTitulo = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const id = focarDepois.current;
    if (!id) return;
    focarDepois.current = null;
    if (document.activeElement !== document.body) return;
    (document.querySelector<HTMLElement>(`[id="pessoa-${id}"] [data-palco]`) ?? refDoTitulo.current)?.focus();
  }, [chave]);
  const aoAlternar = (id: string, entra: boolean) => {
    if (Date.now() - mudouEm.current < TRAVA_MS) return;
    focarDepois.current = id;
    onPalco(id, entra);
  };
  const aoTirar = (id: string) => {
    focarDepois.current = id;
    p.onTirar(id);
  };

  const convidado = (pessoa: PessoaDaSala) => (
    <Convidado
      key={pessoa.id}
      pessoa={pessoa}
      palco={palco}
      forma={forma}
      chegou={chegadas.includes(pessoa.id)}
      cheio={cheio}
      limiteDePessoas={limiteDePessoas}
      aoAlternar={aoAlternar}
      onSilenciar={p.onSilenciar}
      onTirar={aoTirar}
      onTentarDeNovo={p.onTentarDeNovo}
    />
  );
  const titulo = fechada ? 'text-xs text-[var(--ink-lo)]' : 'text-sm font-semibold text-[var(--ink-hi)]';
  const lista = fechada ? 'flex flex-col gap-3' : forma === 'coluna' ? 'flex flex-col gap-2' : 'flex flex-col gap-3';

  return (
    <>
      <section aria-labelledby={`pessoas-palco-${forma === 'celular' ? 'cel' : 'col'}`} className={`flex flex-col ${fechada ? 'items-center gap-2' : 'gap-2'}`}>
        <div className={fechada ? '' : 'flex items-baseline justify-between gap-2 px-1.5'}>
          <h3 ref={refDoTitulo} tabIndex={-1} id={`pessoas-palco-${forma === 'celular' ? 'cel' : 'col'}`} className={titulo}>
            Palco{!fechada && aoVivo && direto && ' · no ar'}
          </h3>
          {!fechada && (
            <span className="text-xs text-[var(--ink-lo)]" title={`O plano põe até ${limiteDePessoas} pessoas na tela, contando você.`}>
              {palco.noPalco.length + 1} de {limiteDePessoas}
            </span>
          )}
        </div>
        <ul className={lista}>
          <Voce localStream={p.localStream} nome={p.nome} cameraDesligada={p.cameraDesligada} mudo={p.mudo} forma={forma} />
          {noPalco.map(convidado)}
        </ul>
      </section>

      {(!fechada || noBastidor.length > 0) && (
        <section
          aria-labelledby={`pessoas-bastidor-${forma === 'celular' ? 'cel' : 'col'}`}
          className={`flex flex-col ${fechada ? 'w-14 items-center gap-2 self-center border-t border-[var(--tecla)] pt-3' : 'gap-2 pt-1'}`}
        >
          <h3 id={`pessoas-bastidor-${forma === 'celular' ? 'cel' : 'col'}`} className={`${titulo} ${fechada ? '' : 'px-1.5'}`}>
            Bastidor{!fechada && ' · fora do ar'}
          </h3>
          {noBastidor.length > 0 ? (
            <>
              <ul className={lista}>{noBastidor.map(convidado)}</ul>
              {!fechada && cheio && (
                <p className="px-1.5 text-pretty text-xs text-[var(--ink-lo)]">O palco está cheio: o plano põe até {limiteDePessoas} pessoas na tela, contando você.</p>
              )}
            </>
          ) : (
            <p className="px-1.5 text-pretty text-xs text-[var(--ink-lo)]">
              {conectada ? 'Quem abrir o link do convite aparece aqui, fora do ar.' : 'Conectando à sala…'}
            </p>
          )}
          {!fechada && saidas.length > 0 && (
            <ul aria-label="Quem saiu da sala" className="space-y-1 px-1.5">
              {saidas.map((s) => (
                <li key={s.id} className="text-pretty text-xs text-[var(--ink-lo)]">
                  {s.nome} saiu às {new Date(s.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}

/**
 * A coluna da esquerda (só em telas largas). Fechada, é um trilho com os
 * rostos: um clique em qualquer lugar dele a abre, e nenhum põe alguém no ar.
 * Aberta, cada pessoa tem o próprio botão, com a ação escrita. Os `<li>` e os
 * `<video>` são os mesmos nos dois estados: abrir não apaga a imagem de ninguém.
 */
export function ColunaDePessoas({
  aberta,
  onAlternar,
  focarEm,
  onFocou,
  ...p
}: PessoasProps & {
  aberta: boolean;
  onAlternar: () => void;
  /** A pessoa que recebe o foco quando a coluna abre por um aviso ("Ver"). */
  focarEm: string | null;
  onFocou: () => void;
}) {
  const convite = useConvite(p.link, () => !aberta && onAlternar());
  const { pessoas, palco, chegadas, onVistas } = p;
  const esperam = pessoas.filter((x) => !palco.noPalco.includes(x.id)).length;

  useEffect(() => {
    if (!aberta || !focarEm) return;
    // O cartão, e não o botão dele: um Enter logo depois poria a pessoa no ar
    document.getElementById(`pessoa-${focarEm}`)?.focus();
    onFocou();
  }, [aberta, focarEm, onFocou]);

  const vistas = () => aberta && chegadas.length > 0 && onVistas();

  return (
    <aside
      aria-label="Pessoas na chamada"
      onPointerMove={vistas}
      onFocus={vistas}
      className="hidden min-h-0 min-w-0 flex-col overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--surface)] lg:flex"
    >
      <h2 className="shrink-0">
        <Button
          variant="quiet"
          aria-expanded={aberta}
          aria-label={aberta ? undefined : `Pessoas: ${palco.noPalco.length + 1} no palco, ${esperam} no bastidor`}
          title={aberta ? 'Recolher as pessoas' : 'Abrir as pessoas: convidar, pôr e tirar do palco'}
          onClick={onAlternar}
          className={`w-full rounded-none text-[var(--ink-hi)] ${
            aberta ? 'h-13 justify-start gap-2.5 pl-4 pr-3 text-base font-semibold' : 'h-15 flex-col gap-1 border-b-[var(--line)] px-0 text-xs font-medium'
          }`}
        >
          <span className="flex items-center gap-0.5">
            <Users size={20} aria-hidden="true" className={aberta ? '' : 'ml-3.5'} />
            {!aberta && <ChevronRight size={14} aria-hidden="true" />}
          </span>
          Pessoas
          {aberta && <ChevronsLeft size={18} aria-hidden="true" className="ml-auto text-[var(--ink-lo)]" />}
        </Button>
      </h2>
      <div
        onClick={aberta ? undefined : onAlternar}
        className={`flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden ${aberta ? 'gap-3 px-2.5 pb-3' : 'cursor-pointer gap-3 py-3 [scrollbar-width:none]'}`}
      >
        <Listas {...p} forma={aberta ? 'coluna' : 'trilho'} />
      </div>
      {aberta ? (
        <PeDoConvite {...p} convite={convite} temGente={pessoas.length > 0} />
      ) : (
        <div className="shrink-0 border-t border-[var(--line)] p-1">
          <ControleDoDock
            rotulo={convite.copiado ? 'Copiado' : 'Convidar'}
            detalhe={convite.copiado ? 'o link da sala' : 'copia o link da sala'}
            title="Convidar para a sala (copia o link)"
            onClick={() => void convite.copiar()}
            icone={<UserPlus size={20} aria-hidden="true" />}
            className="h-15 w-full bg-transparent"
          />
        </div>
      )}
      <p role="status" className="sr-only">
        {convite.copiado && 'Link da sala copiado.'}
      </p>
    </aside>
  );
}

/** A ferramenta Pessoas do celular: as mesmas listas, na largura da tela, com o convite no fim. */
export function PainelDePessoas(p: PessoasProps) {
  const convite = useConvite(p.link);
  // Vistas só quando se mexe na lista: ela segue montada com a tela rolada até a
  // imagem, e o recado de quem chegou sumia antes de alguém ler
  const vistas = () => {
    if (p.chegadas.length > 0) p.onVistas();
  };
  return (
    <div onPointerDown={vistas} onFocus={vistas} className="flex flex-col gap-4 px-3 pb-3">
      <Listas {...p} forma="celular" />
      <PeDoConvite {...p} convite={convite} temGente={p.pessoas.length > 0} className="-mx-3 mt-1 px-3" />
      <p role="status" className="sr-only">
        {convite.copiado && 'Link da sala copiado.'}
      </p>
    </div>
  );
}
