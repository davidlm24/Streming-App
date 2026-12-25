// O laço do programa de verdade, com o navegador de mentira: o que ele entrega ao vigia dos quadros, e quando avisa.
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { CompositorDoPrograma } from '../../src/lib/palco/compositor.ts';
import { AQUECIMENTO_MS, JANELA_MS, JANELAS_RUINS_SEGUIDAS } from '../../src/lib/palco/vigiaDosQuadros.ts';

/** O tique de uma tela de 60 Hz: o laço desenha a cada dois. */
const TIQUE = 1000 / 60;
/** Um quadro bem atrasado, e o tempo que basta deles para a sobrecarga. */
const LENTO = 100;
const ATE_ACUSAR = (JANELAS_RUINS_SEGUIDAS + 1) * JANELA_MS;

/** Troca os globais do navegador só durante o teste: um não vê o que o outro deixou. */
function comGlobais(t: TestContext, globais: Record<string, unknown>) {
  for (const [nome, valor] of Object.entries(globais)) {
    const antes = Object.getOwnPropertyDescriptor(globalThis, nome);
    Object.defineProperty(globalThis, nome, { value: valor, configurable: true, writable: true });
    t.after(() => {
      if (antes) Object.defineProperty(globalThis, nome, antes);
      else Reflect.deleteProperty(globalThis, nome);
    });
  }
}

/** O compositor de verdade sobre um navegador de mentira, com o tempo na mão do teste. */
function estudioDeTeste(t: TestContext) {
  let agora = 90_000; // a página já tem um minuto e meio quando o estúdio abre
  let proximoId = 0;
  let falhar = false;
  let desenhos = 0;
  let aoMudarVisibilidade: (() => void) | null = null;
  let relogio: { onmessage: (() => void) | null } | null = null;
  const pedidos = new Map<number, (agora: number) => void>();

  const contexto2d = {
    setTransform() {
      desenhos += 1;
      if (falhar) throw new Error('o desenho falhou');
    },
    fillRect() {},
  };
  const documento = {
    hidden: false,
    createElement: (tag: string) =>
      tag === 'canvas' ? { getContext: () => contexto2d, captureStream: () => ({ getVideoTracks: () => [] }) } : {},
    addEventListener: (_nome: string, ouvinte: () => void) => (aoMudarVisibilidade = ouvinte),
    removeEventListener: () => (aoMudarVisibilidade = null),
  };
  comGlobais(t, {
    document: documento,
    requestAnimationFrame: (quadro: (agora: number) => void) => (pedidos.set(++proximoId, quadro), proximoId),
    cancelAnimationFrame: (id: number) => pedidos.delete(id),
    MediaStream: class {
      getTracks() {
        return [];
      }
    },
    AudioContext: class {
      createMediaStreamDestination() {
        return { stream: { getAudioTracks: () => [{}] } };
      }
      async close() {}
    },
    Worker: class {
      onmessage: (() => void) | null = null;
      constructor() {
        relogio = this;
      }
      postMessage() {}
      terminate() {}
    },
  });
  // O quadro do worker lê a hora aqui; o do rAF a recebe do navegador
  t.mock.method(performance, 'now', () => agora);
  const erros = t.mock.method(console, 'error', () => {});

  const compositor = new CompositorDoPrograma();
  /** Um tique da tela, `ms` depois do último. O laço tem de ter pedido exatamente um. */
  const tique = (ms: number) => {
    assert.equal(pedidos.size, 1, 'o laço está pedindo o próximo quadro');
    const [[id, quadro]] = [...pedidos];
    pedidos.delete(id);
    quadro((agora += ms));
  };
  const durante = (ms: number, intervalo: number) => {
    const fim = agora + ms;
    while (agora < fim - 0.001) tique(intervalo);
  };
  return {
    compositor,
    pedidos,
    erros: erros.mock,
    tique,
    durante,
    /** Abre o estúdio numa tela de 60 Hz e passa do aquecimento. */
    abrir: () => {
      compositor.iniciar();
      durante(AQUECIMENTO_MS + 2 * TIQUE, TIQUE);
    },
    /** Uma mensagem do relógio da aba escondida, `ms` depois do último quadro. */
    tiqueDoWorker: (ms: number) => {
      agora += ms;
      assert.ok(relogio?.onmessage, 'o relógio da aba escondida foi criado');
      relogio.onmessage();
    },
    passar: (ms: number) => void (agora += ms),
    esconder: (escondida: boolean) => {
      documento.hidden = escondida;
      assert.ok(aoMudarVisibilidade, 'o laço ouve a aba sumir e voltar');
      aoMudarVisibilidade();
    },
    falharNoDesenho: (sim: boolean) => void (falhar = sim),
    desenhos: () => desenhos,
  };
}

test('uma tela de 60 Hz sem problema dá zero atrasados, e a idade da página não entra na conta', (t) => {
  const { compositor, tique, durante } = estudioDeTeste(t);
  compositor.iniciar();
  // O primeiro intervalo vem do zero, não de um quadro: 90 s que não são do laço
  tique(16);
  durante(AQUECIMENTO_MS - 100, TIQUE);
  assert.deepEqual(compositor.totaisDosQuadros(), { quadros: 0, atrasados: 0, piorIntervaloMs: 0, tempoMs: 0 });
  durante(10_000, TIQUE);
  const { quadros, atrasados, piorIntervaloMs, tempoMs } = compositor.totaisDosQuadros();
  assert.equal(atrasados, 0);
  assert.ok(piorIntervaloMs < 34, `${piorIntervaloMs} ms`);
  assert.ok(Math.abs(quadros / (tempoMs / 1000) - 30) < 0.01);
  assert.equal(compositor.sobCarga, false);
});

