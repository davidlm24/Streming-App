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

const CSS = path.join(process.cwd(), 'src', 'index.css');

// ── colorimetria ──────────────────────────────────────────────────────────
const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const luminance = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
};
const ratio = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

// ── parsing ───────────────────────────────────────────────────────────────
const css = fs.readFileSync(CSS, 'utf8');

/** Extrai um bloco `selector { ... }` de nível superior pelo seu seletor. */
function block(startPattern) {
  const i = css.search(startPattern);
  if (i === -1) return null;
  const open = css.indexOf('{', i);
  let depth = 0;
  for (let j = open; j < css.length; j++) {
    if (css[j] === '{') depth++;
    else if (css[j] === '}' && --depth === 0) return css.slice(open + 1, j);
  }
  return null;
}

const decls = (text) => {
  const out = {};
  if (!text) return out;
  // Sem os comentários: um comentário com "--surface: …" dentro do bloco
  // sobrescrevia o valor real, e os pares dele eram pulados sem aviso.
  text = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const re = /(--[\w-]+)\s*:\s*([^;]+);/g;
  let m;
  while ((m = re.exec(text))) out[m[1]] = m[2].trim();
  return out;
};

const themeBlock = block(/@theme\s*\{/);
const primitives = decls(themeBlock);

const SCOPES = {
  'escuro (:root)':        decls(block(/^:root\s*\{/m)),
  'claro ([data-theme])':  decls(block(/^:root\[data-theme="light"\]/m)),
  'console ([data-surface])': decls(block(/^\[data-surface="console"\]\s*\{/m)),
};

/** Resolve um valor de token até um hexadecimal, seguindo var() por escopo. */
function resolve(value, scope, depth = 0) {
  if (!value || depth > 10) return null;
  const v = value.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(v)) return v.toUpperCase();
  const m = v.match(/^var\(\s*(--[\w-]+)\s*\)$/);
  if (!m) return null;
  const name = m[1];
  const next = scope[name] ?? primitives[name] ?? SCOPES['escuro (:root)'][name];
  return resolve(next, scope, depth + 1);
}

// ── o manifesto de pares ──────────────────────────────────────────────────
// Todo passo de texto contra toda superfície em que ele pode pousar.
const INKS = ['--ink-hi', '--ink', '--ink-lo', '--ink-dim'];
const SURFACES = ['--well', '--bg', '--surface', '--panel', '--raise'];
const MIN_TEXT = 4.5;   // WCAG AA, texto normal
const MIN_UI = 3.0;     // AA, componentes de interface e texto grande

let failures = 0, checked = 0;
const rows = [];

for (const [scopeName, scopeDecls] of Object.entries(SCOPES)) {
  if (!Object.keys(scopeDecls).length) {
    console.error(`  ! escopo não encontrado em index.css: ${scopeName}`);
    failures++;
    continue;
  }
  const merged = { ...SCOPES['escuro (:root)'], ...scopeDecls };
  for (const ink of INKS) {
    for (const surf of SURFACES) {
      const fg = resolve(merged[ink], merged);
      const bg = resolve(merged[surf], merged);
      if (!fg || !bg) continue;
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
for (const [scopeName, scopeDecls] of Object.entries(SCOPES)) {
  if (!Object.keys(scopeDecls).length) continue;
  const merged = { ...SCOPES['escuro (:root)'], ...scopeDecls };
  for (const ink of BORDAS_DE_ESTADO) {
    for (const surf of SURFACES) {
      const fg = resolve(merged[ink], merged);
      const bg = resolve(merged[surf], merged);
      if (!fg || !bg) continue;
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
const rgbaDe = (value, scope, depth = 0) => {
  if (!value || depth > 10) return null;
  const v = value.trim();
  const m = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[/,]\s*([\d.]+))?\s*\)$/);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
  // Um tom cheio (o console v5 usa um hex no lugar do translúcido) cobre a superfície
  const hex = v.match(/^#([0-9a-f]{6})$/i);
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)).concat(1);
  const ref = v.match(/^var\(\s*(--[\w-]+)\s*\)$/);
  if (ref) return rgbaDe(scope[ref[1]] ?? primitives[ref[1]], scope, depth + 1);
  return null;
};
const misturar = ([r, g, b, a], fundo) => {
  const n = parseInt(fundo.slice(1), 16);
  const base = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return '#' + [r, g, b].map((c, i) => Math.round(c * a + base[i] * (1 - a)).toString(16).padStart(2, '0')).join('').toUpperCase();
};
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
for (const [scopeName, scopeDecls] of Object.entries(SCOPES)) {
  if (!Object.keys(scopeDecls).length) continue;
  const merged = { ...SCOPES['escuro (:root)'], ...scopeDecls };
  for (const [ink, surf] of PARES_V4_TEXTO) {
    const fg = resolve(merged[ink] ?? primitives[ink] ?? `var(${ink})`, merged);
    const bg = resolve(merged[surf], merged);
    if (!fg || !bg) { console.error(`  ! par sem valor: ${ink} × ${surf} (${scopeName})`); failures++; continue; }
    checked++;
    const r = ratio(fg, bg);
    const ok = r >= MIN_TEXT;
    if (!ok) failures++;
    rows.push({ scopeName, ink, surf, fg, bg, r, ok, min: MIN_TEXT });
  }
  for (const [ink, tom] of PARES_V4_TOM) {
    const fg = resolve(merged[ink], merged);
    const t = rgbaDe(merged[tom], merged);
    if (!fg || !t) { console.error(`  ! par sem valor: ${ink} × ${tom} (${scopeName})`); failures++; continue; }
    // --raise: o dock do estúdio, onde os controles em tom pousam (sistema v4)
    for (const surf of ['--bg', '--surface', '--panel', '--raise']) {
      const base = resolve(merged[surf], merged);
      if (!base) continue;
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
    if (!fg || !bg) continue;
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
for (const [scopeName, scopeDecls] of Object.entries(SCOPES)) {
  if (!Object.keys(scopeDecls).length) continue;
  const merged = { ...SCOPES['escuro (:root)'], ...scopeDecls };
  for (const [ink, surf] of PARES_DA_SELECAO) {
    const fg = resolve(merged[ink], merged);
    const bg = resolve(merged[surf], merged);
    if (!fg || !bg) continue;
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
for (const [scopeName, scopeDecls] of Object.entries(SCOPES)) {
  if (!Object.keys(scopeDecls).length) continue;
  const merged = { ...SCOPES['escuro (:root)'], ...scopeDecls };
  for (const [ink, surf, min] of PARES_DO_DOCK) {
    const fg = resolve(`var(${ink})`, merged);
    const bg = resolve(`var(${surf})`, merged);
    if (!fg || !bg) { console.error(`  ! par sem valor: ${ink} × ${surf} (${scopeName})`); failures++; continue; }
    checked++;
    const r = ratio(fg, bg);
    const ok = r >= min;
    if (!ok) failures++;
    rows.push({ scopeName, ink, surf, fg, bg, r, ok, min });
  }
}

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

if (failures) {
  console.error('Portão de contraste REPROVADO. Corrija o token, não o comentário.\n');
  process.exit(1);
}
console.log('Portão de contraste aprovado.\n');
