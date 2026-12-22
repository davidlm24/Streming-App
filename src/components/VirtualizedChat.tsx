import React, { useState, useRef, useEffect, useLayoutEffect, useMemo, useCallback } from 'react';
import { ArrowDown, Pin, PinOff, Search, Send, X } from 'lucide-react';
import { Comment } from '../types';
import { BotaoDeIcone } from './ui/BotaoDeIcone';
import { Button } from './ui/Button';
import { useConfirm } from './ui/ConfirmDialog';
import { Menu, type ItemDeMenu } from './ui/Menu';

interface VirtualizedChatProps {
  comments: Comment[];
  pinnedComment: Comment | null;
  onPinComment: (id: string | null) => void;
  onPostComment: (text: string) => void;
  onClearComments?: () => void;
}

const ESTIMATED_ITEM_HEIGHT = 64; // altura média de uma linha, em px
const OVERSCAN_COUNT = 5; // linhas desenhadas acima e abaixo da área visível

/**
 * A Conversa: hoje, as anotações de quem opera, numa lista virtualizada. Os
 * comentários das plataformas ainda não chegam ao estúdio, e a tela diz para
 * quem é o que se escreve aqui: só para você, fora o que for fixado no palco.
 *
 * Chamava-se "Chat", com nome e contador de mensagens, e parecia uma conversa
 * com o público que nunca respondia.
 */
