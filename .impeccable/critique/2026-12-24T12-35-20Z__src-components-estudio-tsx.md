---
target: "the studio (v5): what still reads as AI-made"
total_score: 28
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 5
target_identity: "file:C:\\Dev\\Streming-App\\.claude\\worktrees\\funny-swartz-31e394\\src\\components\\Estudio.tsx"
target_fingerprint: "sha256:10a4cea8b866e4a756bbe331d030a167f7a011181687ce70b0f18184e39e9193"
target_path: "C:\\Dev\\Streming-App\\.claude\\worktrees\\funny-swartz-31e394\\src\\components\\Estudio.tsx"
timestamp: 2026-12-24T12-35-20Z
slug: src-components-estudio-tsx
---
# Studio design audit: what still reads as AI-made

24 December 2026 · studio v5 on `main` (96af743) · no app code was changed

Method: dual-agent (A: a482003ed64472ad7 · B: add23e5d8a43352f9), following impeccable's critique and audit, plus four more reviewers (AI tells, craft details, benchmark, technical limits of blur) and two who tried to disprove every finding. The design review ran without seeing detector output.

The owner's request: "still some AI elements on it. create a unique design system. using blur backgrounds, and gradients in some elements." The v5 layout and behaviour, approved on 22 December, are not in question here. The visual language is.

## The answer

The layout and the behaviour hold up. The look is assembled from defaults: cover the program picture and the Portuguese labels and this is the stock dark dashboard. The reviewers raised 62 findings. The two checkers confirmed 43 as written and 19 with corrections, and refuted none. There is no P0; 19 are P1, 35 are P2 and 8 are P3. Several describe the same defect through different lenses, so they come down to five themes:

1. **No material and no light.** The studio is three flat greys with a thin border. Blur added to this as it stands would be fake glass, because the panels sit on flat black and there is nothing behind them to blur.
2. **One "selected" look means four things.** The scene the public is watching looks the same as an open settings tab. On air is a 2px line and a small pill. A dropped live is the quietest state on the screen.
3. **One tile, stamped 17 times.** Scenes, devices, tool tabs and the invite all share an icon over a 12px label in a rounded square. What goes on air is a stack of bordered cards with a phone-style switch, inside another bordered card.
4. **Borrowed palette, effects and icons.** The greys sit within a few RGB units of Tailwind's zinc, the blue next to its blue-600, the effects come from Magic UI (the stylesheet says so), and the icons are stock. The brand's own gradient never leaves a 24px logo.
5. **Craft defects people feel without naming.** Keyboard focus squares every control. The cut has no press feedback. Menus have no height. The only blur in the studio covers the live picture behind dialogs.

What is already authored, and stays: the Palco, Bastidor and Programa vocabulary; a sign plus a word for every state; the hand-drawn scene diagrams; red meaning only "on air"; mono numbers on every timer; and the safety work behind the controls.

![The studio live on a laptop](13-studio/fim-1366-ao-vivo.png)

## Scores

| # | Heuristic | Score | Key issue |
| --- | --- | --- | --- |
| 1 | Visibility of System Status | 3 | Status coverage is broad (tally pill with timecode, channel signal, one message at a time, live regions), but the states that matter most are faint: the on-air scene tile looks like any open tab, recording is a 13px grey square, the mic meter is four 3px bars, and a dropped live is rendered in grey. |
| 2 | Match System / Real World | 3 | Vocabulary is the strongest part (Palco, Bastidor, Corte, Fusão). Leaks: the "Conversa" tool with a chat icon and send button is a private notes pad; the channel dialog prints the engine's raw "Conversion failed!"; Programa/Preview are only explained on the Ajuda page. |
| 3 | User Control and Freedom | 3 | Exits are good (Esc, Dispensar, Repor, back to direct cut, confirm before ending). The direct cut and "Tirar do palco" act on air in one click with no visible way back other than redoing by hand. |
| 4 | Consistency and Standards | 3 | Tokens and primitives are disciplined, but one selection style covers four different meanings; the Oferta tile opens an editor in a strip where every sibling toggles; segmented tracks use --fill while sub-tab and corner tracks use --well; the top bar mixes a pill with rounded rectangles. |
| 5 | Error Prevention | 3 | Excellent engineered guards (draft fields in direct mode, arrows do not commit on air, 400 ms click lock, separate Encerrar). The gap is visual: a switch that publishes a banner is identical to a switch that sets noise reduction, live or not. |
| 6 | Recognition Rather Than Recall | 3 | Every icon has a word. But the cut-desk mode hides under a menu labelled "720p", and several explanations live only in native title tooltips (names on program, plan limit, Corte vs Fusão). |
| 7 | Flexibility and Efficiency of Use | 2 | Shortcuts stop at M, V and Alt+1-6. No key for Corte or Fusão, for the offer, for a banner, for record or for opening a tool; showing the offer costs two clicks and a trip across the screen. |
| 8 | Aesthetic and Minimalist Design | 3 | Clean and restrained, with the program clearly first. Clean is not authored: blue does three jobs, an idle Preparar checklist holds 27% of a laptop during a live, and the only decorative motion is an infinite borrowed shine. |
| 9 | Error Recovery | 3 | The sentences are exemplary and the fix sits beside each one (dropped live, denied permission). Visually the worst event is the quietest state on the screen, and one engine message arrives untranslated. |
| 10 | Help and Documentation | 2 | Help is one row at the bottom of Preparar leading to three definitions and three shortcuts. No route to support during a live, no shortcut reference outside that page, and tooltips are the slow native kind. |
| | **Total** | **28/40** | Good, at the bottom of the band (28 to 35) |

