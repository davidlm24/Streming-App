import type { Dispatch, SetStateAction } from 'react';
import type { CantoDoPalco } from '../types';
import { normalizarLink } from '../lib/graficos';
import { useDestinoDoPalco, useModoDireto } from '../context/ModoDaMesa';
import { CampoDoPainel, CartaoDoPalco, DICA_DO_RASCUNHO, Deslizante, EstadoNoPalco, SecaoDoPainel, SeletorDeCanto, useCampoNoAr } from './PecasDoPainel';
import { Switch } from './ui/Switch';

/** O QR code que o estúdio está montando. Vai ao preview quando ligado e com um link válido. */
export interface QrDoEstudio {
  link: string;
  titulo: string;
  preco: string;
  canto: CantoDoPalco;
  tamanho: number;
  noPreview: boolean;
}

/**
 * O QR code: o link, um título e um preço opcionais, o canto e o tamanho. O
 * painel é o único editor, e o palco é o único desenho.
 *
 * Havia aqui um modal de 924 linhas com lojas que preenchiam endereços que
 * não existem, produtos de exemplo com foto do Unsplash, temas neon e
 * dourado, "QR Codes dinâmicos" (o QR é estático) e um "Salvo com Sucesso!"
 * que só guardava no navegador. O QR era pedido ao api.qrserver.com a cada
 * tecla, e o mesmo card era desenhado de quatro jeitos diferentes.
 */
export function PainelQrCode({
  qr,
  onQr,
  noPrograma,
}: {
  qr: QrDoEstudio;
  onQr: Dispatch<SetStateAction<QrDoEstudio>>;
  /** Há um QR code no programa. */
  noPrograma: boolean;
}) {
  const destino = useDestinoDoPalco();
  const direto = useModoDireto();
  const mudar = (parcial: Partial<QrDoEstudio>) => onQr((atual) => ({ ...atual, ...parcial }));
  const link = normalizarLink(qr.link);
  // Os três textos vão ao ar com o QR: no modo direto, só no Enter ou ao sair do campo
  const campoLink = useCampoNoAr(qr.link, (texto) => mudar({ link: texto }));
  const campoTitulo = useCampoNoAr(qr.titulo, (texto) => mudar({ titulo: texto }));
  const campoPreco = useCampoNoAr(qr.preco, (texto) => mudar({ preco: texto }));
  // A validação olha o que está sendo digitado, não só o que já foi
  const linkInvalido = campoLink.texto.trim() !== '' && !normalizarLink(campoLink.texto);
  const { texto: _l, pendente: linkPendente, ...propsDoLink } = campoLink;
  const { texto: _t, pendente: tituloPendente, ...propsDoTitulo } = campoTitulo;
  const { texto: _p, pendente: precoPendente, ...propsDoPreco } = campoPreco;

  return (
    <div className="pb-6">
      <div className="flex flex-col gap-3 px-3">
        <CartaoDoPalco
          titulo={qr.titulo.trim() || 'Oferta'}
          detalhe={link ? `QR code${qr.preco.trim() ? ` · ${qr.preco.trim()}` : ''}` : 'Escreva o link para mostrar o QR code'}
          estado={direto ? undefined : <EstadoNoPalco noPrograma={noPrograma} noPreview={qr.noPreview && !!link} />}
          interruptor={
            <Switch
              rotulo={`Mostrar a oferta no ${destino}`}
              checked={qr.noPreview && !!link}
              disabled={!link}
              onChange={(noPreview) => mudar({ noPreview })}
            />
          }
        />
        <CampoDoPainel
          rotulo="Link"
          type="url"
          inputMode="url"
          autoComplete="off"
          placeholder="loja.com.br/produto"
          {...propsDoLink}
          dica={linkPendente ? DICA_DO_RASCUNHO : 'Sem "https://" também vale.'}
          erro={linkInvalido ? 'Isso não parece um endereço da web. Confira o link.' : undefined}
        />
        <CampoDoPainel
          rotulo="Título (opcional)"
          placeholder="Curso de fotografia"
          maxLength={60}
          {...propsDoTitulo}
          dica={tituloPendente ? DICA_DO_RASCUNHO : undefined}
        />
        <CampoDoPainel
          rotulo="Preço (opcional)"
          placeholder="R$ 97,00"
          maxLength={24}
          {...propsDoPreco}
          dica={precoPendente ? DICA_DO_RASCUNHO : undefined}
        />
        <p className="px-1 pb-4 text-pretty text-xs text-[var(--ink-lo)]">O QR code é gerado neste navegador: o link não passa por nenhum serviço.</p>
      </div>
      {/* A linha de cima é do par oferta e posição, e não da primeira seção */}
      <div className="border-t border-[var(--line)]" />

      <SecaoDoPainel titulo="Posição" dica="O QR code fica dentro da área segura, acima do letreiro quando há um.">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-[var(--ink)]">Canto</span>
          <SeletorDeCanto rotulo="Canto do QR code" valor={qr.canto} onChange={(canto) => mudar({ canto })} />
        </div>
        <Deslizante
          rotulo="Tamanho"
          valor={qr.tamanho}
          min={8}
          max={24}
          medida={`${qr.tamanho}% da largura`}
          onChange={(tamanho) => mudar({ tamanho })}
        />
      </SecaoDoPainel>
    </div>
  );
}
