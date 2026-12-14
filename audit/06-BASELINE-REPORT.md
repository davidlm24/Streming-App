# PwStreamer redesign — Phase 1 baseline

**Step 1 of [the redesign brief](05-PRODUCT-REDESIGN-BRIEF.md) · 14 December 2026 · partial: signed-out surfaces and source checks only**

This is the "before" half of the before/after report the brief asks for. It records what the product does today, rechecks the brief's findings against the code, and lists what is still untested. Nothing in the application changed. The "after" column fills in at step 7.

## What was tested, and on what

| | |
| --- | --- |
| Source | `main` at [22f2677](https://github.com/davidlm24/Streming-App/commit/22f267748fe19ffcc940ea16a98dcafe49eb9798), the brief's baseline |
| Deployment | [streming-app-five.vercel.app](https://streming-app-five.vercel.app/), bundle `assets/index-BoY0mv1q.js`. It is **older than `main`**: its `<title>` is "Studio - PwStreamer" and its meta description is the one `fe9bfe1` (PR #59) replaced. The exact deployed commit is not recorded anywhere this audit could read. |
| Browser | Google Chrome 158.0.8127.108, headless, fresh profile per run, on Windows 11 |
| Viewports | 1280 × 720 and 390 × 844 (mobile emulation with touch), device scale factor 1 |
| Devices | Not exercised. Fake camera and microphone were available but no signed-in screen could load. |
| Transmission engine | Not configured locally (`MOTOR_URL` and `MOTOR_SEGREDO` absent from `.env`) |
| Local database | **Unavailable.** Windows reserved TCP 55272–55371 (WinNAT dynamic range), which covers the local Supabase ports 55321–55324. The containers run but Docker cannot publish the API. Freeing it needs `net stop winnat` / `net start winnat` as administrator. |

No capture contains a guest link, credential or personal detail. The only addresses typed were `@example.test` test values on localhost.

## Findings

Severity follows the brief: P0 misleads or blocks the host's broadcast, P1 makes a task hard or unreliable, P2 is friction. Status: **observed** (seen in a capture), **confirmed in code** (read on `main`, not exercised), **partly confirmed** (the brief's claim needs a correction), **unverified** (needs the signed-in walkthrough).

| # | Sev | Surface | Finding | Evidence | Status | Effort | Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | P0 | Studio | The go-live confirmation lists every ready channel by name, but never compares them with the platforms the webinar was scheduled for. A YouTube-only webinar goes to Facebook too if Facebook is enabled; the dialog names it but does not call it an extra. | [Estudio.tsx:930-945](../src/components/Estudio.tsx), [transmissao.ts:33](../src/lib/transmissao.ts) sends every `pronto` channel | confirmed in code | M | Shared destination summary (brief §4): planned vs actual, extras and omissions in words, re-review if the set changes. |
| 2 | P0 | Studio | The studio receives only `{ id, title }` of the webinar, so it cannot know the planned platforms at all. | [Estudio.tsx:112](../src/components/Estudio.tsx), [App.tsx:493](../src/App.tsx) | confirmed in code | S | Pass the planned channel names, or derive the webinar by ID from the subscribed list. |
| 3 | P0 | Public site, signup | Both say transmitting "ainda não está no ar", while the signed-in app can transmit when the engine is configured. Same in Settings for external ingest. | [prod-home-1280x720.png](06-baseline/prod-home-1280x720.png), [local-criar-conta-1280x720.png](06-baseline/local-criar-conta-1280x720.png), [InicioPublico.tsx:150](../src/components/InicioPublico.tsx) | observed | S | One source for availability wording; distinguish supported, configured and confirmed delivery. |
| 4 | P0 | Deployment | Production metadata advertises "páginas públicas de inscrição com sala de espectador, enquetes, chat … painel técnico de monitoramento de servidores", none of which exists. `main` already fixed this; production was not redeployed. | `curl` of the deployed `index.html` vs [index.html](../index.html) | observed | S | Redeploy `main`, then record the deployed commit (e.g. in `/api/health`) so audits can tell revisions apart. |
| 5 | P1 | Dashboard | The next-event slot is `ordenarPorHorario(webinars)[0]`, an ascending sort with no "is it upcoming" filter. Any past dated event wins over a future one. | [WebinarLista.tsx:25-28](../src/components/WebinarLista.tsx), [Dashboard.tsx:51-52](../src/components/Dashboard.tsx) | confirmed in code | S | Earliest upcoming valid date; past and free-text events in their own groups (brief §4). |
| 6 | P1 | Dashboard | The channel line already flags planned platforms that are **disabled** or **not connected**, so the brief's "missing destination" gap is half closed. It still does not flag **extra** enabled channels, and matching uses the first channel per platform, so two accounts on one platform collapse to one. | [Dashboard.tsx:255-263](../src/components/Dashboard.tsx) | partly confirmed | M | Reuse this logic for the shared summary; match per account, add extras. |
| 7 | P1 | Public site | At 390 px the hero is a scaled-down dashboard whose text is a few pixels tall. | [prod-home-390x844-full.png](06-baseline/prod-home-390x844-full.png) | observed | M | Readable studio poster and film (brief §3). |
| 8 | P1 | Public site | The brief says the phone still asks the visitor to hover. **Not on a touch phone**: the sentence is `hidden pointer-fine:inline`, so it only shows with a mouse, including a narrow desktop window. The hover-driven hotspots remain on desktop. | [InicioPublico.tsx:98](../src/components/InicioPublico.tsx), [prod-home-1280x720.png](06-baseline/prod-home-1280x720.png) | partly confirmed | S | Remove the hotspots and the instruction with the new hero. |
| 9 | P1 | Public site | Header has only Planos, Entrar and Criar conta; Planos is hidden below `sm`, and there is no mobile menu. The brief wants Produto, Recursos and Planos on both. | [PublicHeader.tsx:24,41](../src/components/PublicHeader.tsx), [prod-home-390x844.png](06-baseline/prod-home-390x844.png) | observed | S | Sticky header with the three destinations and a compact mobile menu. |
| 10 | P1 | Studio | Nine tools in one rail: Preparar, Chat, Sala, Gráficos, Roteiro, QR code, Mídia, Câmera, Áudio. | [PainelDoEstudio.tsx:10-18](../src/components/PainelDoEstudio.tsx) | confirmed in code | L | Five task groups, QR shortcut into Personalizar (brief §5). |
| 11 | P2 | Sign-in | With the auth service unreachable, the error blames the visitor's connection: "Sem conexão agora. Confira a internet e tente de novo." The page itself loaded, so the visitor's internet is fine. | [local-entrar-google-sem-banco-390x844.png](06-baseline/local-entrar-google-sem-banco-390x844.png) | observed (local) | S | Say the service did not answer and offer retry; keep "check your internet" for real offline (`navigator.onLine`). |
| 12 | P2 | Routing | Any unknown path renders the homepage with HTTP 200; there is no not-found state. | `/pagina-que-nao-existe` on localhost | observed (local) | S | A not-found view with a way home. Check what Vercel's rewrite returns in production. |
| 13 | P2 | Sign-in, signup | Production sign-in and signup are Google only. The e-mail form exists only in development. The public copy and FAQ should say so before a visitor reaches the button. | [local-entrar-1280x720.png](06-baseline/local-entrar-1280x720.png), [AuthAndPricing.tsx:280](../src/components/AuthAndPricing.tsx) | observed | S | Mention "com sua conta Google" near the primary action. |
| 14 | P2 | Studio | Slides close with the studio (stated in code, not in the UI); recordings download locally and the app says it cannot know whether the download finished. | [SecaoDaApresentacao.tsx:16](../src/components/SecaoDaApresentacao.tsx), [Estudio.tsx:816-821](../src/components/Estudio.tsx) | confirmed in code | S | Explain persistence at open, save and exit (brief §5). |

### What the brief got right that is already handled

- **"Only a confirmed receiving destination earns Ao vivo."** Already true: `aoVivo` needs at least one channel the engine reported as `no-ar`, not merely a started session ([Estudio.tsx:905-907](../src/components/Estudio.tsx)).
- **Studio chat is local.** The panel already says "As mensagens ficam só neste estúdio" ([VirtualizedChat.tsx:376](../src/components/VirtualizedChat.tsx)). The redesign should keep that line visible in the new Comunicação group.
- **Guest room with a bad link** explains itself and tells the guest what to do ([local-sala-sem-link-valido-390x844.png](06-baseline/local-sala-sem-link-valido-390x844.png)).
- **Settings** no longer gives external ingest a full section: it is one row saying it "ainda não está no ar" ([ConfiguracoesPagina.tsx:47-50](../src/components/ConfiguracoesPagina.tsx)). Its position on the page is unverified.

## Scores

1 blocks the task, 3 needs workarounds, 5 is clear and reliable across tested states. Only surfaces seen in this run are scored. "—" means not measured.

| Surface | Hierarchy | Discoverability | Task completion | Recovery | Accessibility | Responsive | Performance |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Public home (deployed and `main`) | 4 | 3 | 4 | — | — | 3 | 4 (lab) |
| Sign-in and signup | 4 | 4 | — | 2 | — | 4 | — |
| Guest room, invalid link | 4 | — | 4 | 4 | — | 4 | — |
| Dashboard, channels, scheduling, studio, guest flow, recording, settings, account, admin | unverified | | | | | | |

Accessibility is not scored anywhere: contrast, screen-reader output, keyboard-only paths and zoom were not measured in this run. Focus does move to the page heading when Entrar or Criar conta opens (read from `document.activeElement`).

### Lab metrics

Headless Chrome, unthrottled, warm cache. Treat these as a floor, not a field value.

| Page | Viewport | LCP | CLS | Horizontal overflow |
| --- | --- | --- | --- | --- |
| Deployed home | 1280 × 720 | 372 ms | 0 | none |
| Deployed home | 390 × 844 | 156 ms | 0 | none |

Transfer size and the effect of a throttled phone profile still need a cold, throttled run.

## Still to capture

Mapped to the brief's baseline steps. Everything here needs the local database, and steps 4–6 also need devices and the engine.

| Step | State | Done |
| --- | --- | --- |
| 1 | Signed-out home, pricing, registration, login, error recovery | yes (pricing is the section on the home page) |
| 2 | Dashboard empty, loading, populated, stale, failed; schedule, edit, reschedule; past, upcoming, undated | no |
| 3 | Channels: missing keys, disabled, plan limits, mismatch with the scheduled webinar | no |
| 4 | Studio with working, denied and absent devices; setup, direct mode, switcher, screen sharing, missing sources | no |
| 5 | Guest from a second browser; graphics, PDF, clip, script, teleprompter, QR, local chat | no |
| 6 | Local recording; connect, partial failure, reconnect, end, exit | no |
| 7 | Account, plan, preferences, guest exit, admin; mobile navigation and keyboard return | no |

## Captures

All in [06-baseline/](06-baseline/). `prod-` is the deployed site, `local-` is `main` on localhost. Files ending `-full` are the whole page.

| File | What it shows |
| --- | --- |
| `prod-home-*`, `local-home-*` | Public home at both viewports |
| `local-entrar-*` | Sign-in (Google), with the development auto-login switched off |
| `local-entrar-google-sem-banco-*` | Sign-in error when the auth service does not answer |
| `local-criar-conta-*` | Signup |
| `local-sala-sem-link-valido-*` | Guest room opened with an invalid link |

## Next

1. Free the reserved ports and finish steps 2–7 on this branch, then score the remaining surfaces.
2. Step 2 of the brief, the three visual directions, is a product decision for the team before any redesign code.