test('os quadros da aba escondida não são julgados, nem o primeiro depois da volta', (t) => {
  const { compositor, pedidos, abrir, durante, tique, tiqueDoWorker, esconder, desenhos } = estudioDeTeste(t);
  abrir();
  durante(1000, TIQUE);
  const antes = compositor.totaisDosQuadros();
  esconder(true);
  assert.equal(pedidos.size, 0);
  const desenhados = desenhos();
  for (let i = 0; i < 100; i++) tiqueDoWorker(500);
  assert.equal(desenhos(), desenhados + 100);
  assert.deepEqual(compositor.totaisDosQuadros(), antes);
  esconder(false);
  tique(700);
  assert.deepEqual(compositor.totaisDosQuadros(), antes);
  assert.equal(compositor.sobCarga, false);
  // Só o primeiro: daí em diante julga de novo
  tique(LENTO);
  assert.equal(compositor.totaisDosQuadros().quadros, antes.quadros + 1);
  assert.equal(compositor.totaisDosQuadros().atrasados, 1);
});

test('a volta também não é julgada quando o relógio da aba escondida não bateu nenhuma vez', (t) => {
  const { compositor, abrir, tique, passar, esconder } = estudioDeTeste(t);
  abrir();
  const antes = compositor.totaisDosQuadros();
  esconder(true);
  passar(800);
  esconder(false);
  tique(16);
  assert.deepEqual(compositor.totaisDosQuadros(), antes);
});

test('a mensagem do worker que ainda estava na fila não é julgada com a aba já de volta', (t) => {
  const { compositor, abrir, durante, tique, tiqueDoWorker, esconder } = estudioDeTeste(t);
  abrir();
  esconder(true);
  tiqueDoWorker(33);
  esconder(false);
  tique(33);
  durante(500, TIQUE);
  const antes = compositor.totaisDosQuadros();
  tiqueDoWorker(300);
  assert.deepEqual(compositor.totaisDosQuadros(), antes);
  // Nem o intervalo que começa nela
  tique(400);
  assert.deepEqual(compositor.totaisDosQuadros(), antes);
});

test('um erro no desenho não conta como atraso nem para o laço', (t) => {
  const { compositor, erros, abrir, durante, falharNoDesenho, desenhos } = estudioDeTeste(t);
  abrir();
  const antes = { ...compositor.totaisDosQuadros(), desenhos: desenhos() };
  falharNoDesenho(true);
  durante(1000, TIQUE);
  falharNoDesenho(false);
  durante(1000, TIQUE);
  assert.ok(desenhos() - antes.desenhos >= 59);
  const { quadros, atrasados } = compositor.totaisDosQuadros();
  assert.equal(quadros - antes.quadros, desenhos() - antes.desenhos);
  assert.equal(atrasados, 0);
  // Contado uma vez no console, não a cada quadro
  assert.equal(erros.callCount(), 1);
});

test('o ouvinte é chamado uma vez quando a sobrecarga se firma, e o que falha não para o laço', (t) => {
  const { compositor, erros, abrir, durante, desenhos } = estudioDeTeste(t);
  const avisos: boolean[] = [];
  compositor.aoMudarCarga((sobCarga) => {
    avisos.push(sobCarga);
    throw new Error('o ouvinte falhou');
  });
  abrir();
  assert.deepEqual(avisos, []);
  durante(ATE_ACUSAR, LENTO);
  assert.deepEqual(avisos, [true]);
  assert.equal(erros.callCount(), 1);
  // Segue desenhando, e nem mais lentidão nem a melhora avisam de novo
  const desenhados = desenhos();
  durante(5000, LENTO);
  durante(5000, TIQUE);
  assert.ok(desenhos() - desenhados >= 50 + 149);
  assert.deepEqual(avisos, [true]);
  assert.equal(compositor.sobCarga, true);
});

test('soltar() zera o vigia e avisa; ligado de novo, o aquecimento vale outra vez', (t) => {
  const { compositor, pedidos, abrir, durante, tique } = estudioDeTeste(t);
  const avisos: boolean[] = [];
  compositor.aoMudarCarga((sobCarga) => avisos.push(sobCarga));
  abrir();
  durante(ATE_ACUSAR, LENTO);
  compositor.soltar();
  assert.deepEqual(avisos, [true, false]);
  assert.equal(compositor.sobCarga, false);
  assert.equal(pedidos.size, 0);
  const zerados = { quadros: 0, atrasados: 0, piorIntervaloMs: 0, tempoMs: 0 };
  assert.deepEqual(compositor.totaisDosQuadros(), zerados);

  compositor.iniciar();
  tique(9000);
  durante(AQUECIMENTO_MS - LENTO, LENTO);
  assert.deepEqual(compositor.totaisDosQuadros(), zerados);
  durante(ATE_ACUSAR, LENTO);
  assert.deepEqual(avisos, [true, false, true]);
});

test('quem estava sem ouvinte quando a sobrecarga se firmou ainda a lê em sobCarga', (t) => {
  // O Suspense esconde o estúdio e tira o ouvinte; o laço segue julgando
  const { compositor, abrir, durante } = estudioDeTeste(t);
  const avisos: boolean[] = [];
  const ouvinte = (sobCarga: boolean) => void avisos.push(sobCarga);
  compositor.aoMudarCarga(ouvinte);
  abrir();
  compositor.aoMudarCarga(null);
  durante(ATE_ACUSAR, LENTO);
  compositor.aoMudarCarga(ouvinte);
  durante(ATE_ACUSAR, LENTO);
  // O aviso não se repete: por isso o material lê o estado ao voltar
  assert.deepEqual(avisos, []);
  assert.equal(compositor.sobCarga, true);
});