Trend for `src-components-estudio-tsx`: 22/40 on 16 October, 28/40 now.

Technical audit (impeccable audit, 0 to 4 each):

| Dimension | Score | Finding |
| --- | --- | --- |
| Accessibility | 3 | Strong base: global focus ring, zero outline-none, tabs/radiogroups/menus with roles and arrow keys, labelled fields, status regions, a skip link, signs plus words for every state, and 44px targets below lg. Gaps: the focus rule sets border-radius 4px on whatever is focused (src/index.css lines 512-516), so every control changes shape under keyboard focus; reduced motion is a global 0.01ms kill (lines 916-921); the microphone/camera chooser is 22px wide on tablets. No WCAG A or AA failure was verified from code, but rendered contrast was not scanned. |
| Performance | 3 | Lean overall: the studio is lazy-loaded, transitions are colour/transform at 150ms, the audio meter writes to the DOM without React renders, no will-change. Gaps: the only blur in the studio is a full-viewport backdrop-filter over the live canvas (ui/Modal.tsx line 169); the go-live shimmer repaints forever (src/index.css lines 562-569); a one-second tick at the root of a 2,159-line component with 51 useState and no memoized children re-renders the whole studio while a channel reconnects (Estudio.tsx lines 1061-1066). Nothing was profiled. |
| Theming | 3 | Colour discipline is near perfect. Across the studio files and ui/: 0 hex, 0 rgb()/hsl()/oklch(), 0 bg-[#...], 0 text-white or text-black, 0 raw Tailwind palette classes, 0 literal shadow-[...] (4 uses, all shadow-[var(--shadow-*)]); 415 var(--token) references over 46 tokens. 52 arbitrary bracket values bypass tokens, none of them a colour: 13 are the max-[22.4rem] breakpoint, the rest geometry, plus one effect literal, backdrop-blur-[3px]. What keeps it from 4: 6 direct uses of primitives instead of roles, --tecla (a key fill) used as a border or divider 6 times, three disabled opacities (0.4, 0.45, 0.6), button sizes that differ from DESIGN.md, and no material tokens at all for blur or gradient, with island, card and selected recipes typed inline in 17 places. |
| Responsive Design | 3 | One tree from 320px to 1920px and at 200% zoom, with container queries and no horizontal scroll in any capture; the column divider has touch-action none, pointer capture, pointercancel and a keyboard path. Rough edges: the rail label sits 4px from its outline; a 22px-wide chooser next to the mute button between 640 and 1023px; 'Microfo…' truncated at 320px; the device row is left-aligned while the scene row is centred at 768px. Gestures were read in code, not exercised under touch. |
| Implementation Integrity | 2 | Verdict: coherent, but only partly product-specific. The behaviour rules are this product's own (carmine only with a channel on air, a sign and a word for every state, nothing fake on screen) and they are enforced by CI gates. The visual materials are not: the three effects are the Magic UI kit by the stylesheet's own label, depth is grey boxes nested inside a 1.6:1 range, one navy-plus-outline look marks everything selected, one icon-over-caption tile serves four jobs, and a notes feature wears a chat's icon and send button. The detector returned 0 because it could only regex the .tsx. |
| **Total** | **14/20** | |

Cognitive load: 3 of 8 checks fail (moderate).

- Chunking: the stage bar puts six scene tiles and five device tiles in one row, all the same size and shape, so eleven items read as one group (fim-1366-ao-vivo.png).
- Visual hierarchy: below the program everything has the same weight, the same tile, the same 12px label and the same navy selection for the on-air scene and the open tab; the blue preference switch competes with the blue primary (fim-1366-pessoas.png).
- Minimal choices: six scenes at the main decision point, and on a phone six scene tiles, four device tiles and five tabs (fifteen equal rounded rectangles) fill the first screen (fim-390.png, t5-320.png).

## Design specificity

**Design review.** Category-interchangeable. Cover the program monitor and the Portuguese labels and this is the stock dark dashboard: a near-black zinc ramp (the token file itself calls it "o sussurro frio de um zinco", index.css:13), three rounded-3xl islands with a 1px border floating on an 8px gutter, stock Lucide icons at default stroke for every tool and device, an iOS-blue switch, a segmented control in a well, a dashed "+ upload" box, chevron settings rows and kebab menus. One selection recipe (navy tint #223A66 plus a 1px #7FAAEC hairline) is reused for the on-air scene, the open tool tab, the open sub-tab, every segmented option and the corner picker, so the screen has a single accent gesture, which is exactly how a generated UI behaves. The two "effects" that were meant to add character are lifted from Magic UI by the design doc's own admission (DESIGN.md:337, "na linguagem da Magic UI"): the shine that sweeps "Entrar ao vivo" and the border beam on the frame. There is no material at all: a grep of src finds zero backdrop blur and zero gradients inside the studio apart from a 3px modal scrim, that shine and the one-lap beam, so depth is three flat ramp steps (n-3, n-10, n-14). What is authored is not visual: the Palco/Bastidor/Programa vocabulary, the glyph-plus-word status language, the hand-drawn scene partitions with head cut-outs (CenasETransicao.tsx:71-123), the tally rule and the mono timecode. The brand's own asset, an isoluminant blue-violet-pink gradient, is locked inside a 24px "discreet" logo and has no relation to the room around it. The pinned blur-and-gradient brief is therefore an opportunity rather than a risk, provided the glass has something real behind it: on this screen the only rich pixels are the program, so the honest version is a room lit by the stage, not translucent cards over flat black.

**Detector.** On source, `impeccable detect` returned nothing for the 19 studio files and `src/components/ui`, with and without the project's ignores. That is an undercount by its own notice: it reads `.tsx` by pattern only, and the rules that need a rendered page do not run. On the rendered studio (the test browser's DevTools port, six states at 1366 × 768 and 390 × 844) three rules fired:

| Rule | Where | What it saw |
| --- | --- | --- |
| `icon-tile-stack` | the collapsed People column, every desktop state | a 70 × 60 px icon tile above the heading "Palco" |
| `flat-type-hierarchy` | every desktop state | role sizes 14, 16 and 16 px; the largest step is 1.14 against a target of 1.25 |
| `nested-cards` | Personalizar | a bordered card inside a bordered card |

All three match what the reviewers found by hand. The detector's purple-gradient check is switched off for this project, because `DESIGN.md` declares the logo's violet. New gradients must be checked with `--no-config`.

## What works

- The language layer is genuinely authored: every state is a glyph plus a word, and failures are full sentences with the fix next to them (v4-queda1366.png: "A transmissão caiu às 17:55, depois de 0:23 no ar..." with "Entrar de novo" in the bar, the panel and the message row; d2-negado.png: "Permita no cadeado da barra de endereço"). Keep this intact through any reskin.
- The program is protected: one bar under it, sides that collapse, a measured 16:9 that takes whatever is left, messages in the label row so nothing moves the image, and nothing over the picture that would not go on air (MonitoresDoEstudio.tsx, medirAMesa). The layout the owner approved earns its approval.
- There are seeds of an identity already in the code: the scene partitions drawn on a 40x24 grid with a head cut out of the camera block (CenasETransicao.tsx:71-123), the rule that carmine belongs to the air, and Plex Mono for every running number. They are the only parts that could not be moved to another product.
- The invisible safety work is senior: text fields that hold a draft instead of publishing each keystroke in direct mode, arrow keys that move focus without putting a logo on air, a click lock when the people list reorders, and Encerrar as a different button from the one that went live.

## Priority issues

### 1. [P1] No material and no light

**What.** Page, island and card are three greys between 1.11:1 and 1.27:1 apart, each with a 1px border and 16px corners. Nothing at rest has depth, and floating layers do not either: an open menu is the same grey as the card under it (`m2-menu.png`). The large bands around the program are dead black.

**Why it matters.** This is the owner's complaint in one place. It is also why blur cannot simply be added: translucent panels over flat `#0B0B0D` refract nothing, which is the generic glass the brief has to avoid.

**Fix.** Give the room one light source, the stage. A dark, soft field behind the panels takes its colour from the show, so the panels can be glass with something true behind them. Name three materials (island, glass for what floats, smoke under dialogs) and bind a thickness, an edge and a shadow to each. Edges are lit from the side that faces the program.

**Suggested command.** `/impeccable shape, then a new visual world`

### 2. [P1] One "selected" look for four meanings, and the air is under-signalled

**What.** A navy fill (`#223A66`) with a 1px light-blue edge (`#7FAAEC`) marks the scene on the program, the open tool, the open sub-tab, the chosen segmented option, the chosen corner, a pinned note and the guides button. On air is a 2px ring and a 32px pill in the far corner. After a drop the red simply disappears, and the alert card is the amber used for a muted microphone (`v4-queda1366.png`).

**Why it matters.** The operator is looking at a lens in a dim room. The one distinction that must be instant, what the public sees now, is painted like navigation. The worst event is the calmest screen.

**Fix.** Three states with three looks. Open (where I am): a quiet marker, no blue. Chosen (the value of a setting): the blue tint. In the program (the public sees it): a lit key. Say the air with light: a steady glow from the frame while live, and a frame that changes shape, not only colour, when the live drops. Three alert tiers instead of two.

**Suggested command.** `/impeccable colorize`

### 3. [P1] One tile for everything, and cards inside cards

**What.** A glyph over a 12px label in a 60 to 68 px rounded cell appears 17 times around the program: 6 scenes, 5 devices, 4 tool tabs, Pessoas and Convidar. In the panels, each thing that goes on air is a bordered card with a title, a grey line, a "⋯" and a phone-style switch, inside the bordered island (`p2-Personalizar.png`).

**Why it matters.** Four kinds of thing share one silhouette, so the operator reads labels instead of recognising shapes. A switch that publishes a banner looks like a notification setting. Corte and Fusão, the product's signature moment, are two ordinary grey buttons (`t4-corte-1366.png`).

**Fix.** Four shapes for four jobs, in the positions already approved. Scenes become switcher keys with the diagram large. Devices become instruments where the live reading leads (a real level across the microphone key). Tool tabs become plain labels with a thin marker. Rows sit on the panel with no border, each led by a miniature of the thing itself, with a latching "No programa" key in place of the switch. Corte becomes the one physical key of the desk.

**Suggested command.** `/impeccable distill, /impeccable layout`

### 4. [P1] Borrowed palette, effects and icons

**What.** The neutrals are `#0B0B0D`, `#1B1B1E` and `#242327` (Tailwind zinc is `#09090B`, `#18181B`, `#27272A`); the action blue `#2E6BE6` sits next to blue-600. The block of effects in `src/index.css:553` is headed "da Magic UI": a sheen that crosses "Entrar ao vivo" every 3.2 s for as long as it shows, a light that laps the frame once on going live, and a dot that blinks in the "No ar" pill. Icons are Lucide at the default stroke, beside the one drawing set the studio made itself.

**Why it matters.** Hide the 24px logo and nothing on the screen says PwStreamer. The product's own moments (arming, going live, being live) look like a component library's demo.

**Fix.** Tint the ramp from the brand at the same luminance, step for step, so every measured contrast holds. Give the brand gradient one job: the launch key. Author the three moments from the product and remove the Magic UI classes from the studio. Draw the dozen studio glyphs in the manner of the scene diagrams.

**Suggested command.** `/impeccable colorize, /impeccable animate`

### 5. [P1] Craft defects that are felt, not named

**What.** The global focus rule (`src/index.css:512`) sets a 4px radius on whatever is focused and uses the selection blue, so a focused tile changes shape and looks half-selected. Only `.btn` answers a press; scene tiles, device tiles, tabs and the switch only fade colour. Radii are not concentric (eleven values). The dialog scrim (`ui/Modal.tsx:169`) dims and blurs the whole window, including the live picture.

**Why it matters.** These are the details that separate tuned from generated. The scrim is also the wrong precedent for a blur brief: it filters a 30 fps canvas on the machine that is encoding the live.

**Fix.** One line fixes the focus shape. One press recipe for every tile and tab, with the selected state applied on pointer down. Concentric radii from nesting tokens. Dim the chrome behind a dialog and leave the program uncovered.

**Suggested command.** `/impeccable polish`

![Personalizar: cards with switches](13-studio/p2-Personalizar.png)

## Personas

**Alex (power user)**

- Only three shortcut families exist (M, V, Alt+1-6). The cut desk, the pro mode, has no key for Corte or Fusão (CenasETransicao.tsx:53-58).
- Showing the offer is two clicks and roughly 900px of pointer travel at 1366: the Oferta tile opens the editor, then the switch is at the top of the right column.
- The cut-desk mode is hidden inside a menu whose trigger reads "720p" (BarraDoEstudio.tsx:195-199); the only other route is the bottom row of Preparar, then Ajuda.
- Shortcuts are taught through native title tooltips with a one-second delay; there is no on-key hint and no quick reference outside the Ajuda page.
- The shine on "Entrar ao vivo" loops forever and can only be stopped with the operating system's reduced-motion setting.

**Sam (accessibility)**

- Selected state is a 1px hairline plus a tint of about 1.5:1 against the island; in the cut desk the scene on the program is a 2px by 30px underline (CenasETransicao.tsx:183). Screen readers hear the state; low vision does not see it.
- Explanations exist only in title attributes, unreachable by keyboard or touch: what "Nomes no programa" does (PessoasNaChamada.tsx:252), the plan limit behind "2 de 3" (line 347), a truncated device name (ui/LinhaDeEstado.tsx:32), Corte against Fusão.
- No forced-colors or prefers-contrast handling: the on-air ring is a background and disappears in Windows high contrast (index.css:684-692).
- Focus changes the shape of rounded controls to 4px corners (index.css:512-516).
- At 200% zoom the fixed device dock covers the scene strip and a clipped selected tile peeks out between the picture and the dock (r2-z200.png).
- The microphone level is four 3px bars, 14px tall and hidden from assistive tech, with no text reading of the level.

**Marina, a creator selling a course in a 90-minute live, alone, in a dim room**

- With her eyes on the lens, "am I live" is a 2px line and a small pill in the far corner; when the live falls the room gets calmer, not louder (v4-queda1366.png).
- The offer, the reason for the live, is the last of eleven identical tiles and does not put the QR code on screen; she has to find a switch in another column.
- She opens Conversa expecting buyers' questions and finds her own notes (p2-Conversa.png).
- If Preparar was the last tool open, 366px of her 1366px laptop shows four green checks for the whole live (fim-1366-ao-vivo.png); nothing suggests switching to the offer or graphics once she is on air.
- All labels are 12px and nothing scales on a larger monitor; at arm's length the scene and device names are small (fim-1920.png).
- Recording looks almost the same on and off, so she cannot confirm at a glance that the replay is being captured.
- The live ends with a corner toast that disappears; there is no moment that tells her it went well and what was saved.

**The live as a journey.** Arrival in rehearsal is calm and competent but anonymous: nothing in the room says a show is about to start, and the only invitation is a borrowed shine on the button. Going live is the peak and it is short: one lap of light around the frame and a red pill, after which the room returns to the same grey as rehearsal with a 2px line, so the host alone for 90 minutes gets little continuing reassurance that picture and sound are leaving (a small green dot and four microphone bars). The mid-live interruptions are handled well and without panic: a guest arriving and a channel reconnecting each get one amber line with one action. The valley is the dropped live, and it is under-signalled: the red vanishes and the screen gets quieter, even though the sentence and the \"Entrar de novo\" button are exactly right. The end is the weakest beat by the peak-end rule: after the confirm dialog, a 90-minute live closes with a corner toast (\"Transmissão encerrada\", time on air and channel count) that dismisses itself, and the studio is back in rehearsal as if nothing happened. A persistent closing line in the message row, with the time on air, the channels reached and whether the recording downloaded, would be honest data the product already has.

![A dropped live](13-studio/v4-queda1366.png)

## Minor observations

- [P2] The one decorative effect is a borrowed, infinite shine on the primary button
- [P2] Stock parts everywhere except the scenes: icons, switch, type and status signs
- [P2] Recording is almost invisible
- [P2] The Oferta tile looks like a toggle and only opens an editor
- [P2] "Conversa" is a notes pad dressed as chat
- [P2] Raw engine text reaches the operator in English
- [P2] The cut desk's signature moment has no signature
- [P3] Keyboard focus flattens rounded controls to 4px corners
- [P2] No contrast or transparency fallbacks, and the tally ring is a background
- [P2] The design system document is three skins stacked on each other
- [P2] One look for everything selected: navy fill with a 1px light-blue outline
- [P2] One tile shape for four different jobs
- [P2] The on-air clock is the same size as a panel title
- [P2] Keyboard focus changes the shape of every control
- [P2] The studio's only blur is a full-viewport blur over live video
- [P2] The same dropped live carries two different signs
- [P2] The rail label sits 4px from its outline
- [P2] A 22px-wide chooser sits 1px from the mute button on tablets
- [P3] A one-second tick re-renders the whole studio while a channel reconnects
- [P3] Reduced motion is a global 0.01ms kill
- [P3] Rough edges at 320px and at 768px
- [P3] Token roles blur at the edges, and DESIGN.md disagrees with the CSS
- [P2] The pre-flight is a settings list: green check, label, grey value, chevron, hairline
- [P2] The top-right cluster is the SaaS header: mono dropdown, pill badge, status-dot button, primary button
- [P2] Toast, menu and dialog are the stock shadcn/Sonner/Radix components, and the toast is a second message system
- [P2] The two 'effects' are Magic UI's shimmer button and border beam
- [P2] Lucide at default 2px stroke everywhere, next to the one authored drawing set the studio has
- [P2] Everything is softly rounded between 9 and 16px; radius carries no meaning
- [P2] Flat type: almost everything is 12 or 14px medium, and scene names wrap raggedly
- [P2] Settings-page rhythm: heading, grey sentence, control, hairline, repeat; the interface narrates itself
- [P2] The audio level, a primary studio instrument, is four 3px bars beside the microphone icon
- [P3] Three stock leftovers: tinted callout card, dashed upload box, grey avatar circle
- [P2] Every container is the same zinc box: one grey step up, a 1px grey line, 16px corners
- [P2] An endless sheen on the main button, borrowed from a component library
- [P2] Two tile anatomies in the one bar under the programme
- [P2] Nested radii are not concentric, and there are eleven radius values
- [P2] The selected tool tab is boxed between two lines with 1px slits
- [P2] One role, several values: 'selected' drawn four ways, hover in five fills, card edges in three greys
- [P2] Status signs are font characters in some places and icons in others, and one outage carries three signs
- [P2] Small targets right next to live controls
- [P2] Motion tokens exist but the studio does not use them: five curves, wrong origin on flipped menus, no exits
- [P3] Type: off-scale button sizes, mixed numeral treatment, and almost everything at 12px in two greys
- [P3] Small misalignments that add up: switch thumb, top-bar heights, mirrored headers, disabled opacities

## Questions to consider

- If the program is the only source of light in this room, why does the interface have its own flat lighting instead of borrowing the stage's?
- The brand already owns a designed blue-violet-pink gradient that never leaves a 24px logo. What is the single place in the studio where it is allowed out?
- Should red mean "two places" or "everything the public can see right now"? The second is closer to what the rule was written to protect.
- When the live drops, should the room get quieter or should it be the loudest state the studio has?
- If someone saw one cropped photo of this screen, which control would tell them it is PwStreamer? Today the honest answer is the scene pictograms and nothing else.
- Does Preparar deserve a quarter of a laptop for the 90 minutes after preparation is finished, or should going live change what the right column offers first?
- Would a hand-drawn set of fourteen glyphs do more for uniqueness than any amount of blur?

Full report, with the blur and gradient limits and all 62 findings: `audit/13-STUDIO-DESIGN-AUDIT.md`.
