# PwStreamer product redesign brief

**Implementation handoff for Claude · 14 December 2026 · Baseline [22f2677](https://github.com/davidlm24/Streming-App/commit/22f267748fe19ffcc940ea16a98dcafe49eb9798)**

A Brazilian webinar host should be able to schedule a session, prepare slides, welcome a guest, present a QR offer and finish a recording without losing track of what viewers can see or hear. Use this journey to judge every screen. A returning producer should still be able to stage the next shot and choose precisely when to cut.

## 1. Decisions and boundaries

- **Audience** — Webinar hosts, educators and live sellers first. Keep the product in Brazilian Portuguese and prices in BRL.
- **Release** — Redesign the public landing page, dashboard and studio in the existing application. Carry the same patterns through scheduling, channels, guest entry, authentication, settings and account screens. Audit administration separately. Keep the current roles and access boundaries.
- **Identity** — The product team owns branding. Use the existing name, logo, fonts and semantic color tokens as replaceable inputs. Keep the public site dark and cinematic, the studio dark and the signed-in workspace compatible with its light and dark themes. Leave brand strategy and new marks to the team.
- **Film** — A short, captioned walkthrough of the real studio is the primary product demonstration. Keep signup available independently of playback.
- **Functionality** — Use existing features and data only. Preserve authentication, Supabase contracts, pricing, plan limits, media processing and streaming behavior. No database migration or new public API is required for this pass. Keep the [future roadmap](#8-future-roadmap) out of the release.

Read [PRODUCT.md](../PRODUCT.md), [DESIGN.md](../DESIGN.md), the [design system](../design-system/project/README.md) and [earlier findings](00-SYNTHESIS.md) for context. Recheck older claims against the implementation on the branch you use. Update design documentation with the patterns that ship.

## 2. Evidence and priorities

The public site was reviewed at 1280 × 720 and 390 × 844 on the [deployed URL](https://streming-app-five.vercel.app/). The signed-in findings below come from the baseline source. A fresh authenticated walkthrough, device tests, real destination delivery and accessibility measurements are pending. The deployment and GitHub can be on different revisions. Record both before assigning scores.

The October review predates the default single monitor, optional switcher, blocked cuts to missing screen sources, Preparar panel, grouped graphics, webinar editing, guest room, local recording and transmission code. Treat these as regression checks.

| Priority | Evidence and consequence | Required outcome |
| --- | --- | --- |
| P0 | [Scheduling](../src/components/CriarWebinarModal.tsx) records platform names. [App](../src/App.tsx) passes only webinar ID and title to the studio. [Transmission](../src/lib/transmissao.ts) uses all enabled, configured account destinations. A host planning YouTube could also send to another enabled account. | Show planned platforms and actual recipients together before confirming. Clearly identify extra and missing channels. Provide a way to review channels without starting the broadcast. |
| P0 | [Public home](../src/components/InicioPublico.tsx) and [signup](../src/components/AuthAndPricing.tsx) describe transmission as unavailable. [The app](../src/lib/useTransmissaoDisponivel.ts) checks server configuration after authentication. | Align public copy, signup, metadata and the app. Distinguish product support, configuration and confirmed delivery. A configured server alone cannot prove a successful broadcast. |
| P1 | The public hero shows a scaled dashboard. At phone width the text inside is tiny and the instruction still asks the visitor to hover. | Show the studio in action immediately. Provide a readable mobile poster and controls operable by touch and keyboard. |
| P1 | [Dashboard](../src/components/Dashboard.tsx) takes the first item from [an ascending date sort](../src/components/WebinarLista.tsx). An old event can occupy the next-event slot. | Select the earliest upcoming valid date. Keep past dates and legacy free-text entries accessible in their own groups. |
| P1 | The dashboard combines browser permissions and counts of configured channels. Its readiness line and the studio can imply success while a planned destination is missing. | Show what was checked, what is unknown and the next action. Keep rehearsal available when delivery is unavailable. |
| P1 | [Nine studio tools](../src/components/PainelDoEstudio.tsx) compete for space. The [offer editor](../src/components/PainelQrCode.tsx) is separate from the presentation workflow. | Use five task groups, contextual device controls and a visible offer shortcut. Preserve the active tools and their last state. |
| P1 | The [guest room](../src/components/SalaDoConvidado.tsx) and [host controls](../src/components/PainelConvidados.tsx) distinguish a call from the broadcast. | Verify backstage, preview and program changes from both sides, including audio and a guest leaving mid-show. |
| P2 | [Slides](../src/components/SecaoDaApresentacao.tsx) close with the studio. [Recordings](../src/components/BandejaDoEstudio.tsx) download locally. The script belongs to the webinar. | Explain persistence where the host opens, saves or leaves content. Show the real download outcome and existing recovery actions. |
| P2 | [Settings](../src/components/ConfiguracoesPagina.tsx) gives prominence to unavailable external ingest. Studio chat currently holds local messages. | Lead with working controls and label limitations in context. Keep local messages distinct from audience comments. |

### Capture the remaining baseline before editing

Use a clean checkout and the local test environment described in the [README](../README.md). Record the commit, viewport, browser, device availability and whether the transmission engine is configured. Use sample data and mask guest links, credentials and personal details in every capture.

1. Visit the signed-out homepage, pricing, registration, login and error recovery. Account for the local automatic test login.
2. Compare empty, loading, populated, stale and failed dashboard states. Schedule, edit and reschedule a webinar. Check past, upcoming and undated entries.
3. Inspect channels, missing keys, disabled destinations, plan limits and mismatches with the scheduled webinar.
4. Enter the studio with working, denied and absent devices. Check setup, direct mode, switcher mode, screen sharing and unavailable sources.
5. Join from a second test browser as a guest. Rehearse with graphics, PDF, clip, script, teleprompter, QR code and local chat.
6. Record locally. Exercise connection, partial failure, reconnect, end and exit flows with controlled test destinations or deterministic test fixtures. Record any untested states.
7. Review account, plan, preferences, guest exit and authorized admin views. Check mobile navigation and keyboard return paths.

Deliver a numbered before/after report with annotated captures, severity, impact, effort, action and verification status. Score each surface from 1 to 5 for hierarchy, discoverability, task completion, recovery, accessibility, responsive behavior and performance. A 1 blocks the task, a 3 requires workarounds and a 5 is clear and reliable across tested states. Mark unverified items separately.

## 3. Public site and product film

Lead with the host's finished show. Use a generous, centered headline and an edge-to-edge studio poster within the content width. Let a well-lit presenter, slides and a real lower third carry the color. Use dark negative space and crisp typography around the frame. Avoid generic feature-card grids and ornamental motion.

Suggested opening copy for review:

> **Seu webinar. Seu palco. Sua audiência.**
>
> Apresente slides, receba convidados e mostre sua oferta com um QR code, direto do navegador.
>
> **Começar grátis** · **Assistir à demonstração**

| Order | Section | Design and behavior |
| --- | --- | --- |
| 1 | Header | Sticky navigation to Produto, Recursos and Planos. Keep Entrar and Criar conta distinct. Offer the same destinations in a compact mobile menu. |
| 2 | Hero and film | Start with the headline, two actions and a legible 16:9 poster. Play in place on request. Keep the action and key subject visible at phone width. |
| 3 | Canais | Show supported platform identities and explain channel setup. Distinguish sending via RTMP from signing in with a platform. |
| 4 | Estúdio | Use a full-width studio capture and selectable close-ups of layouts, guest management and transitions. Use buttons with clear selected states. |
| 5 | Webinars | Walk through Agendar, Preparar and Apresentar with one example event. Make clear what scheduling saves and who starts the broadcast. |
| 6 | Ofertas | Show an actual QR graphic with title and price over a presentation. Explain where the link leads. Avoid claims of built-in checkout or sales attribution. |
| 7 | Ferramentas | Pair a short caption with each active example of clips, PDF, teleprompter, banners, camera controls and local recording. Explain local file behavior. |
| 8 | Planos | Reuse [plan data](../src/lib/plans.ts) and [pricing controls](../src/components/ListaDePlanos.tsx). Show trial length, monthly and annual totals, channels and people limits. Verify claims against enforced capabilities. Keep payment availability explicit. |
| 9 | FAQ and close | Answer device, guest, channel, recording and trial questions. Finish with signup, login and working legal links. |

Remove the old screenshot hotspot coordinates and hover instructions. Use real UI examples with demonstration data. Exclude invented usage numbers, testimonials and unavailable integrations. Keep public descriptions accurate even when the audience cannot query the authenticated availability endpoint.

### 40-second walkthrough

| Time | Picture | Portuguese caption |
| --- | --- | --- |
| 0–5 s | Enter a scheduled webinar from the dashboard | Abra seu webinar no estúdio. |
| 5–11 s | Close in on Preparar, audio levels and destinations | Confira o som, a câmera e os canais. |
| 11–18 s | Bring a waiting guest onto the stage and change layout | Receba convidados e escolha quem aparece. |
| 18–25 s | Show a PDF slide beside the presenter and reveal the script controls | Apresente seus slides com o roteiro à mão. |
| 25–33 s | Show the offer controls, then the actual QR graphic on the program | Mostre sua oferta na hora certa. |
| 33–40 s | Show local recording, stop and download, then return to the product view | Grave a apresentação no seu computador. |

Capture the redesigned interface after it stabilizes. Use deliberate cursor movement, close-ups and readable captions. Keep speaker notes and private controls outside the audience output. Use a safe sample QR destination. Deliver a same-origin optimized MP4, responsive poster, pt-BR WebVTT captions and transcript. Provide native controls, keyboard playback and a useful fallback if the film fails. Load the poster first and defer video transfer until play. Keep the signup path functional without video.

## 4. Dashboard and event management

Use a wide desktop workspace with a main event area and a narrower readiness column. At smaller widths, show event identity, primary action, blockers, channels and upcoming events in that order. Keep the existing app navigation and account menu recognizable.

- **Next event** — Show the title, local time with an explicit time zone, planned platforms, Editar, Reagendar and a prominent Preparar no estúdio action. Opening the studio is separate from starting delivery.
- **Quick actions** — Make an unscheduled studio session, Agendar webinar and Conectar canal easy to find. With no upcoming event, lead with scheduling and leave immediate entry available.
- **Schedule** — Use valid ISO dates to group upcoming events ascending and past dates descending. Keep legacy text without guessing dates. Refresh the next slot as time passes or the tab resumes. A past start time does not establish that the broadcast finished. Preserve access to a recently started event and its script.
- **Readiness** — Separate device permissions, channel configuration and transmission availability. Ask for device access only inside the studio. Give missing states a direct fix action. On a failed read, show retry and distinguish cached data from fresh results.
- **Destinations** — Keep platform names, account names, selection and incomplete configuration visible. Explain that scheduling records the intended platforms. The account's enabled, configured channels determine actual recipients.

### Shared status and internal interfaces

Pass the active webinar's existing planned channel names alongside its ID and title. Prefer deriving the current webinar by ID from the subscribed list. Handle a missing or deleted webinar without silently switching the active show. Unscheduled sessions have no planned list.

Derive one shared destination summary for the dashboard, preparation panel and confirmation dialog. Reuse platform normalization and the existing ready-channel predicate. Compare planned platforms against actual account destinations and list every recipient by name, including multiple accounts on one platform. Preserve unknown legacy names as unresolved. Keep channel secrets out of the summary.

For a mismatch, identify extras and omissions in words. Offer Revisar canais and require explicit confirmation of the displayed recipients before sending. If the recipient set changes while confirmation is open, refresh it and require review again. Never silently change account toggles. Keep existing server-side checks and engine behavior. Only a confirmed receiving destination earns an Ao vivo indicator.

## 5. Studio and related screens

The stage should be the first visual focus. Keep frequent actions in stable positions during a broadcast. Make the effect of each edit clear before the operator acts.

| Region | Behavior |
| --- | --- |
| Header | Show session, output resolution, switching mode, delivery status and primary live action. Separate end broadcast from exit. Keep recording visually distinct from live delivery. |
| Stage | Retain direct mode as the single-monitor default. Keep the optional Programa/Preview switcher, Corte/Fusão and the next-cut summary. Explain which edits apply immediately. |
| Layouts and sources | Use compact visual layouts with selected, queued and missing-source states. Keep camera, guest, screen, clip and slide context visible. Preserve the active source when a panel closes. |
| Tool panel | Use the five groups below. Keep the active item visible and advanced controls collapsible. Preserve unsaved input, focus and scroll when moving between related controls. |
| Device tray | Keep microphone, level meter, camera, sharing and guides close together. Open device details from the relevant control. Expose denied, missing, muted and disconnected states distinctly. |
| Status | Keep recording time, live time, per-channel failures and reconnection understandable after a toast disappears. Never use color alone. |

| Group | Existing controls |
| --- | --- |
| Preparar | Device checks, permissions, recovery, destination review and mode guidance |
| Pessoas | Guest room link, waiting participants and stage management |
| Apresentar | Media, PDF, script, teleprompter and notes |
| Personalizar | Text graphics, brand assets, background, countdown and QR code |
| Comunicação | Studio chat and a clear statement about who receives messages |

Keep the existing tool identifiers internally. Make the QR offer a direct shortcut to the same editor inside Personalizar. Keep camera and audio reachable from Preparar as well as the tray. Maintain the existing semantics for applying live text edits. Block empty screen layouts while accepting a valid clip or PDF as the source. Keep the compositor, media streams, guest audio and recording sessions mounted across panel changes and resizes.

On mobile, prioritize the stage, on-air status and device controls. Show one active tool at a time. Preserve preview navigation and focus return in switcher mode. Keep actions reachable with the software keyboard open. Respect browser capabilities for screen sharing.

Align supporting screens with these patterns. Show meaningful validation and retry in scheduling, channels and authentication. Explain backstage vs on-stage status in the guest room. Keep plan, profile and theme choices accessible. Avoid promoting unavailable external ingest or payment actions.

## 6. Interface system, motion and performance

| Resource | Use |
| --- | --- |
| [Existing UI primitives](../src/components/ui) | First choice for buttons, menus, dialogs, tabs, inputs, toasts and focus behavior |
| [shadcn/ui](https://ui.shadcn.com/docs/tailwind-v4) | Reference for React 19 and Tailwind 4 composition, navigation and forms. Adapt individual patterns to project tokens. |
| [Base UI](https://base-ui.com/react/overview/about) | Headless accessible behavior where the current primitives lack a needed interaction. Wrap once in the shared UI layer. |
| [Motion](https://motion.dev/docs/react-use-reduced-motion) | Existing animation dependency for restrained transitions, layout changes and reduced-motion handling |
| [Magic UI](https://magicui.design/) | Selective inspiration for public product reveals. Keep ornamental effects out of the console. |
| [Lucide](https://lucide.dev/) | Existing icon family. Pair unfamiliar actions with labels. |

Keep a single styling system. Avoid wholesale dependency installation or replacing working primitives. Use semantic surface, text, border, action and state tokens. Preserve visible focus, strong control contrast, consistent spacing and stable tabular time displays.

Use 120–200 ms feedback for controls and 200–350 ms for panel transitions. Favor opacity and transforms, honor reduced motion and keep operator actions immediate. Do not animate the live output as a side effect of interface navigation. Keep the existing broadcast transition timing independent.

Separate the public bundle from studio, guest and heavy PDF code where practical. Reserve media dimensions, deliver responsive images and defer below-fold media. Update title, description and social preview metadata to match the verified product. Preserve the current content security policy.

## 7. Implementation order and release checks

1. Capture the baseline, verify the feature inventory and document gaps. Triage operational errors before visual polish.
2. Present three coherent visual directions across the homepage, dashboard and studio within the dark cinematic brief. Use the existing identity for all three. Review the same webinar scenario on desktop and phone.
3. Apply the selected direction to shared primitives and design tokens. Document both workspace themes and the dark console.
4. Redesign dashboard, scheduling and channels. Verify destination review end to end.
5. Redesign studio and guest entry. Rehearse the full host and guest flow with real sample content.
6. Build the landing page and capture the walkthrough from the finished studio. Align signup, pricing and remaining support screens.
7. Re-audit against the same states, attach comparison screenshots and report outstanding limitations and test results.

### Acceptance checklist

- [ ] Inspect 320, 390, 768, 1024, 1440 and 1920 px widths. Test current Chromium, Safari and Firefox where available. Record unsupported browser features explicitly.
- [ ] Check WCAG 2.2 AA contrast, semantic labels, keyboard-only navigation, focus restoration, screen-reader announcements, zoom and reduced motion. Check the film without sound or video.
- [ ] Verify empty and populated accounts, failed reads, stale data, past-only schedules, legacy dates, time zone display, midnight rollover and rescheduling while the dashboard is open.
- [ ] Test a YouTube-only plan with Facebook also enabled, missing credentials, a disabled planned destination, two accounts on one platform and a change during confirmation. Verify cancel sends nothing and accepted recipients match the final review.
- [ ] Test denied and unavailable devices, microphone-only entry, missing screen, screen ending, valid PDF/clip replacement, guest arrival and departure, QR editing and both switching modes. Verify panel navigation never interrupts active capture or audio.
- [ ] Verify local recording with and without sound, download recovery, unavailable engine, connecting, partial destination failure, reconnect, complete failure and confirmed exit. Separate simulated results from verified delivery.
- [ ] Compare public page loading and studio responsiveness with the baseline. Target [Core Web Vitals](https://web.dev/articles/vitals) of LCP ≤ 2.5 s, INP ≤ 200 ms and CLS ≤ 0.1 at the 75th percentile. Report lab measurements separately when field data is unavailable.
- [ ] Run `npm run verify`, `npm run ds:check`, `npm run build`, `npm run test:servidor` and `npm run test:motor` in the configured test environment. Add targeted regression coverage for event selection and destination mismatches. Document any skipped checks and why.

## 8. Future roadmap

These capabilities need separate product and engineering decisions. Keep them out of the current UI work and public feature claims.

| Priority | Candidate | Host benefit |
| --- | --- | --- |
| P1 | Reusable show setups and scene templates | Reopen a rehearsed presentation with the right media, graphics and offers. |
| P1 | Public registration and attendee management | Collect registrations and manage participants for a specific event. |
| P1 | Unified audience comments | Follow supported platform conversations from the studio. |
| P1 | Recording library and replay | Retrieve a session and offer on-demand viewing. |
| P2 | Clickable live offers and conversion reporting | Understand which offer viewers acted on. |
| P2 | Attendance, engagement and retention reporting | Identify moments where viewers joined or left. |
| P2 | Automated reminders and follow-ups | Communicate before and after the event. |
| P2 | OBS/vMix ingest | Accept external production feeds. |
| P3 | Production roles, moderators and shared workspaces | Let a team divide responsibility safely. |
| P3 | Highlights, clips and transcripts | Reuse recorded material after the broadcast. |

### Competitive references

Use [Restream's home screen](https://support.restream.io/en/articles/9733797-get-to-know-your-home-screen) for event organization and [its scene workflow](https://support.restream.io/en/articles/8107860-getting-started-with-scenes) for reusable production setups. Compare [StreamYard On-Air](https://support.streamyard.com/hc/en-us/articles/10920795244308-Create-a-Webinar-with-StreamYard-On-Air) for the path from registration to replay and [Demio Featured Actions](https://help.demio.com/en/articles/3442463-resources-featured-action-call-to-action) for timed offers. Evaluate each pattern against the host journey at the top of this brief.