export function VirtualizedChat({
  comments,
  pinnedComment,
  onPinComment,
  onPostComment,
  onClearComments,
}: VirtualizedChatProps) {
  const confirmar = useConfirm();
  // O menu some quando "Apagar as anotações" esvazia a lista: a confirmação
  // tira a própria ação de onde está o foco, que cairia no <body>. A busca é o
  // botão estável do cabeçalho, que não some com as ações.
  const refBuscar = useRef<HTMLButtonElement>(null);
  const [typedComment, setTypedComment] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNearBottom, setIsNearBottom] = useState(true);

  // Virtualização
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(400);
  const measuredHeightsRef = useRef<Map<string, number>>(new Map());
  const [alturasMedidas, setHeightUpdateTick] = useState(0);
  const prevCommentsLengthRef = useRef(comments.length);

  const filteredComments = useMemo(() => {
    if (!searchQuery.trim()) return comments;
    const q = searchQuery.toLowerCase();
    return comments.filter((c) => c.text.toLowerCase().includes(q));
  }, [comments, searchQuery]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.height > 0) setContainerHeight(entry.contentRect.height);
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [filteredComments.length === 0]);

  const { totalHeight, virtualItems, topOffset } = useMemo(() => {
    const count = filteredComments.length;
    if (count === 0) return { totalHeight: 0, virtualItems: [], topOffset: 0 };

    const positions: { top: number; bottom: number }[] = [];
    let currentTop = 0;
    for (let i = 0; i < count; i++) {
      const h = measuredHeightsRef.current.get(filteredComments[i].id) || ESTIMATED_ITEM_HEIGHT;
      positions.push({ top: currentTop, bottom: currentTop + h });
      currentTop += h;
    }

    // Busca binária da primeira linha visível
    let start = 0;
    let low = 0;
    let high = count - 1;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      if (positions[mid].bottom < scrollTop) low = mid + 1;
      else {
        start = mid;
        high = mid - 1;
      }
    }
    start = Math.max(0, start - OVERSCAN_COUNT);

    const viewportBottom = scrollTop + containerHeight;
    let foundEnd = start;
    for (let i = start; i < count; i++) {
      foundEnd = i;
      if (positions[i].top > viewportBottom) break;
    }
    const end = Math.min(count - 1, foundEnd + OVERSCAN_COUNT);

    const items = [];
    for (let i = start; i <= end; i++) items.push({ comment: filteredComments[i] });
    return { totalHeight: currentTop, virtualItems: items, topOffset: positions[start]?.top || 0 };
  }, [filteredComments, scrollTop, containerHeight, alturasMedidas]);

  // As anotações crescem de baixo: ao abrir, ao voltar de outra ferramenta ou
  // de uma busca, e quando as alturas de verdade chegam, a lista fica na última.
  // Chegar perto do fim rolando não puxa a lista: `isNearBottom` fica fora das dependências
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el || !isNearBottom) return;
    el.scrollTop = el.scrollHeight;
    setScrollTop(el.scrollTop);
  }, [totalHeight, containerHeight]);

  const onScrollHandler = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const isAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= 45;
    setScrollTop(el.scrollTop);
    setIsNearBottom(isAtBottom);
    if (isAtBottom) setUnreadCount(0);
  }, []);

  // Mensagem nova: desce junto se já estava no fim; senão, conta como nova
  useEffect(() => {
    const currentLength = comments.length;
    const prevLength = prevCommentsLengthRef.current;
    prevCommentsLengthRef.current = currentLength;
    if (currentLength > prevLength) {
      if (isNearBottom) {
        requestAnimationFrame(() => {
          if (containerRef.current) containerRef.current.scrollTop = containerRef.current.scrollHeight;
        });
      } else {
        setUnreadCount((prev) => prev + (currentLength - prevLength));
      }
    }
  }, [comments.length, isNearBottom]);

  const scrollToBottom = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ top: el.scrollHeight, behavior: reduzir ? 'auto' : 'smooth' });
    setIsNearBottom(true);
    setUnreadCount(0);
  }, []);

  const setItemRef = useCallback((id: string, el: HTMLDivElement | null) => {
    if (!el) return;
    const measuredHeight = el.getBoundingClientRect().height;
    const oldHeight = measuredHeightsRef.current.get(id);
    if (measuredHeight && Math.abs(measuredHeight - (oldHeight || 0)) > 2) {
      measuredHeightsRef.current.set(id, measuredHeight);
      setHeightUpdateTick((t) => t + 1);
    }
  }, []);

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedComment.trim()) return;
    onPostComment(typedComment);
    setTypedComment('');
    setTimeout(scrollToBottom, 50);
  };

  const handleExportChat = () => {
    if (comments.length === 0) return;
    const blob = new Blob([JSON.stringify(comments, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pwstreamer-anotacoes-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const acoes: ItemDeMenu[] = [];
  if (comments.length > 0) {
    acoes.push({ rotulo: 'Exportar as anotações (.json)', onSelect: handleExportChat });
    if (onClearComments) {
      acoes.push({
        rotulo: 'Apagar as anotações…',
        perigo: true,
        onSelect: async () => {
          const ok = await confirmar({
            title: 'Apagar as anotações?',
            description: 'Elas somem desta tela. O que estiver fixado no palco sai dele.',
            confirmLabel: 'Apagar as anotações',
            destructive: true,
          });
          if (ok) onClearComments();
        },
      });
    }
  }

  const fecharBusca = () => {
    setSearchQuery('');
    setIsSearchOpen(false);
  };

  // O valor anterior de verdade, não uma flag de "já montou": o StrictMode
  // roda este efeito duas vezes ao montar, e uma flag não sobrevive a isso
  // (a segunda chamada já a vê marcada, com a lista ainda vazia, e rouba o
  // foco de um chat que nunca teve mensagem nenhuma).
  const acoesAntes = useRef(acoes.length);
  useEffect(() => {
    if (acoesAntes.current > 0 && acoes.length === 0 && document.activeElement === document.body) {
      refBuscar.current?.focus();
    }
    acoesAntes.current = acoes.length;
  }, [acoes.length]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-10 shrink-0 items-center gap-1 pl-4 pr-3">
        <p className="min-w-0 flex-1 text-pretty text-xs text-[var(--ink-lo)]">Só você vê estas anotações.</p>
        <BotaoDeIcone
          ref={refBuscar}
          rotulo={isSearchOpen ? 'Fechar a busca' : 'Buscar nas anotações'}
          aria-expanded={isSearchOpen}
          onClick={() => (isSearchOpen ? fecharBusca() : setIsSearchOpen(true))}
          tamanho="menor"
          className="text-[var(--ink-lo)]"
        >
          {isSearchOpen ? <X size={16} aria-hidden="true" /> : <Search size={16} aria-hidden="true" />}
        </BotaoDeIcone>
        {acoes.length > 0 && (
          <Menu
            rotulo="Ações das anotações"
            itens={acoes}
            classeDoGatilho="inline-flex size-8 items-center justify-center rounded-xl text-[var(--ink-lo)] transition-colors duration-150 hover:bg-[var(--fill-2)] hover:text-[var(--ink-hi)] cursor-pointer max-lg:size-11"
          />
        )}
      </div>

      {isSearchOpen && (
        <div className="shrink-0 px-3 pb-3">
          <input
            aria-label="Buscar nas anotações"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && fecharBusca()}
            placeholder="Buscar"
            className="h-11 w-full rounded-xl border px-3 text-sm"
            autoFocus
          />
        </div>
      )}

      <div className="relative flex min-h-0 flex-1 flex-col">
        {filteredComments.length === 0 ? (
          <div className="mt-auto px-4 pb-3">
            <p className="text-pretty text-xs text-[var(--ink-lo)]">
              {searchQuery
                ? 'Nenhuma anotação com esse termo.'
                : 'Escreva lembretes para a live. Para mostrar um ao público, fixe-o no palco. Os comentários do YouTube e dos outros canais ainda não chegam ao estúdio.'}
            </p>
          </div>
        ) : (
          <div
            ref={containerRef}
            onScroll={onScrollHandler}
            className="relative flex-1 overflow-y-auto"
            style={{ contain: 'strict' }}
          >
            {/* As anotações crescem de baixo, junto do campo onde são escritas */}
            <div style={{ height: `${totalHeight}px`, width: '100%', position: 'relative', marginTop: Math.max(0, containerHeight - totalHeight) }}>
              <div style={{ transform: `translateY(${topOffset}px)`, position: 'absolute', top: 0, left: 0, right: 0 }}>
                {virtualItems.map(({ comment }) => {
                  const isPinned = pinnedComment?.id === comment.id;
                  return (
                    <div key={comment.id} ref={(el) => setItemRef(comment.id, el)} className="px-3 pb-2">
                      <div className={`flex items-start gap-1 rounded-2xl border py-2 pl-3 pr-1 ${isPinned ? 'border-[var(--sel-line)] bg-[var(--sel)]' : 'border-[var(--tecla)] bg-[var(--panel)]'}`}>
                        <div className="min-w-0 flex-1">
                          <p className="select-text break-words text-sm text-[var(--ink-hi)]">{comment.text}</p>
                          <p className={`mt-0.5 text-xs ${isPinned ? 'text-[var(--ink)]' : 'text-[var(--ink-lo)]'}`}>
                            {comment.timestamp && <span className="font-mono tabular-nums">{comment.timestamp}</span>}
                            {isPinned && ' · fixada no palco'}
                          </p>
                        </div>
                        <BotaoDeIcone
                          rotulo={isPinned ? 'Tirar do palco' : 'Fixar no palco'}
                          title={isPinned ? 'Tirar do palco' : 'Fixar no palco: o público vê'}
                          aria-pressed={isPinned}
                          onClick={() => onPinComment(isPinned ? null : comment.id)}
                          tamanho="menor"
                          className={isPinned ? '' : 'text-[var(--ink-lo)]'}
                        >
                          {isPinned ? <PinOff size={16} aria-hidden="true" /> : <Pin size={16} aria-hidden="true" />}
                        </BotaoDeIcone>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {(!isNearBottom || unreadCount > 0) && filteredComments.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={scrollToBottom}
            icon={<ArrowDown size={14} aria-hidden="true" />}
            className="absolute bottom-3 right-4 bg-[var(--raise)]"
          >
            {unreadCount > 0 ? `${unreadCount} ${unreadCount === 1 ? 'nova' : 'novas'}` : 'Ir para o fim'}
          </Button>
        )}
      </div>

      <form onSubmit={handleCommentSubmit} className="flex shrink-0 gap-1.5 px-3 pb-3 pt-1">
        <input
          aria-label="Escreva uma anotação"
          type="text"
          value={typedComment}
          onChange={(e) => setTypedComment(e.target.value)}
          placeholder="Escreva para você"
          className="h-11 min-w-0 flex-1 rounded-xl border px-3 text-sm"
        />
        <BotaoDeIcone
          type="submit"
          rotulo="Guardar a anotação"
          disabled={!typedComment.trim()}
          className="bg-[var(--tecla)] hover:bg-[var(--tecla-2)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send size={16} aria-hidden="true" />
        </BotaoDeIcone>
      </form>
    </div>
  );
}
