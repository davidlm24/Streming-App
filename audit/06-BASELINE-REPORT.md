# PwStreamer redesign — Phase 1 baseline

**Step 1 of [the redesign brief](05-PRODUCT-REDESIGN-BRIEF.md) · 14–15 December 2026 · complete: signed-out surfaces (first pass), signed-in surfaces, devices, guest room, recording and transmission (second pass)**

This is the "before" half of the before/after report the brief asks for. It records what the product does today, rechecks the brief's findings against the running app, and lists what is still untested. Nothing in the application changed. The "after" column fills in at step 7.

## What was tested, and on what

| | First pass (14 Dec) | Second pass (15 Dec) |
| --- | --- | --- |
| Source | `main` at [22f2677](https://github.com/davidlm24/Streming-App/commit/22f267748fe19ffcc940ea16a98dcafe49eb9798), the brief's baseline | Same commit, dev server (`npm run dev`, Vite unbundled) on localhost |
| Deployment | [streming-app-five.vercel.app](https://streming-app-five.vercel.app/), bundle `assets/index-BoY0mv1q.js`. It is **older than `main`**: its `<title>` is "Studio - PwStreamer" and its meta description is the one `fe9bfe1` (PR #59) replaced. The exact deployed commit is not recorded anywhere this audit could read. | Not revisited |
| Browser | Google Chrome 158.0.8127.108, headless, fresh profile per run, on Windows 11 | Same, one profile per account plus one fresh profile for the guest |
| Viewports | 1280 × 720 and 390 × 844 (mobile emulation with touch), device scale factor 1 | Same |
| Devices | Not exercised | **Working:** fake microphone and a fake camera fed by a generated 640 × 360 test video (Chrome's built-in fake camera ended its track after about 3 s in this Chrome, an environment problem, not the app's). **Denied:** permission refused for camera and microphone. **Absent:** a fixture that reports no camera or microphone (`NotFoundError`). Screen sharing used Chrome's fake screen. |
| Transmission engine | Not configured | **Both states.** Unconfigured first. Then the real engine (`npm run motor:dev`) on localhost with a throwaway secret, one channel pointed at a local ffmpeg RTMP receiver and one at a closed port. The receiver got 1280 × 720 H.264 + AAC, so delivery is confirmed end to end for the working channel. |
| Local database | **Unavailable.** Windows reserved TCP 55272–55371, which covers the local Supabase ports. | Available after `net stop winnat` / `net start winnat` and a Docker restart. |
| Accounts | — | `dona@example.test` read only (one webinar from October), `outra@example.test` for every write (started empty), `admin@example.test` for the admin view. `outra`'s trial had ended on 30 October; to exercise a real broadcast its trial end was moved to 31 December for the test and then restored. Its webinars, channels, banner, script, clip and broadcast sessions were removed afterwards. |

No capture contains a guest link, credential or personal detail. Guest links are masked in the page before each capture. The admin list includes two real accounts from the shared local database; their rows are blurred and their text replaced. The only addresses and keys typed were `@example.test` accounts and made-up stream keys on localhost.

## Findings

Severity follows the brief: P0 misleads or blocks the host's broadcast, P1 makes a task hard or unreliable, P2 is friction. Status: **observed** (seen in a capture or a scripted check), **confirmed in code** (read on `main`, not exercised), **partly confirmed** (the brief's claim needs a correction), **unverified** (not reached).

| # | Sev | Surface | Finding | Evidence | Status | Effort | Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | P0 | Studio | The go-live confirmation names every ready channel ("O programa começa a ir para Facebook e YouTube") but never compares them with the platforms the webinar was scheduled for. The webinar was planned for YouTube only; Facebook is an extra and nothing says so. | [local-estudio-confirmar-ao-vivo-1280x720.png](06-baseline/local-estudio-confirmar-ao-vivo-1280x720.png), [Estudio.tsx:930-945](../src/components/Estudio.tsx), [transmissao.ts:33](../src/lib/transmissao.ts) | observed | M | Shared destination summary (brief §4): planned vs actual, extras and omissions in words, re-review if the set changes. |
| 2 | P0 | Studio | The studio receives only `{ id, title }` of the webinar, so it cannot know the planned platforms. With the planned YouTube switched off and only Facebook on, the readiness panel says "Canais ✓ O canal ligado está pronto" and the top bar "1 de 1 pronto". | [local-estudio-direto-1280x720.png](06-baseline/local-estudio-direto-1280x720.png), [Estudio.tsx:112](../src/components/Estudio.tsx), [App.tsx:493](../src/App.tsx) | observed | S | Pass the planned channel names, or derive the webinar by ID from the subscribed list. |
| 3 | P0 | Public site, signup, Settings | Both public pages say transmitting "ainda não está no ar", while the signed-in app transmits when the engine is configured (see the second pass). Settings opens with the same sentence as its **first** section, "OBS, vMix e RTMP externo". | [prod-home-1280x720.png](06-baseline/prod-home-1280x720.png), [local-criar-conta-1280x720.png](06-baseline/local-criar-conta-1280x720.png), [local-configuracoes-1280x720.png](06-baseline/local-configuracoes-1280x720.png), [InicioPublico.tsx:150](../src/components/InicioPublico.tsx) | observed | S | One source for availability wording; distinguish supported, configured and confirmed delivery. Lead Settings with working controls. |
| 4 | P0 | Deployment | Production metadata advertises "páginas públicas de inscrição com sala de espectador, enquetes, chat … painel técnico de monitoramento de servidores", none of which exists. `main` already fixed this; production was not redeployed. | `curl` of the deployed `index.html` vs [index.html](../index.html) | observed | S | Redeploy `main`, then record the deployed commit (e.g. in `/api/health`) so audits can tell revisions apart. |
| 5 | P1 | Dashboard | The next-event slot shows a past event. `outra` had a webinar on 10 November (past), one on 18 December and one undated; the dashboard led with 10 November and "Entrar no estúdio". `dona`'s only event, 15 October, also shows as next. | [local-painel-populado-1280x720.png](06-baseline/local-painel-populado-1280x720.png), [WebinarLista.tsx:25-28](../src/components/WebinarLista.tsx), [Dashboard.tsx:51-52](../src/components/Dashboard.tsx) | observed | S | Earliest upcoming valid date; past and free-text events in their own groups (brief §4). |
| 6 | P1 | Dashboard | The channel line flags a planned platform that is **switched off** ("YouTube desligado"), so the brief's "missing destination" gap is half closed. It does not flag an **extra**: a YouTube-only webinar with Facebook also on reads "2 de 2 prontos · Facebook ✓ YouTube ✓". Matching uses the first channel per platform, so two accounts on one platform collapse to one (code). | [local-painel-canal-extra-1280x720.png](06-baseline/local-painel-canal-extra-1280x720.png), [local-painel-canal-planejado-desligado-1280x720.png](06-baseline/local-painel-canal-planejado-desligado-1280x720.png), [Dashboard.tsx:255-263](../src/components/Dashboard.tsx) | observed | M | Reuse this logic for the shared summary; match per account, add extras. |
| 7 | P1 | Public site | At 390 px the hero is a scaled-down dashboard whose text is a few pixels tall. | [prod-home-390x844-full.png](06-baseline/prod-home-390x844-full.png) | observed | M | Readable studio poster and film (brief §3). |
| 8 | P1 | Public site | The brief says the phone still asks the visitor to hover. **Not on a touch phone**: the sentence is `hidden pointer-fine:inline`, so it only shows with a mouse, including a narrow desktop window. The hover-driven hotspots remain on desktop. | [InicioPublico.tsx:98](../src/components/InicioPublico.tsx), [prod-home-1280x720.png](06-baseline/prod-home-1280x720.png) | partly confirmed | S | Remove the hotspots and the instruction with the new hero. |
| 9 | P1 | Public site | Header has only Planos, Entrar and Criar conta; Planos is hidden below `sm`, and there is no mobile menu. The brief wants Produto, Recursos and Planos on both. (The signed-in header does have a mobile menu.) | [PublicHeader.tsx:24,41](../src/components/PublicHeader.tsx), [prod-home-390x844.png](06-baseline/prod-home-390x844.png), [local-menu-mobile-390x844.png](06-baseline/local-menu-mobile-390x844.png) | observed | S | Sticky header with the three destinations and a compact mobile menu. |
| 10 | P1 | Studio | Nine tools in one rail: Preparar, Chat, Sala, Gráficos, Roteiro, QR code, Mídia, Câmera, Áudio. The QR offer and the presentation live in different tools. | [local-estudio-direto-1280x720.png](06-baseline/local-estudio-direto-1280x720.png), [PainelDoEstudio.tsx:10-18](../src/components/PainelDoEstudio.tsx) | observed | L | Five task groups, QR shortcut into Personalizar (brief §5). |
| 11 | P2 | Sign-in | With the auth service unreachable, the error blames the visitor's connection: "Sem conexão agora. Confira a internet e tente de novo." The page itself loaded, so the visitor's internet is fine. | [local-entrar-google-sem-banco-390x844.png](06-baseline/local-entrar-google-sem-banco-390x844.png) | observed (local) | S | Say the service did not answer and offer retry; keep "check your internet" for real offline (`navigator.onLine`). |
| 12 | P2 | Routing | Any unknown path renders the homepage with HTTP 200; there is no not-found state. Signed in, `/admin` for a non-admin silently shows the dashboard (by design). | `/pagina-que-nao-existe` on localhost | observed (local) | S | A not-found view with a way home. Check what Vercel's rewrite returns in production. |
| 13 | P2 | Sign-in, signup | Production sign-in and signup are Google only. The e-mail form exists only in development. The public copy and FAQ should say so before a visitor reaches the button. | [local-entrar-1280x720.png](06-baseline/local-entrar-1280x720.png), [AuthAndPricing.tsx:280](../src/components/AuthAndPricing.tsx) | observed | S | Mention "com sua conta Google" near the primary action. |
| 14 | P2 | Studio | **Partly handled.** The Mídia tool already says the PDF "abre só neste navegador … fecha com o estúdio", and a finished recording says "O download de … começou" with **Baixar de novo**. The gap is leaving: closing the studio while recording stops and downloads the file with no confirmation and no message on the dashboard (the file did arrive). | [local-estudio-midia-1280x720.png](06-baseline/local-estudio-midia-1280x720.png), [local-estudio-gravacao-terminada-1280x720.png](06-baseline/local-estudio-gravacao-terminada-1280x720.png), [local-estudio-sair-gravando-1280x720.png](06-baseline/local-estudio-sair-gravando-1280x720.png), [Estudio.tsx:1096-1111](../src/components/Estudio.tsx) | partly confirmed | S | Confirm before leaving a recording, and say on the dashboard that the file was saved. |
| 15 | P0 | Dashboard, studio, plan | An account whose trial has ended is told it is ready. The dashboard said "Pronto para entrar ao vivo em 2 canais", the studio "Transmissão: Pronta", and the confirmation dialog opened. Only after confirming does the server refuse (403), in a toast that disappears within about 7 s: "Sua conta está sem um plano ativo para entrar ao vivo". The only hint beforehand is "Teste encerrado · ver planos" in the header, and the plan page offers no way to subscribe ("A assinatura abre em breve … nenhuma cobrança é feita"). | [local-painel-motor-configurado-1280x720.png](06-baseline/local-painel-motor-configurado-1280x720.png), [local-estudio-ao-vivo-sem-plano-1280x720.png](06-baseline/local-estudio-ao-vivo-sem-plano-1280x720.png), [local-plano-teste-ativo-1280x720.png](06-baseline/local-plano-teste-ativo-1280x720.png), [server.ts:457-459](../server.ts), [Dashboard.tsx:211](../src/components/Dashboard.tsx) | observed | S | Readiness checks the plan as well as the channels and engine; say "Seu teste acabou" with the plan action before the confirmation, and keep rehearsal and recording available. |
| 16 | P1 | Dashboard | While the webinars request is still loading, and after it fails, the dashboard says **"Nenhuma live agendada"** to an account that has three webinars. A fixed 2-second timer marks the data as loaded, and a failed request is only logged to the console, with no message or retry. | [local-painel-carregando-1280x720.png](06-baseline/local-painel-carregando-1280x720.png), [local-painel-falhou-sem-copia-1280x720.png](06-baseline/local-painel-falhou-sem-copia-1280x720.png), [App.tsx:506](../src/App.tsx), [dadosDaConta.ts:433-436](../src/lib/dadosDaConta.ts) | observed | S | Loaded means the request answered. On failure say the list did not load, offer retry, and never show the empty state. |
| 17 | P2 | Dashboard | When the request fails but the browser has a copy from an earlier visit, the copy is shown as current, with no sign it may be out of date. | [local-painel-copia-sem-aviso-1280x720.png](06-baseline/local-painel-copia-sem-aviso-1280x720.png), [dadosDaConta.ts:420-424](../src/lib/dadosDaConta.ts) | observed | S | Mark the copy ("salvo neste aparelho às …") until the server answers. |
| 18 | P1 | Dashboard | With no camera or microphone connected, the dashboard says "Câmera e microfone liberados neste navegador". It checks the permission, not the devices. The studio then says "Nenhuma câmera encontrada neste aparelho". | [local-painel-aparelhos-semaparelho-1280x720.png](06-baseline/local-painel-aparelhos-semaparelho-1280x720.png), [local-estudio-aparelhos-semaparelho-1280x720.png](06-baseline/local-estudio-aparelhos-semaparelho-1280x720.png), [Dashboard.tsx:200](../src/components/Dashboard.tsx) | observed | S | Say what was checked ("permissão dada") and leave device presence to the studio, or check `enumerateDevices`. |
| 19 | P1 | Studio, live | A channel that cannot connect stays "conectando", then "religando", for as long as the broadcast runs (30 s+ observed), with no reason and no action. The live counter "1 de 2 canais no ar" opens the **connect-a-channel form**, where the failing YouTube reads "✓ Pronto". | [local-estudio-no-ar-falha-parcial-1280x720.png](06-baseline/local-estudio-no-ar-falha-parcial-1280x720.png), [local-estudio-no-ar-detalhe-canais-1280x720.png](06-baseline/local-estudio-no-ar-detalhe-canais-1280x720.png) | observed | M | A live channel list with each channel's real state, the reason after a timeout and "tentar de novo / tirar da live". |
| 20 | P1 | Guest room | The guest is never told whether they are backstage or on air: the room looks the same before and after the host's "Pôr no palco". Only the host sees "Na conversa, fora do ar" / "No palco". After leaving, the guest is told to "entrar de novo pelo mesmo link", with no button to do it. | [local-sala-convidado-bastidor-1280x720.png](06-baseline/local-sala-convidado-bastidor-1280x720.png), [local-sala-convidado-no-palco-1280x720.png](06-baseline/local-sala-convidado-no-palco-1280x720.png), [local-sala-convidado-saiu-1280x720.png](06-baseline/local-sala-convidado-saiu-1280x720.png), [SalaDoConvidado.tsx](../src/components/SalaDoConvidado.tsx) | observed | S | A clear "Bastidor / No ar" state on the guest's screen (brief §5), and a rejoin button. |
| 21 | P1 | Studio, guest | When an on-stage guest leaves mid-show, the program silently drops from "Grade" to the host's camera, the room panel reverts to "Ninguém entrou ainda", and the host gets no notice. | [local-estudio-convidado-no-palco-1280x720.png](06-baseline/local-estudio-convidado-no-palco-1280x720.png), [local-estudio-convidado-saiu-1280x720.png](06-baseline/local-estudio-convidado-saiu-1280x720.png), [PainelConvidados.tsx:86](../src/components/PainelConvidados.tsx) | observed | S | Tell the host who left and what the program now shows; keep "X saiu" in the room list. |
| 22 | P2 | Studio | "Ver" next to Canais in Preparar opens the connect-a-channel form on the first unconnected platform (Instagram), not a review of which channels will receive the live. There is no way to review destinations without starting. | [local-estudio-canais-ver-1280x720.png](06-baseline/local-estudio-canais-ver-1280x720.png) | observed | S | Open the destination summary from finding 1 instead. |
| 23 | P2 | Scheduling | "Reagendar" opens the same "Editar webinar" dialog as "Editar". The form refuses past and undated entries ("Esse horário já passou", "Falta a data"), so old and free-text events only arrive by time passing or from older data, and the Webinars page lists past, upcoming and undated ("Em breve") in one list. | [local-reagendar-1280x720.png](06-baseline/local-reagendar-1280x720.png), [local-agendar-sem-data-1280x720.png](06-baseline/local-agendar-sem-data-1280x720.png), [local-webinars-passado-sem-data-1280x720.png](06-baseline/local-webinars-passado-sem-data-1280x720.png) | observed | S | Reagendar focuses date and time; group Webinars into upcoming, undated and past. |
| 24 | P2 | Dashboard | The empty dashboard's only way to schedule is the inline link "agende o próximo webinar"; the "Agendar webinar" button appears only once something is scheduled. | [local-painel-vazio-1280x720.png](06-baseline/local-painel-vazio-1280x720.png) | observed | S | A visible scheduling action in the empty state. |
| 25 | P2 | Studio, switcher | The reason a cut is blocked ("A cena 'Tela' precisa da tela compartilhada, e nenhuma tela está chegando") is clipped mid-sentence at 1280 × 720. | [local-estudio-corte-sem-tela-1280x720.png](06-baseline/local-estudio-corte-sem-tela-1280x720.png) | observed | S | Let the message wrap or move it under the preview. |
| 26 | P2 | Studio, phone | At 390 px the "Sair do estúdio" button is cut off at the right edge. The phone studio is a local rehearsal ("Ensaio local · nada está sendo transmitido") and offers no go-live; that is labelled but not explained. | [local-estudio-390x844.png](06-baseline/local-estudio-390x844.png) | observed | S | Fit the top bar; say why going live needs a computer. |
| 27 | P2 | Studio, live | Ending the broadcast or leaving the studio after it gives no summary (duration, which channels received it). Confirmation dialogs show an empty band between their text and buttons. | [local-estudio-transmissao-encerrada-1280x720.png](06-baseline/local-estudio-transmissao-encerrada-1280x720.png), [local-estudio-encerrar-confirmar-1280x720.png](06-baseline/local-estudio-encerrar-confirmar-1280x720.png) | observed | S | A short end summary; remove the empty dialog body. |
| 28 | P2 | Keyboard | Entering the studio with Enter, and leaving it, leaves focus on `<body>`. Neither the dashboard nor the studio has a skip link (the first Tab stop is the logo). Dialogs, menus and the channel actions do trap focus and return it. | Keyboard run (Tab, Enter, Escape) recorded in [local-estudio-foco-teclado-1280x720.png](06-baseline/local-estudio-foco-teclado-1280x720.png) | observed | S | Move focus to the studio's main region on entry and to the dashboard heading on exit; add skip links. |

### What the brief got right that is already handled

- **"Only a confirmed receiving destination earns Ao vivo."** Observed with the real engine: "Ao vivo" appeared only once Facebook was on air. It disappeared ("Conectando aos canais…") when that receiver dropped, and came back when the receiver returned, while the closed YouTube port never counted ([local-estudio-entrando-no-ar-1280x720.png](06-baseline/local-estudio-entrando-no-ar-1280x720.png), [local-estudio-no-ar-canal-caiu-1280x720.png](06-baseline/local-estudio-no-ar-canal-caiu-1280x720.png), [local-estudio-no-ar-depois-da-queda-1280x720.png](06-baseline/local-estudio-no-ar-depois-da-queda-1280x720.png)).
- **Ending and leaving a live ask first**: "Encerrar a transmissão?" and "Encerrar a transmissão e sair?" ([local-estudio-sair-no-ar-1280x720.png](06-baseline/local-estudio-sair-no-ar-1280x720.png)).
- **Studio chat is local** and says so: "As mensagens ficam só neste estúdio" ([local-estudio-chat-local-1280x720.png](06-baseline/local-estudio-chat-local-1280x720.png)). Keep that line visible in the new Comunicação group.
- **Blocked cuts to a missing screen.** In direct mode the scene is refused with "Essa cena precisa da tela"; in switcher mode Corte and Fusão are disabled with the reason (but see finding 25) ([local-estudio-cena-sem-tela-1280x720.png](06-baseline/local-estudio-cena-sem-tela-1280x720.png), [local-estudio-mesa-de-corte-1280x720.png](06-baseline/local-estudio-mesa-de-corte-1280x720.png)).
- **Denied and absent devices** are explained in the studio with a retry: "O navegador não liberou a câmera. Permita no cadeado…" and "Nenhuma câmera encontrada neste aparelho" ([local-estudio-aparelhos-negado-1280x720.png](06-baseline/local-estudio-aparelhos-negado-1280x720.png), [local-estudio-camera-o-que-falta-1280x720.png](06-baseline/local-estudio-camera-o-que-falta-1280x720.png)).
- **Channel limits and missing keys** are explained where they happen: "Falta a chave. Sem ela o canal não recebe a live" and "Twitch continua desligado · Seu plano transmite para 2 canais … Ver planos" ([local-conectar-canal-sem-chave-1280x720.png](06-baseline/local-conectar-canal-sem-chave-1280x720.png), [local-canais-limite-do-plano-1280x720.png](06-baseline/local-canais-limite-do-plano-1280x720.png)).
- **Scheduling validates** dates and keys and returns focus to the button that opened the dialog; saving announces "Webinar atualizado".
- **Guest room with a bad link** explains itself and tells the guest what to do ([local-sala-sem-link-valido-390x844.png](06-baseline/local-sala-sem-link-valido-390x844.png)).

## Scores

1 blocks the task, 3 needs workarounds, 5 is clear and reliable across tested states. "—" means not measured. **Accessibility is keyboard only**: Tab order, focus visibility (2 px outline), focus traps and focus return were checked; contrast, screen-reader output and zoom were not. Performance is the lab figure below, on a dev build.

| Surface | Hierarchy | Discoverability | Task completion | Recovery | Accessibility (keyboard) | Responsive | Performance |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Public home (deployed and `main`) | 4 | 3 | 4 | — | — | 3 | 4 (lab) |
| Sign-in and signup | 4 | 4 | — | 2 | — | 4 | — |
| Dashboard | 4 | 3 | 3 | 2 | 3 | 4 | 4 (lab) |
| Webinars and scheduling | 4 | 4 | 3 | 4 | 4 | 4 | — |
| Channels | 4 | 4 | 4 | 4 | 4 | 4 | — |
| Studio: setup and devices | 4 | 4 | 3 | 4 | 3 | 2 | 4 (lab) |
| Studio: production tools (scenes, switcher, media, graphics, script, QR, chat) | 3 | 3 | 4 | 4 | 3 | — | — |
| Guest room (valid link) and host room controls | 4 | 4 | 4 | 2 | — | 4 | — |
| Guest room, invalid link | 4 | — | 4 | 4 | — | 4 | — |
| Local recording | 4 | 4 | 4 | 3 | — | — | — |
| Transmission (engine configured) | 3 | 3 | 3 | 2 | — | 2 | — |
| Settings, account and plan | 3 | 4 | 2 | — | 4 | 4 | — |
| Admin (read only) | 4 | 4 | 4 | — | — | — | — |

Notes on the low scores: Dashboard recovery (2) is finding 16. Studio responsive (2) and transmission responsive (2) are finding 26: the phone studio cannot go live and its top bar is clipped. Transmission recovery (2) is finding 19. Guest room recovery (2) is findings 20–21. Settings task completion (2) is finding 15: an expired trial has no way to buy a plan.

### Lab metrics

Headless Chrome, unthrottled, warm cache. Treat these as a floor, not a field value. The second-pass rows are the Vite dev server, which is unbundled and not comparable with the deployed build.

| Page | Viewport | LCP | CLS | Horizontal overflow | Other |
| --- | --- | --- | --- | --- | --- |
| Deployed home | 1280 × 720 | 372 ms | 0 | none | |
| Deployed home | 390 × 844 | 156 ms | 0 | none | |
| Dashboard (dev) | 1280 × 720 | 380 ms | 0.055 | none | |
| Dashboard (dev) | 390 × 844 | 216 ms | 0.077 | none | |
| Studio (dev) | 1280 × 720 | — | 0.063 | none | camera ready 604 ms after "Entrar no estúdio" |
| Studio (dev) | 390 × 844 | — | 0.096 | none | camera ready 602 ms |

The dashboard and studio shift layout slightly on load (CLS 0.06–0.10). Transfer size and a throttled phone profile still need a cold run on a production build.

## Still to capture

| Step | State | Done |
| --- | --- | --- |
| 1 | Signed-out home, pricing, registration, login, error recovery | yes (pricing is the section on the home page) |
| 2 | Dashboard empty, loading, populated, stale, failed; schedule, edit, reschedule; past, upcoming, undated | yes. Past and undated entries were inserted in the database, because the form refuses them. |
| 3 | Channels: missing keys, disabled, plan limits, mismatch with the scheduled webinar | yes |
| 4 | Studio with working, denied and absent devices; setup, direct mode, switcher, screen sharing, missing sources | yes. Screen sharing used Chrome's fake screen; a real screen picker was not exercised. |
| 5 | Guest from a second browser; graphics, PDF, clip, script, teleprompter, QR, local chat | yes. Guest audio was not listened to; the teleprompter's separate window ("Abrir em janela") was not opened. |
| 6 | Local recording; connect, partial failure, reconnect, end, exit | yes, with the real engine and a local receiver. **Not tested:** real platform ingest (YouTube, Facebook servers), a network drop on the host side, the engine itself failing, and the guest audio in the recording. |
| 7 | Account, plan, preferences, guest exit, admin; mobile navigation and keyboard return | yes. Not tested: screen reader, contrast, zoom, theme switch effects beyond the studio. |

Still open from the first pass: the exact deployed commit, and a cold, throttled performance run on a production build.

## Captures

All in [06-baseline/](06-baseline/). `prod-` is the deployed site, `local-` is `main` on localhost. Files ending `-full` are the whole page; `-390x844` files are the phone viewport.

| Files | What they show |
| --- | --- |
| `prod-home-*`, `local-home-*` | Public home at both viewports |
| `local-entrar-*`, `local-entrar-google-sem-banco-*`, `local-criar-conta-*` | Sign-in, its error when the auth service does not answer, and signup |
| `local-sala-sem-link-valido-*` | Guest room opened with an invalid link |
| `local-painel-vazio-*`, `-populado-*`, `-carregando-*`, `-falhou-sem-copia-*`, `-copia-sem-aviso-*`, `-reagendado-*` | Dashboard states (findings 5, 16, 17, 24) |
| `local-painel-canal-extra-*`, `-canal-planejado-desligado-*`, `-canais-390x844`, `-motor-configurado-*`, `-aparelhos-*` | Dashboard channel and readiness lines (findings 6, 15, 18) |
| `local-webinars-*`, `local-agendar-sem-data-*`, `local-editar-webinar-*`, `local-reagendar-*` | Webinars list and scheduling dialogs (finding 23) |
| `local-canais-*`, `local-conectar-*`, `local-canal-acoes-*` | Channels page, connect form, missing key, plan limit |
| `local-estudio-direto-*`, `-mesa-de-corte-*`, `-corte-sem-tela-*`, `-cena-sem-tela-*`, `-tela-compartilhada-*`, `-menu-saida-*`, `-aparelhos-*`, `-camera-o-que-falta-*`, `-canais-ver-*`, `-390x844` | Studio setup, modes, sources and devices |
| `local-estudio-midia-*`, `-pdf-no-programa-*`, `-clipe-no-programa-*`, `-graficos-no-programa-*`, `-qrcode-no-programa-*`, `-roteiro-teleprompter-*`, `-chat-local-*` | Rehearsal tools |
| `local-estudio-convidar-*`, `-convidado-*`, `local-sala-convidado-*` | Guest invitation, both sides, on stage and leaving (links masked) |
| `local-estudio-gravando-*`, `-gravacao-terminada-*`, `-sair-gravando-*` | Local recording |
| `local-estudio-confirmar-ao-vivo-*`, `-ao-vivo-sem-plano-*`, `-entrando-no-ar-*`, `-no-ar-*`, `-encerrar-confirmar-*`, `-transmissao-encerrada-*`, `-sair-no-ar-*` | Transmission with the real engine |
| `local-configuracoes-*`, `local-menu-da-conta-*`, `local-plano-teste-ativo-*`, `local-dados-de-cadastro-*`, `local-menu-mobile-*`, `local-admin-*` | Settings, account, plan, phone menu and admin (real accounts blurred) |
| `local-estudio-foco-teclado-*` | Studio after a keyboard walk |

## Next

1. Step 2 of the brief, the three visual directions, is a product decision for the team before any redesign code.
2. Fixes that need no redesign and remove a P0 or P1 on their own: findings 15 (plan in readiness), 16 (dashboard load state) and 18 (device wording). They are small and could land before Phase 2 if the team wants the baseline to stop misleading hosts sooner.
