#!/usr/bin/env node
/**
 * Portão de contraste — CI.
 *
 * Lê src/index.css, resolve a camada de tokens em cada escopo (claro, escuro,
 * console) e calcula a razão de contraste de cada par texto/superfície. Falha
 * o build se algum par reprovar.
 *
 * Existe porque a direção JÁ TINHA a regra escrita ("nenhum estado por cor
 * sozinha") e mesmo assim despachou uma violação — com um comentário
 * explicando a violação. Uma frase no guia não segura nada. Um script que lê
 * o arquivo, calcula os números e recusa deixar o comentário ser o argumento,
 * segura.
 */
import fs from 'fs';
import path from 'path';
import {
  afirmarDeclaracaoUnica, afirmarLuzDePalco, afirmarVidro, lerEscopos, misturar, ratio, resolve, rgbaDe, valorCru, verificarManifesto,
} from './lib/contraste.mjs';

const CSS = path.join(process.cwd(), 'src', 'index.css');

const css = fs.readFileSync(CSS, 'utf8');

const RAIZ = 'escuro (:root)';
const CONSOLE = 'console ([data-surface])';
const DEFINICOES = {
  [RAIZ]:                 { seletor: /^:root\s*\{/m },
  'claro ([data-theme])': { seletor: /^:root\[data-theme="light"\]/m, herda: RAIZ },
  [CONSOLE]:              { seletor: /^\[data-surface="console"\]\s*\{/m, herda: RAIZ },
};
const { tokens: ESCOPOS, ausentes } = lerEscopos(css, DEFINICOES);

// ── o manifesto de pares ──────────────────────────────────────────────────
// Todo passo de texto contra toda superfície em que ele pode pousar.
const INKS = ['--ink-hi', '--ink', '--ink-lo', '--ink-dim'];
const SURFACES = ['--well', '--bg', '--surface', '--panel', '--raise'];
const MIN_TEXT = 4.5;   // WCAG AA, texto normal
const MIN_UI = 3.0;     // AA, componentes de interface e texto grande

let failures = 0, checked = 0;
const rows = [];

for (const scopeName of ausentes) {
  console.error(`  ! escopo não encontrado em index.css: ${scopeName}`);
  failures++;
}

/**
 * Um par cujo valor o portão não sabe ler REPROVA. Até o v6 cinco laços o
 * pulavam em silêncio: um --surface translúcido tirava 15 pares da conta e o
 * portão seguia sem dizer nada sobre eles.
 */
const semValor = (scopeName, ink, surf, tokens, ...suspeitos) => {
  const crus = suspeitos.filter(([, cor]) => !cor).map(([nome]) => valorCru(nome, tokens));
  console.error(`  ! par sem valor: ${ink} × ${surf} (${scopeName})  ${crus.join(' · ')}`);
  failures++;
};

for (const [scopeName, merged] of Object.entries(ESCOPOS)) {
  for (const ink of INKS) {
    for (const surf of SURFACES) {
      const fg = resolve(merged[ink], merged);
      const bg = resolve(merged[surf], merged);
      if (!fg || !bg) { semValor(scopeName, ink, surf, merged, [ink, fg], [surf, bg]); continue; }
      checked++;
      const r = ratio(fg, bg);
      const ok = r >= MIN_TEXT;
      if (!ok) failures++;
      rows.push({ scopeName, ink, surf, fg, bg, r, ok, min: MIN_TEXT });
    }
  }
}

// ── bordas que carregam um estado sozinhas (WCAG 1.4.11, 3:1) ─────────────
// A caixa de seleção desmarcada é só a borda: tem de aparecer contra toda
// superfície em que pousa. (A borda dos campos, --line-ctl, fica abaixo de
// 3:1 e não entra aqui: o campo se lê pelo preenchimento e pelo rótulo.)
// O contorno do escolhido (--sel-line, direção D) também carrega o estado
// sozinho: a cena no programa se distingue das outras por ele.
const BORDAS_DE_ESTADO = ['--ink-dim', '--sel-line'];
for (const [scopeName, merged] of Object.entries(ESCOPOS)) {
  for (const ink of BORDAS_DE_ESTADO) {
    for (const surf of SURFACES) {
      const fg = resolve(merged[ink], merged);
      const bg = resolve(merged[surf], merged);
      if (!fg || !bg) { semValor(scopeName, ink, surf, merged, [ink, fg], [surf, bg]); continue; }
      checked++;
      const r = ratio(fg, bg);
      const ok = r >= MIN_UI;
      if (!ok) failures++;
      rows.push({ scopeName, ink, surf, fg, bg, r, ok, min: MIN_UI });
    }
  }
}

// ── a seleção (--sel, --sel-ink) e o acento (--acento) ────────────────────
// --sel-ink é texto e ícone sobre --sel (a aba aberta, o azulejo da cena);
// --ink-hi também pousa sobre --sel. --acento é a marca como tinta ("No
// palco", "no programa", o aviso de informação), sobre qualquer superfície e
// sobre --sel. Texto normal, 4,5:1, nos três escopos.
// ── Sistema v4: a ação, os contornos de controle e os estados em tom.
// Um tom translúcido (`rgb(r g b / a)`) é misturado sobre cada superfície
// antes de medir: é assim que ele aparece na tela.
const PARES_V4_TEXTO = [
  ['--color-n-100', '--acao'],           // texto do botão primário
];
const PARES_V4_TOM = [
  ['--ok', '--ok-fill'],                 // "Pronto", "No ar" num canal
  ['--aviso', '--aviso-fill'],           // "Sem chave", "Mudo"
  ['--sig-texto', '--sig-fill'],         // destrutivo em tom, "Caiu"
  ['--ink-hi', '--fill'],                // botão secundário
  ['--ink-hi', '--fill-2'],              // botão secundário em hover
  ['--ink-lo', '--fill'],                // segmento não escolhido
];
for (const [scopeName, merged] of Object.entries(ESCOPOS)) {
  for (const [ink, surf] of PARES_V4_TEXTO) {
    const fg = resolve(merged[ink], merged);
    const bg = resolve(merged[surf], merged);
    if (!fg || !bg) { semValor(scopeName, ink, surf, merged, [ink, fg], [surf, bg]); continue; }
    checked++;
    const r = ratio(fg, bg);
    const ok = r >= MIN_TEXT;
    if (!ok) failures++;
    rows.push({ scopeName, ink, surf, fg, bg, r, ok, min: MIN_TEXT });
  }
  for (const [ink, tom] of PARES_V4_TOM) {
    const fg = resolve(merged[ink], merged);
    const t = rgbaDe(merged[tom], merged);
    if (!fg || !t) { semValor(scopeName, ink, tom, merged, [ink, fg], [tom, t]); continue; }
    // --raise: o dock do estúdio, onde os controles em tom pousam (sistema v4)
    for (const surf of ['--bg', '--surface', '--panel', '--raise']) {
      const base = resolve(merged[surf], merged);
      if (!base) { semValor(scopeName, ink, `${tom} sobre ${surf}`, merged, [surf, base]); continue; }
      const bg = misturar(t, base);
      checked++;
      const r = ratio(fg, bg);
      const ok = r >= MIN_TEXT;
      if (!ok) failures++;
      rows.push({ scopeName, ink, surf: `${tom} sobre ${surf}`, fg, bg, r, ok, min: MIN_TEXT });
    }
  }
  // O contorno de campo, interruptor e caixa identifica o controle: 3:1.
  for (const surf of ['--bg', '--surface', '--panel']) {
    const fg = resolve(merged['--line-ctl'], merged);
    const bg = resolve(merged[surf], merged);
    if (!fg || !bg) { semValor(scopeName, '--line-ctl', surf, merged, ['--line-ctl', fg], [surf, bg]); continue; }
    checked++;
    const r = ratio(fg, bg);
    const ok = r >= MIN_UI;
    if (!ok) failures++;
    rows.push({ scopeName, ink: '--line-ctl', surf, fg, bg, r, ok, min: MIN_UI });
  }
}

const PARES_DA_SELECAO = [
  ['--sel-ink', '--sel'],
  ['--ink-hi', '--sel'],
  ['--sel-ink', '--bg'],
  ['--sel-ink', '--surface'],
  ['--sel-ink', '--panel'],
  ['--sel-ink', '--raise'],
  ['--acento', '--sel'],
  ['--acento', '--bg'],
  ['--acento', '--surface'],
  ['--acento', '--panel'],
  ['--acento', '--raise'],
];
for (const [scopeName, merged] of Object.entries(ESCOPOS)) {
  for (const [ink, surf] of PARES_DA_SELECAO) {
    const fg = resolve(merged[ink], merged);
    const bg = resolve(merged[surf], merged);
    if (!fg || !bg) { semValor(scopeName, ink, surf, merged, [ink, fg], [surf, bg]); continue; }
    checked++;
    const r = ratio(fg, bg);
    const ok = r >= MIN_TEXT;
    if (!ok) failures++;
    rows.push({ scopeName, ink, surf, fg, bg, r, ok, min: MIN_TEXT });
  }
}

// ── Sistema v4, o estúdio: o dock pousa no --raise. A palavra do controle
// mudo fica em --aviso direto sobre ele, o ponto aceso em --ok, e "Gravando"
// e a pílula "No ar" são branco sobre o carmim cheio.
const PARES_DO_DOCK = [
  ['--aviso', '--raise', MIN_TEXT],
  ['--color-n-100', '--color-sig', MIN_TEXT],
  // Ajustes e Canais (sistema v4): "Pronto" e "Sem chave" como palavra, sobre o cartão e o diálogo
  ['--ok', '--surface', MIN_TEXT],
  ['--ok', '--raise', MIN_TEXT],
  ['--aviso', '--surface', MIN_TEXT],
  // Webinars (sistema v4): o estado da plataforma no diálogo de agendar, sobre o diálogo
  ['--aviso', '--raise', MIN_TEXT],
];
for (const [scopeName, merged] of Object.entries(ESCOPOS)) {
  for (const [ink, surf, min] of PARES_DO_DOCK) {
    const fg = resolve(merged[ink], merged);
    const bg = resolve(merged[surf], merged);
    if (!fg || !bg) { semValor(scopeName, ink, surf, merged, [ink, fg], [surf, bg]); continue; }
    checked++;
    const r = ratio(fg, bg);
    const ok = r >= min;
    if (!ok) failures++;
    rows.push({ scopeName, ink, surf, fg, bg, r, ok, min });
  }
}

// ── Sistema v6, luz de palco ──────────────────────────────────────────────
// Os pares acima medem superfícies de uma cor só. A ilha e o vidro do v6 são
// translúcidos: cada um é declarado como uma pilha sobre um fundo nomeado, e
// cada par é medido na composição mais escura, na mais clara e no gêmeo sólido
// que toma o lugar dela quando não há vidro.
//
// Os pares são declarados POR USO, com o motivo, e não todos contra todos.
// Três combinações reprovam e ficam de fora porque não podem ser usadas:
//   · --ink-dim como texto (3,4:1 no vidro): ele só desenha marcas;
//   · --sig-texto como texto no vidro ou numa tecla neutra (3,8:1 e 3,6:1);
//   · --ink-lo como texto num item aceso de menu (4,3:1) ou numa tecla apertada
//     (4,3:1; sob o ponteiro o filtro clareia o texto junto, e ela passa).
//
// Os filtros do ponteiro e do aperto, brightness(1.14) e brightness(0.92), não
// são tokens e não são medidos aqui. Sob brightness(0.92) a beira de cima da
// tecla de ação cai para 4,41:1; na área que o rótulo cobre o branco segue em
// 4,6:1 ou mais.
//
// O que este portão NÃO prova: que a luz respeita --luz-teto na tela. Ele prova
// que, até esse teto, tudo se lê.
const MANIFESTO_V6 = {
  fundos: {
    // A sala apagada e a sala no teto da luz, um cinza dessa luminância
    sala:   { min: '--poco', teto: '--luz-teto' },
    // Um quadro preto e um quadro branco atrás do vidro, depois do brightness()
    imagem: { min: '--color-n-0', max: '--color-n-100', brilho: '--vidro-brilho' },
  },
  superficies: {
    'sala':               { paradas: [[]], sobre: 'sala', gemeo: ['--poco'] },
    'ilha':               { paradas: [['--ilha-fina'], ['--ilha-densa']], sobre: 'sala', gemeo: ['--ilha-solida'] },
    'vidro':              { paradas: [['--vidro-tom']], sobre: 'imagem', gemeo: ['--vidro-solido'] },
    // O realce de uma tecla discreta (sob o ponteiro ou apertada) ou de uma linha sob o ponteiro
    'sala, realce':       { paradas: [['--realce']], sobre: 'sala', gemeo: ['--poco', '--realce'] },
    'ilha, realce':       { paradas: [['--ilha-fina', '--realce'], ['--ilha-densa', '--realce']], sobre: 'sala', gemeo: ['--ilha-solida', '--realce'] },
    'ilha, realce 2':     { paradas: [['--ilha-fina', '--realce-2'], ['--ilha-densa', '--realce-2']], sobre: 'sala', gemeo: ['--ilha-solida', '--realce-2'] },
    'vidro, realce':      { paradas: [['--vidro-tom', '--realce']], sobre: 'imagem', gemeo: ['--vidro-solido', '--realce'] },
    // Daqui para baixo tudo é opaco: uma cor por parada do degradê
    'diálogo':            { paradas: [['--ilha-solida']] },
    'diálogo, realce':    { paradas: [['--ilha-solida', '--realce']] },
    'tecla':              { paradas: [['--tecla-topo'], ['--tecla-base']] },
    'tecla de ação':      { paradas: [['--acao-topo'], ['--acao-base']] },
    'tecla de lançar':    { paradas: [['--lancar-de'], ['--lancar-meio'], ['--lancar-para']] },
    'tecla de perigo':    { paradas: [['--perda-fundo'], ['--perda-fundo-2']] },
    'tecla armada, apertada': { paradas: [['--acento']] },
    'placa no ar':        { paradas: [['--color-sig']] },
    'placa da queda':     { paradas: [['--perda-fundo']] },
    'placa de aviso':     { paradas: [['--aviso-fill']] },
  },
  pares: [
    // Texto
    ['--ink-hi', ['sala', 'ilha', 'vidro', 'diálogo'], MIN_TEXT, 'título, nome e item de menu'],
    ['--ink', ['sala', 'ilha', 'vidro', 'diálogo'], MIN_TEXT, 'texto corrido, palavra da lâmpada e cabeçalho de menu'],
    ['--ink-lo', ['sala', 'ilha', 'vidro', 'diálogo'], MIN_TEXT, 'nota, rótulo de campo, leitura e aba fechada'],
    ['--sig-texto', ['ilha'], MIN_TEXT, 'a palavra da perda: "sem sinal" no caminho do sinal'],
    ['--ink', ['sala, realce', 'ilha, realce', 'vidro, realce', 'diálogo, realce'], MIN_TEXT, 'tecla discreta sob o ponteiro, e apertada, que guarda o mesmo realce'],
    ['--ink-hi', ['ilha, realce', 'ilha, realce 2'], MIN_TEXT, 'nome da linha e tecla de três pontos sob o ponteiro'],
    ['--ink-lo', ['ilha, realce'], MIN_TEXT, 'o valor à direita de uma linha sob o ponteiro'],
    ['--ink-hi', ['tecla'], MIN_TEXT, 'rótulo da tecla, da tecla armada e da trava'],
    ['--ink', ['tecla'], MIN_TEXT, 'a palavra de um instrumento'],
    ['--aviso', ['tecla'], MIN_TEXT, 'a palavra de um instrumento que pede atenção: "Mudo", "Sem vídeo"'],
    ['--color-n-100', ['tecla de ação'], MIN_TEXT, 'rótulo da ação principal'],
    ['--color-n-100', ['tecla de lançar'], MIN_TEXT, 'rótulo de "Entrar ao vivo", nas três paradas'],
    ['--sig-texto', ['tecla de perigo'], MIN_TEXT, 'rótulo da tecla que encerra, dentro da confirmação'],
    ['--color-n-3', ['tecla armada, apertada'], MIN_TEXT, 'rótulo de "Corte" enquanto o dedo está na tecla'],
    ['--color-n-100', ['placa no ar'], MIN_TEXT, '"No ar" e o relógio'],
    ['--ink-hi', ['placa da queda', 'placa de aviso'], MIN_TEXT, 'a frase da placa'],

    // Marcas de estado, sem texto: lâmpadas, barras, fios e sinais desenhados
    ['--ok', ['sala', 'ilha', 'vidro', 'tecla'], MIN_UI, 'lâmpada de pronto'],
    ['--aviso', ['sala', 'ilha', 'vidro', 'placa de aviso'], MIN_UI, 'lâmpada e sinal de atenção'],
    ['--ink-lo', ['sala', 'ilha', 'tecla'], MIN_UI, 'lâmpada desligada: o anel vazio'],
    ['--ink', ['sala', 'ilha'], MIN_UI, 'lâmpada em andamento e a barra da ferramenta aberta'],
    ['--sig-texto', ['sala', 'ilha', 'vidro', 'tecla', 'placa da queda'], MIN_UI, 'o sinal da perda, os cantos do quadro na queda e o quadrado de "Encerrar…"'],
    ['--ink-dim', ['ilha'], MIN_UI, 'símbolo pequeno ao fim de uma linha'],
    ['--color-n-100', ['ilha', 'tecla'], MIN_UI, 'a barra e a lâmpada do que está no programa'],
    ['--ar-luz', ['ilha', 'tecla'], MIN_UI, 'as mesmas marcas, com o público vendo'],
    ['--acento', ['sala', 'ilha', 'tecla'], MIN_UI, 'a moldura do preview, a cena que espera e as pontas da tecla armada'],
    ['--color-n-100', ['sala', 'vidro', 'diálogo'], MIN_UI, 'o anel de foco'],
  ],
};
// Os tokens que só o v6 tem, dos que o manifesto lê: cada um é declarado uma
// vez só em index.css, no bloco do console. Um token novo no manifesto entra
// aqui também. As tintas e as cores de estado ficam de fora, porque cada tema
// declara a sua.
const TOKENS_SO_DO_V6 = [
  '--poco', '--luz-teto', '--vidro-tom', '--vidro-solido', '--vidro-brilho',
  '--ilha-fina', '--ilha-densa', '--ilha-solida', '--realce', '--realce-2',
  '--tecla-topo', '--tecla-base', '--acao-topo', '--acao-base',
  '--lancar-de', '--lancar-meio', '--lancar-para',
  '--perda-fundo', '--perda-fundo-2', '--ar-luz',
];
const v6 = verificarManifesto(ESCOPOS[CONSOLE] ?? {}, MANIFESTO_V6);
const errosV6 = [
  ...v6.erros,
  ...afirmarLuzDePalco(css, ESCOPOS[CONSOLE] ?? {}),
  ...afirmarVidro(css),
  ...afirmarDeclaracaoUnica(css, TOKENS_SO_DO_V6),
];
const paresV6 = new Set(v6.rows.map((row) => `${row.ink} × ${row.surf} × ${row.min}`)).size;
const reprovadosV6 = v6.rows.filter((row) => !row.ok);

// ── guarda extra: comentário afirmando luminâncias casadas ────────────────
// O defeito do tally foi despachado com o comentário "casado com o tally".
// Igualar de propósito a luminância de dois ESTADOS do mesmo controle nunca é
// uma decisão de design; é o defeito.
// Permissivo de propósito: o comentário real era "casado com o tally", com
// palavras no meio. Uma versão estrita não teria pegado o defeito que este
// guarda existe para pegar.
const MATCH_WORDS = /\b(casad[oa]|matched|igual(?:ad[oa])?|equal|same)\b[^*\n]{0,30}\b(tally|luminânc\w*|luminanc\w*|estado|state)\b/i;
const suspicious = css
  .split('\n')
  .map((line, i) => ({ line: line.trim(), n: i + 1 }))
  .filter(({ line }) => /\/\*|\*\//.test(line) && MATCH_WORDS.test(line));

// ── relatório ─────────────────────────────────────────────────────────────
console.log('\nPortão de contraste — pares texto/superfície e bordas de estado\n');
let currentScope = null;
for (const row of rows.sort((a, b) => a.scopeName.localeCompare(b.scopeName) || a.r - b.r)) {
  if (row.scopeName !== currentScope) {
    currentScope = row.scopeName;
    console.log(`  ${currentScope}`);
  }
  if (!row.ok) {
    console.log(
      `    FALHA  ${row.ink.padEnd(9)} on ${row.surf.padEnd(9)} ` +
      `${row.fg} / ${row.bg}  ${row.r.toFixed(2)}:1  (mínimo ${row.min})`
    );
  }
}

if (suspicious.length) {
  console.log('\n  Comentários afirmando luminância casada entre estados:');
  for (const s of suspicious) console.log(`    FALHA  index.css:${s.n}  ${s.line.slice(0, 80)}`);
  failures += suspicious.length;
}

console.log(`\n  ${checked} pares verificados · ${failures} falha(s)\n`);

console.log(`  Sistema v6, luz de palco (${CONSOLE})`);
for (const row of reprovadosV6.sort((a, b) => a.r - b.r)) {
  console.log(
    `    FALHA  ${row.ink.padEnd(9)} on ${row.surf} (${row.caso})  ` +
    `${row.fg} / ${row.bg}  ${row.r.toFixed(2)}:1  (mínimo ${row.min}: ${row.porque})`
  );
}
for (const erro of errosV6) console.log(`    FALHA  ${erro}`);
console.log(`\n  ${paresV6} pares por uso, ${v6.rows.length} medidas · ${reprovadosV6.length + errosV6.length} falha(s)\n`);
failures += reprovadosV6.length + errosV6.length;

if (failures) {
  console.error('Portão de contraste REPROVADO. Corrija o token, não o comentário.\n');
  process.exit(1);
}
console.log('Portão de contraste aprovado.\n');
