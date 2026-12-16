# PwStreamer redesign: step 7 re-audit

**Step 7 of [the redesign brief](05-PRODUCT-REDESIGN-BRIEF.md) · 16 December 2026 · after-half of the [Phase 1 baseline](06-BASELINE-REPORT.md)**

This report re-runs the baseline's states on the finished redesign and records what changed. For each of the baseline's 28 findings it says whether the redesign fixed it, and it lists new problems the redesign introduced. It also scores each surface against its baseline score and works through the brief's acceptance checklist. Nothing in the application changed for this audit.

The brief and the baseline report are still in open pull requests (#62 and #63), so the two links above work once those merge.

## What was tested, and on what

| | Baseline (14–15 Dec) | This re-audit (16 Dec) |
| --- | --- | --- |
| Source | `main` at [22f2677](https://github.com/davidlm24/Streming-App/commit/22f267748fe19ffcc940ea16a98dcafe49eb9798) | `claude/redesign-fase-6-landing` at [c08af11](https://github.com/davidlm24/Streming-App/commit/c08af11b34c09cecdb6116d9ccdce093d17ae345). It contains steps 3–6 (#67, #68, #69, #70) and the fixes in #64 and #65. None of them is merged into `main` yet, so this is what `main` will be once the stack merges. |
| Server | Dev server (`npm run dev`) on localhost | Same. Speed was measured on the production build (`npm run build`), served gzipped. |
| Browser | Chrome 158, headless | Same, one profile per account plus a fresh one for the guest |
| Viewports | 1280 × 720 and 390 × 844 | The six widths in the brief: 320, 390, 768, 1024, 1440 and 1920 px. Also 1280 × 720, and 640 × 360 as a stand-in for 200% zoom at 1280 px. |
| Devices | Fake camera from a generated video, fake microphone; denied; absent | Same, plus camera missing with a working microphone |
| Engine | Local engine, one channel to a local RTMP receiver, one to a closed port | Same. Also with the engine stopped. |
| Accounts | `dona@` read only, `outra@` for writes, `admin@` for the admin view | Same. `outra@` was seeded with three webinars (past, upcoming, undated) and three channels (planned YouTube, an extra Facebook, a second YouTube account switched off). For the live run its trial end moved to 31 December. All of it was restored afterwards: no webinars, no channels, trial end 30 October, test broadcasts deleted. |
| Not available | — | **Safari and Firefox are not installed on this machine**, so only Chromium was tested. No screen reader was run. Announcements were checked by reading the page's live regions instead. |

No capture shows a guest link, credential or personal detail. Guest links were masked before each capture. In the admin list, the two real accounts in the shared local database had their text replaced and their rows blurred.

## Automated checks

| Command | Result |
| --- | --- |
| `npm run verify` | Passes: lint, 51 client tests, CSS lint, 115 contrast pairs, design debt, icons, labels, CSP |
| `npm run ds:check` | Passes: tokens in sync with the design system |
| `npm run test:servidor` | 26 of 26 pass |
| `npm run test:motor` | 6 of 6 pass |
| `npm run build` | Passes: main script 520 kB (150 kB gzipped); studio, public sections and account pages load separately |

Regression coverage: [tests/cliente/destinos.test.ts](../tests/cliente/destinos.test.ts) covers the summary of planned versus actual channels in `src/lib/destinos.ts`: missing, extra, switched off, and two accounts on one platform. It also covers picking the next event in `src/lib/agenda.ts`: the earliest that hasn't passed, and a live that started recently. All of them pass on this branch.

## Baseline findings, before and after

Status: **fixed** (seen working in this pass), **partly fixed**, **open**, or **not rechecked**.

| # | Sev | Baseline finding | After | Evidence |
| --- | --- | --- | --- | --- |
| 1 | P0 | The go-live confirmation never compared ready channels with the webinar's plan | **Fixed.** The confirmation lists who receives the live, marks "Facebook · fora do plano", and says "Facebook não estava no plano e vai receber". When a channel was switched off while it was open, it said "Os canais mudaram enquanto esta janela estava aberta" and asked for a re-check. Cancel sent nothing: no broadcast was registered and the receiver got no data. | [estudio-confirmar-ao-vivo](09-reauditoria/estudio-confirmar-ao-vivo-1440x900.png), [estudio-confirmar-mudou](09-reauditoria/estudio-confirmar-mudou-1440x900.png) |
| 2 | P0 | The studio did not know the planned platforms | **Fixed.** The studio receives the webinar's plan; the confirmation and the dashboard agree. | same |
| 3 | P0 | Public pages said transmitting "ainda não está no ar"; Settings led with that sentence | **Partly fixed.** The landing now describes the live going to channels. **Signup still says** "O PwStreamer está em acesso antecipado: transmitir para os canais ainda não está no ar", which contradicts the landing a click earlier. Settings is now accurate: the sentence is about OBS ingest, which really isn't available. It still opens the page, though. | [site-criar-conta](09-reauditoria/site-criar-conta-1280x720.png), [configuracoes](09-reauditoria/configuracoes-1440x900.png), [AuthAndPricing.tsx:350](../src/components/AuthAndPricing.tsx) |
| 4 | P0 | Production metadata advertised features that don't exist | **Open until deploy.** `index.html` on the branch is accurate. Production still serves "Studio - PwStreamer" and the old description. Its engine (`pwstreamer-motor.fly.dev/saude`) did not answer. | `curl` of the deployed site, 16 Dec |
| 5 | P1 | The next-event slot showed a past event | **Fixed.** Next live is 18 December; 10 November is under "Anterior", the undated one under "sem data". Rescheduling in the database while the dashboard was open showed the new date within 5 s. | [painel-populado-sem-plano](09-reauditoria/painel-populado-sem-plano-1440x900.png) |
| 6 | P1 | The dashboard did not flag an extra channel | **Fixed.** "Quem recebe esta live" lists Facebook as "fora do plano". A second YouTube account appears as its own channel. | same, [canais](09-reauditoria/canais-1440x900.png) |
| 7 | P1 | At 390 px the hero was a tiny dashboard screenshot | **Fixed.** The hero is a headline and a working studio demo; text is full size. | [site-inicio-390x844](09-reauditoria/site-inicio-390x844.png) |
| 8 | P1 | Hover hotspots and a hover instruction | **Fixed.** Removed with the new hero. | same |
| 9 | P1 | Header lacked Produto, Recursos, Planos and a phone menu | **Fixed.** Desktop shows all three; the phone menu lists Produto, Recursos, Planos and Entrar. | [site-menu-390x844](09-reauditoria/site-menu-390x844.png) |
| 10 | P1 | Nine tools in one rail | **Fixed.** Five groups: Preparar, Pessoas, Apresentar, Personalizar, Conversa; QR offer under Personalizar. | [estudio-sem-plano](09-reauditoria/estudio-sem-plano-1440x900.png), [estudio-oferta-qr](09-reauditoria/estudio-oferta-qr-1280x720.png) |
| 11 | P2 | With the auth service down, the error blamed the visitor's internet | **Open.** Same message: "Sem conexão agora. Confira a internet e tente de novo." | [site-entrar-servico-fora](09-reauditoria/site-entrar-servico-fora-1280x720.png) |
| 12 | P2 | Unknown paths render the homepage | **Open.** `/pagina-que-nao-existe` shows the homepage. | [site-rota-inexistente](09-reauditoria/site-rota-inexistente-1280x720.png) |
| 13 | P2 | Google-only sign-in not mentioned before the button | **Fixed on sign-in:** "Com a conta Google do seu cadastro." Signup has "Criar conta com Google" on the button itself. | [site-entrar](09-reauditoria/site-entrar-1280x720.png) |
| 14 | P2 | Leaving the studio while recording gave no confirmation and no message | **Partly fixed.** Leaving still stops the recording without asking. The dashboard now shows "Gravação pronta · O download de … começou" with "Baixar de novo". | [painel-depois-de-gravar](09-reauditoria/painel-depois-de-gravar-1440x900.png) |
| 15 | P0 | An expired trial was told it was ready | **Fixed.** Dashboard: "Sua conta está sem um plano ativo … Ver planos". Studio: "Entrar ao vivo" disabled with the reason. The plan page still has no way to subscribe ("A assinatura abre em breve"), which is a product gap, not a display bug. | [painel-populado-sem-plano](09-reauditoria/painel-populado-sem-plano-1440x900.png), [estudio-sem-plano](09-reauditoria/estudio-sem-plano-1440x900.png), [plano](09-reauditoria/plano-1440x900-full.png) |
| 16 | P1 | "Nenhuma live agendada" while loading or after a failed load | **Fixed.** "Carregando seus webinars…", then "Não deu para carregar seus webinars" with "Tentar de novo". | [painel-carregando](09-reauditoria/painel-carregando-1440x900.png), [painel-falhou-sem-copia](09-reauditoria/painel-falhou-sem-copia-1440x900.png) |
| 17 | P2 | A saved copy shown as current | **Fixed.** "Sem resposta do servidor: esta é a lista salva neste aparelho, e pode estar desatualizada." | [painel-copia-antiga](09-reauditoria/painel-copia-antiga-1440x900.png) |
| 18 | P1 | "Câmera e microfone liberados" with no devices | **Fixed.** No devices: "Nenhuma câmera nem microfone encontrados neste aparelho". No camera but a microphone: "Sem ela, o programa mostra só o seu nome." Denied: "Câmera ou microfone bloqueados." | [painel-sem-aparelhos](09-reauditoria/painel-sem-aparelhos-1440x900.png), [estudio-so-microfone](09-reauditoria/estudio-so-microfone-1280x720.png) |
| 19 | P1 | A failing channel stayed "conectando" for ever; the counter opened the connect form | **Fixed.** The counter opens "Canais desta live". The closed-port channel went "sem resposta" at about 14 s, with the reason, then "caiu" with "Tentar de novo". "Ao vivo" appeared only once YouTube was receiving. | [estudio-no-ar-canais](09-reauditoria/estudio-no-ar-canais-1440x900.png), [estudio-no-ar-canal-caiu](09-reauditoria/estudio-no-ar-canal-caiu-1440x900.png) |
| 20 | P1 | The guest never knew whether they were on air; no rejoin button | **Fixed.** "Bastidor", then "No programa, fora do ar", then "No ar · O público está vendo e ouvindo você agora". After leaving there is a "Voltar para a sala" button. | [sala-convidado-bastidor](09-reauditoria/sala-convidado-bastidor-1280x800.png), [sala-convidado-no-palco-fora-do-ar](09-reauditoria/sala-convidado-no-palco-fora-do-ar-1280x800.png), [sala-convidado-no-ar](09-reauditoria/sala-convidado-no-ar-1280x800.png), [sala-convidado-saiu](09-reauditoria/sala-convidado-saiu-1280x800.png) |
| 21 | P1 | An on-stage guest left silently | **Fixed.** "Ana saiu da sala · Estava no programa, ao vivo. O programa voltou para a sua câmera." The Pessoas panel keeps "Ana saiu às 21:49". | [estudio-convidado-saiu](09-reauditoria/estudio-convidado-saiu-1440x900.png) |
| 22 | P2 | "Ver" next to Canais opened the connect form, not a review | **Open.** In Preparar, "Ver" still opens the connect-a-channel form at Instagram. The dashboard and the confirmation do have "Revisar canais". | [estudio-ver-canais](09-reauditoria/estudio-ver-canais-1440x900.png) |
| 23 | P2 | Reagendar opened the same dialog as Editar; Webinars mixed past, upcoming and undated | **Partly fixed.** Webinars now groups "Próximos", "Sem data confirmada" and "Anteriores". Reagendar still opens "Editar webinar", though focus does go to the first field and returns to "Reagendar" on Escape. | [webinars](09-reauditoria/webinars-1440x900.png), [reagendar](09-reauditoria/reagendar-1440x900.png) |
| 24 | P2 | The empty dashboard had no scheduling button | **Fixed.** "Agendar webinar" and "Abrir o estúdio" in the empty state. | [painel-vazio](09-reauditoria/painel-vazio-1440x900.png) |
| 25 | P2 | The blocked-cut reason was clipped | **Fixed differently.** Corte and Fusão are disabled, and the preview tile says "Nenhuma tela compartilhada." The full sentence survives only in a one-line element that is clipped, but the cause is readable on screen. | [estudio-corte-sem-tela](09-reauditoria/estudio-corte-sem-tela-1280x720.png) |
| 26 | P2 | Phone studio: "Sair do estúdio" cut off; no reason for no go-live | **Partly fixed.** The top bar fits. With an active plan the phone studio still says only "Ensaio local · nada está sendo transmitido", with no word that going live needs a computer. | [estudio-390x844](09-reauditoria/estudio-390x844.png) |
| 27 | P2 | No end summary; an empty band in confirmation dialogs | **Partly fixed.** Ending shows a toast summary, for example "Transmissão encerrada · 1:26 no ar em 1 canal". This pass first missed it because it read the toasts after they had gone. "Encerrar a transmissão?" still has an empty band between text and buttons, and its accessible text repeats the sentence. | [estudio-encerrar-confirmar](09-reauditoria/estudio-encerrar-confirmar-1440x900.png), [estudio-transmissao-encerrada](09-reauditoria/estudio-transmissao-encerrada-1440x900.png) |
| 28 | P2 | Focus lost on entering and leaving the studio; no skip links | **Open.** Entering by Enter and leaving both leave focus on `<body>`. No skip link on the site, dashboard or studio. Dialogs still trap and return focus. | keyboard run |

**Totals:** of the 28 findings, **18 are fixed, 6 partly fixed and 4 open**. All five P0s are either fixed or, in the case of findings 3 and 4, reduced to one leftover each: signup copy (3), and a production redeploy (4).

## New findings

| # | Sev | Surface | Finding | Evidence | Effort | Action |
| --- | --- | --- | --- | --- | --- | --- |
| 29 | P2 | Dashboard, phone | At 390 px the page scrolls sideways (410 px wide). The dashboard's three-column grid (`grid lg:grid-cols-3`) has no column minimum on phones, so its one column grows to its widest content (394 px). | [painel-populado-390x844](09-reauditoria/painel-populado-390x844.png), [Dashboard.tsx:181](../src/components/Dashboard.tsx) | S | Give the grid `grid-cols-1` (a `minmax(0, 1fr)` column) below `lg`. |
| 30 | P2 | Public site, 320 px | At 320 px the page scrolls sideways (342 px). The header row (logo, "Criar conta", menu button) doesn't fit. | [site-inicio-320x640](09-reauditoria/site-inicio-320x640.png) | S | Shrink or hide the logo's sub-label below 360 px, or move "Criar conta" into the menu. |
| 31 | P2 | Studio, engine unreachable | With the engine down, "Entrar ao vivo" registers a broadcast, the engine connection fails, and the studio returns to "Fora do ar". The only message is a toast that disappears after about 6 s ("Não deu para chegar ao servidor de transmissão"). Preparar keeps saying "Transmissão: Pronta". The server's availability check reads configuration, not whether the engine answers. | [estudio-motor-fora](09-reauditoria/estudio-motor-fora-1440x900.png), [Estudio.tsx:1077](../src/components/Estudio.tsx) | S | Keep the failure on screen until dismissed, and mark Transmissão as unavailable after a failed connection. |
| 32 | P1 | Signup vs landing | The landing (step 6) promises the live goes to channels; signup, one click later, says it is "ainda não está no ar". This is the leftover of finding 3, raised to its own line because the redesign made the contradiction sharper. | [site-criar-conta](09-reauditoria/site-criar-conta-1280x720.png) | S | Use one availability sentence for both, driven by the same check as the studio's readiness. |

No new console errors on any surface tested.

## Scores, before and after

1 blocks the task, 3 needs workarounds, 5 is clear and reliable across tested states. "—" means not measured. Accessibility is keyboard plus a computed contrast scan (every visible text element against the colour behind it) and the page's live regions. No screen reader was run.

| Surface | Hierarchy | Discoverability | Task completion | Recovery | Accessibility | Responsive | Performance |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Public home | 4 → **5** | 3 → **4** | 4 → **4** | — | — → **4** | 3 → **4** | 4 → **4** |
| Sign-in and signup | 4 → 4 | 4 → 4 | — | 2 → 2 | — | 4 → 4 | — |
| Dashboard | 4 → **5** | 3 → **4** | 3 → **4** | 2 → **4** | 3 → 3 | 4 → **3** | 4 → 4 |
| Webinars and scheduling | 4 → 4 | 4 → 4 | 3 → **4** | 4 → 4 | 4 → 4 | 4 → 4 | — |
| Channels | 4 → 4 | 4 → 4 | 4 → 4 | 4 → 4 | 4 → 4 | 4 → 4 | — |
| Studio: setup and devices | 4 → 4 | 4 → 4 | 3 → **4** | 4 → 4 | 3 → 3 | 2 → **3** | 4 → 4 |
| Studio: production tools | 3 → **4** | 3 → **4** | 4 → 4 | 4 → 4 | 3 → 3 | — | — |
| Guest room and host room controls | 4 → **5** | 4 → 4 | 4 → 4 | 2 → **4** | — | 4 → 4 | — |
| Local recording | 4 → 4 | 4 → 4 | 4 → 4 | 3 → 3 | — | — | — |
| Transmission (engine configured) | 3 → **4** | 3 → **4** | 3 → **4** | 2 → **3** | — | 2 → 2 | — |
| Settings, account and plan | 3 → 3 | 4 → 4 | 2 → 2 | — | 4 → 4 | 4 → 4 | — |
| Admin (read only) | 4 → 4 | 4 → 4 | 4 → 4 | — | — | — | — |

Score notes:
- **Dashboard, responsive (4 → 3):** finding 29.
- **Dashboard, accessibility (3):** no skip link (finding 28).
- **Transmission, recovery (3):** finding 31.
- **Transmission, responsive (2):** the phone studio still can't go live and doesn't say why (finding 26).
- **Settings, task completion (2):** there is still no way to buy a plan.
- **Public home, accessibility (4):**
  - **What passes:** the hero demo works fully by keyboard, announces "Demonstração: ao vivo no YouTube.", and turns every animation off under reduced motion. The contrast scan found no failing text; the gradient logo was the only hit, a false positive for clipped-gradient text.
  - **What's missing:** a skip link.

## Lab metrics

Production build served gzipped. Slow-phone profile: 390 × 844, 1.6 Mbps, 150 ms latency, CPU slowed 4×, no cache. Three runs each. No field data exists, so these are lab figures only.

| Measure | `main` (step 6 run, quiet machine) | Redesign (step 6 run, quiet machine) | Redesign (this run, busy machine) | Target |
| --- | --- | --- | --- | --- |
| LCP | 3.3–3.4 s (image) | 2.5–2.7 s (headline) | 2.9–3.5 s (headline) | ≤ 2.5 s |
| CLS | 0.11 | 0.04–0.07 | 0.067 | ≤ 0.1 |
| Slowest tap in the hero demo (Event Timing, proxy for INP) | — | — | 160–192 ms | ≤ 200 ms |
| Main script, gzipped | 236 kB | 150 kB | 150 kB | — |

This run had Docker, the dev server, the engine and the test browsers running on the same machine. A first set of runs was noisier still (LCP up to 10 s, one tap at 1 s while the page was still loading) and was discarded. The fair comparison is the step 6 pair: the redesign loads about 0.7 s faster than `main` and meets CLS. It reaches the LCP target only on a quiet machine. The tap figure is a lab proxy, not field INP.

## Brief acceptance checklist

| Item | Status |
| --- | --- |
| 320, 390, 768, 1024, 1440, 1920 px; Chromium, Safari, Firefox | **Partly.** All six widths in Chromium; overflow at 320 px (finding 30) and on the 390 px dashboard (finding 29). Safari and Firefox not installed. |
| WCAG 2.2 AA contrast, labels, keyboard, focus restoration, announcements, zoom, reduced motion; film without sound or video | **Partly.** Contrast scan clean; tokens pass in CI. Keyboard and dialog focus restoration work; studio entry and exit lose focus (28). Live regions announce the demo and studio states. 200% zoom (640 × 360) has no overflow. Reduced motion verified. No screen reader. The film isn't recorded yet. |
| Empty and populated accounts, failed reads, stale data, past-only, legacy dates, time zone, midnight rollover, rescheduling while open | **Mostly.** All tested except midnight rollover. The time zone is named ("horário de Brasília" with São Paulo set). The dashboard refreshes every minute and on tab return; that refresh was not watched across midnight. |
| YouTube-only plan with Facebook enabled, missing credentials, disabled planned destination, two accounts on one platform, change during confirmation, cancel sends nothing, accepted = final review | **Yes**, except that two accounts were only seen with the second switched off, because the trial plan's limit is 2 channels. |
| Denied and absent devices, mic-only, missing screen, screen ending, PDF/clip replacement, guest arrival and departure, QR editing, both switching modes, panel navigation never interrupts capture | **Partly.** Tested: devices, mic-only, missing screen in cut mode, guest arrival and departure, QR panel, both modes. Step 5 confirmed that panel navigation keeps recording, the guest and the live running. Not tested in this pass: screen ending (couldn't be triggered reliably headless) and PDF/clip replacement. |
| Local recording with and without sound, download recovery, unavailable engine, connecting, partial failure, reconnect, complete failure, confirmed exit | **Partly.** Recording, download toast with "Baixar de novo", engine down (finding 31), connecting, partial failure, given-up channel with retry, confirmed end. Not tested: recording without sound, real platform ingest, host network drop. |
| Page loading and studio responsiveness vs baseline; LCP, INP, CLS | **Partly.** See the lab metrics. No field data. |
| `verify`, `ds:check`, `build`, `test:servidor`, `test:motor`; targeted regression coverage | **Yes**, all pass; event selection and destination mismatch have tests. |

## Captures

All in [09-reauditoria/](09-reauditoria/), named by surface and viewport. Files ending `-full` are the whole page.

| Files | What they show |
| --- | --- |
| `site-inicio-*`, `site-menu-*`, `site-demo-teclado-no-ar-*` | Landing at every width, phone menu, hero demo live after a keyboard-only run |
| `site-entrar-*`, `site-criar-conta-*`, `site-rota-inexistente-*`, `site-sala-link-invalido-*` | Sign-in, its error with the auth service down, signup, unknown route, guest room with a bad link |
| `painel-vazio-*`, `-populado-*`, `-claro-*`, `-carregando-*`, `-falhou-sem-copia-*`, `-copia-antiga-*`, `-sem-aparelhos-*`, `-pronto-*`, `-depois-de-gravar-*` | Dashboard states, dark and light, phone |
| `webinars-*`, `reagendar-*`, `canais-*`, `configuracoes-*`, `plano-*`, `admin-*` | Account pages (admin rows of real accounts replaced and blurred) |
| `estudio-sem-plano-*`, `-aparelhos-negados-*`, `-sem-aparelhos-*`, `-so-microfone-*`, `-corte-sem-tela-*`, `-oferta-qr-*`, `-ver-canais-*`, `-390x844` | Studio setup, devices, tools, phone |
| `estudio-confirmar-*`, `-no-ar-*`, `-convidado-saiu-*`, `-encerrar-confirmar-*`, `-transmissao-encerrada-*`, `-motor-fora-*` | Transmission with the real engine and with it stopped |
| `sala-convidado-*` | Guest backstage, on stage off air, on air, after leaving (links masked) |

## Next

**Update, same day:** #72 fixes findings 3/32, 11, 12, 14, 22, 26, 27, 28, 29, 30 and 31, checked in the running app. Finding 4 still needs a production deploy.

1. **Before shipping the stack:**
   - Fix the signup sentence (32): it contradicts the new landing.
   - Deploy and check the production engine. Deploy `motor/` before the app (#65 needs it), then redeploy the app so production stops advertising removed features (4).
2. **Small fixes worth a follow-up PR:**
   - The two overflows (29, 30).
   - Keep the engine failure on screen (31).
   - The studio's "Ver" for channels (22).
   - The confirmation dialog's empty band (27).
   - Focus and skip links (28).
   - The auth-down message (11).
   - A not-found view (12).
   - A leave-while-recording confirmation (14).
   - The phone studio's go-live explanation (26).
3. **Still to test:**
   - Safari and Firefox, and a screen reader.
   - The film, once recorded.
   - Midnight rollover.
   - Screen ending and PDF/clip replacement.
   - Recording without sound.
   - Real platform ingest.
