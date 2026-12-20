import { useTheme } from '../context/ThemeContext';
import { LinhaDeAcao } from './ui/LinhaDeAcao';
import { CabecalhoDePagina, Pagina, SecaoDePagina } from './ui/Pagina';
import { Pilula, type TomDaPilula } from './ui/Pilula';
import { Segmentado } from './ui/Segmentado';

interface ConfiguracoesPaginaProps {
  ehSuperAdmin: boolean;
  onIrPara: (visao: 'billing' | 'profile' | 'super-admin') => void;
  /** A situação do plano, a mesma da pílula da casca, ao lado de "Plano e cobrança". */
  plano?: { tom: TomDaPilula; sinal: string; texto: string };
}

const TEMAS = [
  { valor: 'dark', rotulo: 'Escuro' },
  { valor: 'light', rotulo: 'Claro' },
] as const satisfies readonly { valor: 'dark' | 'light'; rotulo: string }[];

/**
 * Tudo o que não é tarefa de todo dia. Saiu do painel ("Configurações &
 * Chaves") e do cabeçalho (tema, painel técnico).
 *
 * A seção "Transmissão" saiu com o painel de qualidade de vídeo: resolução,
 * bitrate, encoder, áudio e keyframe não chegavam a lugar nenhum (o navegador
 * ainda não codifica vídeo), e "Salvar e Aplicar no Estúdio" dizia
 * "Configurações Aplicadas!" sem aplicar nada. Os limites por plano dele
 * também contradiziam plans.ts. Volta quando a live existir, com os limites de
 * plans.ts.
 *
 * O "Painel técnico" também saiu. A chave de ingestão apontava para um
 * servidor que não existe (stream.pwstreamer.com não resolve), os destinos
 * repetiam a página Canais sem salvar nada, as estatísticas eram vazias ou
 * inventadas, e os webhooks estavam também no modal de Integrações.
 *
 * E o modal de Integrações, que as três linhas daqui abriam, saiu também:
 * "Redes sociais" prometia conectar contas pelo login e mostrava documentação
 * de API para desenvolvedor; "Webhooks" era um testador manual com histórico
 * inventado, selo "Dispatcher v2.0 Ativo" e um receptor que simulava sucesso
 * — nenhum aviso sai de fato quando a live começa ou termina. Fica só a linha
 * do OBS, dizendo que ainda não está no ar.
 */
export function ConfiguracoesPagina({ ehSuperAdmin, onIrPara, plano }: ConfiguracoesPaginaProps) {
  const { theme, setTheme } = useTheme();

  // Sistema v4: cada seção é um cartão com o título dentro; a aparência vem
  // primeiro, porque é o ajuste que se muda daqui
  return (
    <Pagina>
      <CabecalhoDePagina titulo="Ajustes" />

      <SecaoDePagina id="config-aparencia" titulo="Aparência" cartao>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 py-4">
          <span className="min-w-0 flex-1 basis-56">
            <span className="block text-sm font-medium text-[var(--ink-hi)]">Tema</span>
            <span className="mt-1 block text-xs text-[var(--ink-lo)]">
              Painel, webinars e ajustes. O estúdio fica sempre escuro: é o console, e a imagem precisa do entorno sem cor.
            </span>
          </span>
          <Segmentado rotulo="Tema" opcoes={[...TEMAS]} valor={theme} onChange={setTheme} />
        </div>
      </SecaoDePagina>

      <SecaoDePagina id="config-conta" titulo="Conta" cartao>
        <ul className="divide-y divide-[var(--line)]">
          <li>
            <LinhaDeAcao
              titulo="Plano e cobrança"
              descricao="Seu plano e o que cada plano inclui."
              lateral={
                plano && (
                  <Pilula tom={plano.tom} sinal={plano.sinal}>
                    {plano.texto}
                  </Pilula>
                )
              }
              onClick={() => onIrPara('billing')}
            />
          </li>
          <li>
            <LinhaDeAcao titulo="Dados de cadastro" descricao="Seu nome e o e-mail da conta." onClick={() => onIrPara('profile')} />
          </li>
        </ul>
      </SecaoDePagina>

      <SecaoDePagina id="config-integracoes" titulo="Integrações" cartao>
        {/* Sem ação: não há o que abrir enquanto o servidor de ingestão não existe */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
          <span className="min-w-0 flex-1 basis-56">
            <span className="block text-sm font-medium text-[var(--ink-hi)]">OBS, vMix e RTMP externo</span>
            <span className="mt-1 block text-xs text-[var(--ink-lo)]">Transmitir de um programa no seu computador ainda não está disponível.</span>
          </span>
          <Pilula sinal="○">Indisponível</Pilula>
        </div>
      </SecaoDePagina>

      {/* Sem o painel técnico, Avançado só tem a administração: só aparece para quem é admin */}
      {ehSuperAdmin && (
        <SecaoDePagina id="config-avancado" titulo="Avançado" cartao>
          <ul className="divide-y divide-[var(--line)]">
            <li>
              <LinhaDeAcao
                titulo="Administração da plataforma"
                descricao="Os clientes cadastrados, só para leitura."
                onClick={() => onIrPara('super-admin')}
              />
            </li>
          </ul>
        </SecaoDePagina>
      )}
    </Pagina>
  );
}
