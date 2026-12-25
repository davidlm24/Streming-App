/**
 * O espécime do sistema v6 (Luz de palco): os materiais, as teclas, as placas e
 * as lâmpadas, em todos os tons e estados, antes de qualquer tela usá-los.
 *
 * Só no servidor de desenvolvimento, em /especime.html. Fora do build: nada
 * daqui é importado pelo app, e o index.css tira esta pasta e a página da
 * varredura do Tailwind. Por isso o arranjo é por `style`: um utilitário que só
 * existisse aqui não teria CSS.
 */
import { StrictMode, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { ChevronLeft, ChevronRight, Plus, Radio, Settings, Square, TriangleAlert, X } from 'lucide-react';
import '../index.css';
import { Ilha } from '../components/ui/Ilha';
import { Lampada } from '../components/ui/Lampada';
import { Placa } from '../components/ui/Placa';
import { Tecla, TeclaDeIcone, type TomDaTecla } from '../components/ui/Tecla';

const LINHA: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 };
const COLUNA: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 12 };
const COM_LAMPADA: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 8 };

/* Um pedaço de "imagem" com o que é difícil para o vidro: branco cheio, preto,
   cor viva e linhas finas. Se o texto por cima se lê aqui, lê-se em qualquer live. */
const IMAGEM: CSSProperties = {
  position: 'absolute',
  inset: 0,
  background: [
    'repeating-linear-gradient(90deg, rgb(0 0 0 / 0.55) 0 2px, transparent 2px 14px) 0 100% / 100% 34% no-repeat',
    'radial-gradient(circle at 18% 24%, rgb(255 196 61) 0 12%, transparent 13%)',
    'linear-gradient(100deg, rgb(255 255 255) 0 34%, rgb(0 0 0) 34% 46%, rgb(20 150 140) 46% 68%, rgb(214 60 120) 68% 84%, rgb(46 107 230) 84%)',
  ].join(', '),
};

/* A sala com uma luz fraca, para a ilha de vidro ter o que deixar passar. É uma
   mancha de amostra, no teto da sala; a luz de verdade vem noutro passo. */
const LUZ_DE_AMOSTRA: CSSProperties = {
  position: 'absolute',
  inset: 0,
  background:
    'radial-gradient(60% 90% at 50% 50%, rgb(43 32 58), transparent), radial-gradient(40% 80% at 78% 40%, rgb(14 41 48), transparent)',
};

const TONS: { tom: TomDaTecla; nome: string; palavra: string }[] = [
  { tom: 'normal', nome: 'Normal', palavra: 'Trocar' },
  { tom: 'discreta', nome: 'Discreta', palavra: 'Sair' },
  { tom: 'acao', nome: 'Ação', palavra: 'Ligar um canal' },
  { tom: 'perigo', nome: 'Perigo', palavra: 'Encerrar transmissão' },
  { tom: 'lancar', nome: 'Lançar', palavra: 'Entrar ao vivo' },
  { tom: 'armada', nome: 'Armada', palavra: 'Corte' },
];

const LAMPADAS = [
  { estado: 'ok', palavra: 'Pronto' },
  { estado: 'aviso', palavra: 'Mudo' },
  { estado: 'desligada', palavra: 'Desligada' },
  { estado: 'andamento', palavra: 'Conectando…' },
] as const;

function Secao({ titulo, nota, children }: { titulo: string; nota: string; children: ReactNode }) {
  return (
    <section style={{ ...COLUNA, gap: 16 }}>
      <div style={COLUNA}>
        <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--ink-hi)' }}>{titulo}</h2>
        <p style={{ marginTop: -8, maxWidth: '68ch', color: 'var(--ink-lo)' }}>{nota}</p>
      </div>
      {children}
    </section>
  );
}

const Legenda = ({ children }: { children: ReactNode }) => (
  <span style={{ width: 88, flex: 'none', fontSize: 12, color: 'var(--ink-lo)' }}>{children}</span>
);

function Materiais() {
  const ilhas = [
    { luz: 'direita', texto: 'O palco fica à direita' },
    { luz: 'cima', texto: 'O palco fica acima' },
    { luz: 'esquerda', texto: 'O palco fica à esquerda' },
  ] as const;
  return (
    <>
      <Secao titulo="Ilha" nota="O painel fixo. Mais fina e com o filete mais claro do lado do palco. A luz atrás é só uma amostra.">
        <div style={{ position: 'relative', padding: 24, background: 'var(--poco)' }}>
          <div style={LUZ_DE_AMOSTRA} />
          <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
            {ilhas.map(({ luz, texto }) => (
              <Ilha key={luz} luz={luz} style={{ ...COLUNA, padding: 16, minHeight: 190 }}>
                <strong style={{ fontWeight: 600, color: 'var(--ink-hi)' }}>{texto}</strong>
                <span>Texto do corpo</span>
                <span style={{ fontSize: 12, color: 'var(--ink-lo)' }}>Texto de apoio</span>
                <div style={{ ...LINHA, marginTop: 'auto' }}>
                  <Tecla tamanho="p">Trocar</Tecla>
                  <span style={COM_LAMPADA}>
                    <Lampada estado="ok" /> Pronto
                  </span>
                </div>
              </Ilha>
            ))}
          </div>
        </div>
      </Secao>

      <Secao titulo="Vidro" nota="O que flutua sobre a imagem ou sobre o que se move: menus e avisos. O branco atrás dele tem um teto.">
        <div style={{ position: 'relative', height: 300, overflow: 'hidden', borderRadius: 'var(--raio-foto)' }}>
          <div style={IMAGEM} />
          {[{ left: '6%' }, { left: '52%' }].map((lugar) => (
            <div key={lugar.left} className="vidro" style={{ ...COLUNA, position: 'absolute', top: 50, width: '40%', padding: 16, ...lugar }}>
              <strong style={{ fontWeight: 600, color: 'var(--ink-hi)' }}>Microfone</strong>
              <span>Yeti Nano</span>
              <span style={{ fontSize: 12, color: 'var(--ink-lo)' }}>Fone Bluetooth, desligado</span>
              <div style={LINHA}>
                <Tecla tamanho="p">Trocar</Tecla>
                <span style={COM_LAMPADA}>
                  <Lampada estado="aviso" /> Mudo
                </span>
              </div>
            </div>
          ))}
        </div>
      </Secao>

      <Secao titulo="Fumaça e diálogo" nota="A fumaça escurece sem desfocar. O diálogo é sólido nos dois materiais, porque segura uma decisão.">
        <div style={{ position: 'relative', height: 300, overflow: 'hidden', borderRadius: 'var(--raio-foto)' }}>
          <div style={IMAGEM} />
          <div className="fumaca" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
            <div className="dialogo-solido" style={{ ...COLUNA, width: 'min(420px, 90%)' }}>
              <strong style={{ fontSize: 16, fontWeight: 600, color: 'var(--ink-hi)' }}>Encerrar a transmissão?</strong>
              <p>Os canais param de receber a live agora. O estúdio continua aberto.</p>
              <div style={{ ...LINHA, justifyContent: 'flex-end' }}>
                <Tecla>Cancelar</Tecla>
                <Tecla tom="perigo">Encerrar transmissão</Tecla>
              </div>
            </div>
          </div>
        </div>
      </Secao>
    </>
  );
}

function Teclas() {
  return (
    <Secao
      titulo="Teclas"
      nota="Passe o ponteiro, aperte e ande com o Tab. A tecla desce e perde o lado; a escura clareia e a colorida escurece; o anel de foco é branco e o canto não muda."
    >
      {TONS.map(({ tom, nome, palavra }) => (
        <div key={tom} style={LINHA}>
          <Legenda>{nome}</Legenda>
          {tom !== 'lancar' && <Tecla tom={tom} tamanho="p">{palavra}</Tecla>}
          <Tecla tom={tom} icone={tom === 'lancar' ? <Radio aria-hidden="true" /> : undefined}>{palavra}</Tecla>
          {tom !== 'lancar' && <Tecla tom={tom} tamanho="g">{palavra}</Tecla>}
          <Tecla tom={tom} disabled icone={tom === 'lancar' ? <Radio aria-hidden="true" /> : undefined}>{palavra}</Tecla>
          <Tecla tom={tom} aria-disabled="true" icone={tom === 'lancar' ? <Radio aria-hidden="true" /> : undefined}>
            {palavra} (recebe foco)
          </Tecla>
        </div>
      ))}
      <div style={LINHA}>
        <Legenda>Com glifo</Legenda>
        <Tecla tamanho="p" icone={<Plus aria-hidden="true" />}>Novo gráfico</Tecla>
        <Tecla tom="acao" icone={<Plus aria-hidden="true" />}>Ligar um canal</Tecla>
        <Tecla tom="discreta" icone={<ChevronLeft aria-hidden="true" />}>Sair</Tecla>
        <Tecla tom="perigo" icone={<Square aria-hidden="true" />}>Encerrar</Tecla>
      </div>
      <div style={LINHA}>
        <Legenda>Quadrada</Legenda>
        <TeclaDeIcone rotulo="Slide anterior" tamanho="p"><ChevronLeft aria-hidden="true" /></TeclaDeIcone>
        <TeclaDeIcone rotulo="Próximo slide"><ChevronRight aria-hidden="true" /></TeclaDeIcone>
        <TeclaDeIcone rotulo="Ajustes" tamanho="g"><Settings aria-hidden="true" /></TeclaDeIcone>
        <TeclaDeIcone rotulo="Fechar" tom="discreta"><X aria-hidden="true" /></TeclaDeIcone>
        <TeclaDeIcone rotulo="Novo gráfico" tom="acao"><Plus aria-hidden="true" /></TeclaDeIcone>
        <TeclaDeIcone rotulo="Encerrar transmissão" tom="perigo"><Square aria-hidden="true" /></TeclaDeIcone>
        <TeclaDeIcone rotulo="Ajustes, indisponível" disabled><Settings aria-hidden="true" /></TeclaDeIcone>
      </div>
      <div style={LINHA}>
        <Legenda>Larga</Legenda>
        {/* Aperte bem na beira: o clique não pode se perder. Quem rola é o filho,
            e não a ilha; os 4px dele são o lugar do anel de foco. */}
        <Ilha style={{ width: 336, padding: 8 }}>
          <div style={{ height: 104, overflow: 'auto', padding: 4 }}>
            {['Bruna Alves', 'Caio Nunes', 'Tela de apresentação', 'Vídeo de abertura'].map((nome) => (
              <Tecla key={nome} tom="discreta" style={{ width: '100%', justifyContent: 'flex-start' }}>{nome}</Tecla>
            ))}
          </div>
        </Ilha>
      </div>
      <div style={LINHA}>
        <Legenda>Mesa de corte</Legenda>
        <Tecla tom="armada" tamanho="g" style={{ width: 150, height: 56, fontSize: 16 }}>Corte</Tecla>
        <Tecla tamanho="g" style={{ width: 150, height: 56, fontSize: 16 }}>Fusão</Tecla>
      </div>
    </Secao>
  );
}

function Sinais() {
  return (
    <Secao titulo="Placas e lâmpadas" nota="Uma placa se lê, não se aperta. Uma lâmpada nunca aparece sem a palavra ao lado, e cada situação tem a sua forma.">
      <div style={LINHA}>
        <Legenda>Placas</Legenda>
        <Placa tom="no-ar">
          <Lampada />
          <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 10 }}>
            No ar <span className="num">12:47</span>
          </span>
        </Placa>
        <Placa tom="perda">
          <X aria-hidden="true" />
          <span>
            A transmissão caiu às <span className="num">19:42</span>
          </span>
        </Placa>
        <Placa tom="aviso">
          <TriangleAlert aria-hidden="true" /> Bruna Alves chegou e espera no bastidor
        </Placa>
      </div>
      <div style={LINHA}>
        <Legenda>Lâmpadas</Legenda>
        {LAMPADAS.map(({ estado, palavra }) => (
          <span key={estado} style={COM_LAMPADA}>
            <Lampada estado={estado} /> {palavra}
          </span>
        ))}
      </div>
    </Secao>
  );
}

function Especime() {
  const [material, setMaterial] = useState<'solido' | 'vidro'>('solido');
  // Aqui a escolha é de quem olha. No estúdio quem decide é materialDoEstudio.ts
  useEffect(() => {
    const raiz = document.documentElement;
    if (material === 'vidro') raiz.dataset.material = 'vidro';
    return () => {
      delete raiz.dataset.material;
    };
  }, [material]);

  return (
    <main style={{ minHeight: '100vh', padding: '32px 24px 64px', background: 'var(--poco)', fontSize: 14 }}>
      <div style={{ ...COLUNA, gap: 48, maxWidth: 1040, margin: '0 auto' }}>
        <header style={{ ...LINHA, justifyContent: 'space-between' }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 600, lineHeight: 1.2, color: 'var(--ink-hi)' }}>Sistema v6 · Luz de palco</h1>
            <p style={{ color: 'var(--ink-lo)' }}>Espécime de desenvolvimento. Nenhuma tela usa estas peças ainda.</p>
          </div>
          <div role="group" aria-label="Material" style={{ ...LINHA, gap: 8 }}>
            <Tecla tom={material === 'solido' ? 'acao' : 'normal'} aria-pressed={material === 'solido'} onClick={() => setMaterial('solido')}>
              Sólido
            </Tecla>
            <Tecla tom={material === 'vidro' ? 'acao' : 'normal'} aria-pressed={material === 'vidro'} onClick={() => setMaterial('vidro')}>
              Vidro
            </Tecla>
          </div>
        </header>
        <Materiais />
        <Teclas />
        <Sinais />
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Especime />
  </StrictMode>,
);
