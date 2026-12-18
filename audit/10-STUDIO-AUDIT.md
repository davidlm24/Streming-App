# PwStreamer studio audit: features, customization and interface

**16–18 December 2026 · `main` at [4a0a419](https://github.com/davidlm24/Streming-App/commit/4a0a419) · report only, nothing in the application changed**

The redesigned studio (direction D, [step 5](07-VISUAL-DIRECTIONS.md)) is on `main`. Its owner reported two problems: the interface has no button contrast and no colour hierarchy, and features in every area do not work properly. This audit exercises every studio feature in the running app, measures the interface, and compares the studio with current streaming and webinar studios. It ends with the decisions the redesign needs.

## How it was tested

| | |
| --- | --- |
| Build | Dev server (`npm run dev`) on localhost, the real engine (`npm run motor:dev`), an ffmpeg RTMP receiver on localhost |
| Browser | Chrome 158, headless, at 1440 × 900 and 390 × 844. Safari, Firefox and a screen reader are not available on this machine. |
| Devices | A fake microphone and a camera fed by a generated test video (a brown field with a moving cream bar). The fake shared screen is green. |
| Guests | Two guests, each in a fresh browser profile |
| Account | `outra@example.test`, seeded with three webinars and three channels and restored afterwards |
| Proof that the picture changed | The program monitor was sampled pixel by pixel: brown is the camera, green is the screen, black is empty stage |

No capture shows a guest link, credential or personal detail.

## 1. Features: what works

Status: **works**, **partly** (works with a defect), **broken**, **missing**.

### Chat

| Feature | Status | What happened |
| --- | --- | --- |
| Sent messages appear | **Broken** | The message is stored and the header counts it ("2 mensagens"), but the list is 0 px tall, so nothing shows. The list box uses `contain: strict` inside a wrapper whose height became undefined when step 5 regrouped the tools ([VirtualizedChat.tsx:291](../src/components/VirtualizedChat.tsx), [Estudio.tsx:1347](../src/components/Estudio.tsx)). Capture: [chat-com-mensagens](10-estudio/chat-com-mensagens-1440x900.png). |
| Pin to the program, search, clear, export | Not testable | They depend on the list being visible. |
| Messages survive a reload | **Missing** | They live in page state only ([App.tsx:308](../src/App.tsx)). |
| Comments from YouTube, Facebook and other channels | **Missing** | The panel says so. |
| Moderation | **Partly** | Hard-wired on, in "warn" mode; the "hide" path can never run ([Estudio.tsx:1355](../src/components/Estudio.tsx)). |

### Scenes and layouts

| Feature | Status | What happened |
| --- | --- | --- |
| Six scenes, direct cut | Works | With a shared screen, each layout drew what its name says: screen with camera inset, side by side, equal halves, camera large, screen only, camera only. |
| Screen scene without a screen | Works | Refused with "Essa cena precisa da tela". |
| Cut desk (preview, Corte, Fusão) | Works | The scene went to preview, Corte moved it to the program, and Fusão dissolved over 400 ms (a mid-dissolve sample was a blend of both pictures). |
| Stopping the screen share | **Partly** | The program falls back to the camera with no notice. |
| Keyboard | **Missing** | Arrow keys do not move along the scene row, and there are no shortcuts for scenes, mute, recording or going live. |
| Remembering the scene | **Missing** | Every visit starts on "Câmera" ([Estudio.tsx:532](../src/components/Estudio.tsx)). |
| Custom scenes or layouts | **Missing** | Six fixed scenes plus "Grade". The layouts `presentation` and `gallery` exist in the types but no scene uses them. |

### Guests and the room

| Feature | Status | What happened |
| --- | --- | --- |
| Join by link, backstage, stage | Works | Two guests joined, saw "Bastidor", and were put on stage; the program switched to "Grade" with three equal tiles. Sound and picture arrived both ways. |
| Plan limit | Works | "O palco está cheio: o plano põe até 3 pessoas na tela." |
| Guest mutes or turns the camera off | Works | The host's strip shows the guest's initial. |
| "Gerar um link novo" | **Partly** | The host's room empties, as the confirmation says. The removed guest's page still says "No programa" and never learns it was disconnected. |
| Screen share with guests on stage | **Partly** | Sharing the screen switches the program to "Tela com câmera" and the guests leave the picture without notice. No layout shows the screen and the guests together ([compositor.ts:315](../src/lib/palco/compositor.ts)). |
| Names on the picture | **Missing** | A name is drawn only when a camera is off ([compositor.ts:425](../src/lib/palco/compositor.ts)). With three people on screen, the audience cannot tell who is who. |
| Host controls over a guest | **Missing** | Only "Tirar do palco". No mute, volume, remove from the room or rename. |
| Pessoas panel | **Partly** | Names and status are clipped ("Brur", "N…") next to the button. Capture: [sala-dois-no-palco](10-estudio/sala-dois-no-palco-1440x900.png). |
| Private chat with guests | **Missing** | |

### Graphics, offer and media

| Feature | Status | What happened |
| --- | --- | --- |
| Banner, ticker, countdown | Works | Each reached the program. Banners and tickers are saved to the account. Capture: [oferta-no-programa](10-estudio/oferta-no-programa-1440x900.png). |
| QR offer | **Partly** | The QR code and title reach the program. A typed price applies only after Enter or leaving the field, and the hint appears only once the field has focus. The offer is stored in this browser only. |
| Logo, graphics colour, background, overlay frame | Not exercised | Present in the panel (corner, size, opacity; six colours or a picker; image uploads). No fonts or themes. |
| PDF slides | Works as designed | The file opens and takes the screen's place. It lives in this tab only and closes with the studio. |
| Clips | Not exercised | Stored on the account; replaces the screen. |
| What is "on" after a reload | **Missing** | The saved banners return, but "no programa" does not: every graphic must be switched on again. |
| Teleprompter | Not exercised | Script saved per webinar; speed, size and mirror stored in this browser. |

### Camera, audio, recording and live

| Feature | Status | What happened |
| --- | --- | --- |
| Device menu, mute, camera off | Works | Three microphones listed; mute and camera-off change the tray and the program. |
| Mirror, zoom, capture quality, chroma key | Works (mirror verified) | Mirroring reversed the direction the bar moves in the program. |
| Noise reduction, echo cancellation, auto gain | Present | Three switches, all on by default. |
| Local recording | Works | A 1280 × 720 VP9 + Opus `.webm` downloaded, with "Baixar de novo". Fixed 4.5 Mbps, no settings, no cloud copy, no separate tracks. |
| Going live | Works | The receiver got 1280 × 720 H.264 with AAC stereo. A channel on a closed port showed "sem resposta" while the other stayed on air. |
| Engine connection drops mid-live | **Partly** | The whole broadcast ends at once. A toast says so for about 6 seconds; after that the studio reads "Fora do ar: nada está sendo transmitido" and "Transmissão: Pronta" as if nothing had happened. No reconnect ([transmissor.ts:14](../src/lib/palco/transmissor.ts)). Capture: [motor-caiu-no-ar](10-estudio/motor-caiu-no-ar-1440x900.png). |
| Going live from a phone | **Missing** | Below `sm` there is no "Entrar ao vivo" ([BarraDoEstudio.tsx:226](../src/components/BarraDoEstudio.tsx)). |
| Stream health (bitrate, dropped frames) | **Missing** | The slot was removed ([MonitoresDoEstudio.tsx:43](../src/components/MonitoresDoEstudio.tsx)). |

## 2. Customization: what a host can change, and where it is kept

| Setting | Kept in | Follows the account to another device |
| --- | --- | --- |
| Banners, tickers | Database (`studio_settings.banners`, `tickers`) | Yes |
| Channels, graphics colour | Database (`transmission`) | Yes |
| Logo, background, overlay, clips (the files) | Account storage | Yes |
| Logo corner, size and opacity | This browser | No |
| QR offer (link, title, price, corner, size) | This browser | No |
| Camera card, framing, mirror, chroma key | This browser | No |
| Teleprompter speed, size, mirror | This browser | No |
| Cut mode, resolution, panel width | This browser | No |
| Chosen scene, what is on the program | Nothing | Lost on every visit |
| Chat | Nothing | Lost on reload |

The database already has three columns for this that the app never reads or writes: `layout`, `overlays` and `scene_layouts`.

There is no way to save a look and bring it back: no brand kit (colours, font, logo and overlays as one set), no scene that stores its layout together with its graphics, and no per-webinar setup.

## 3. Interface: measured

Every control was measured in the page: its ink against its own fill ("text"), its fill against what is around it ("state"), and its border against what is around it ("border"). WCAG 2.2 asks 4.5:1 for text and 3:1 for the parts that identify a control or its state ([1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)).

| Control | Text | State (fill vs surroundings) | Border |
| --- | --- | --- | --- |
| Tray button, **on** (microphone, camera) | 14.2 | **1.00** | **1.00** |
| Tray button, off | 6.7 | **1.00** | **1.00** |
| Tray button, hover | 14.2 | **1.00** | **1.00** |
| The tray itself against the page | | **1.26** | none |
| Scene tile, selected | 14.2 | **1.26** | white ring |
| Scene tile, unavailable | 8.5 at 60% opacity | 1.00 | none |
| Tool group, open | 14.2 | **1.19** | none |
| Tool group, closed | 8.0 | 1.00 | none |
| Sub-tab, open | 16.9 | 1.00 | blue underline |
| Segmented control, chosen | 14.2 | **1.34** | none |
| Switch, off | | **1.08** | **1.52** |
| Text field | 19.1 | **1.13** | **1.52** |
| Secondary button ("Sair do estúdio", "Convidar", "Pôr no programa") | 16.9 | 1.00 | **1.52** |
| Primary button ("Entrar ao vivo") | 6.2 | 2.98 | |

**Text contrast passes everywhere** (6.2 to 19.1). **Every state and every boundary fails 3:1**, most at or near 1:1. That is the "no contrast" the owner sees. The cause is in the tokens ([index.css](../src/index.css)): `--raise`, `--line` and `--sel` are the same grey (`#242327`). In the tray, a button that is on, one that is off and one under the pointer all have the tray's own colour. The only difference is the icon going from light grey to white.

**Hierarchy.** The studio has one filled button ("Entrar ao vivo"), red when on air, and grey for everything else. The rules in `DESIGN.md` ask for exactly that ("Voz Única", "Regra do Ar"). The result is that five different things look alike:

- a control that is **on** (microphone live, offer showing);
- the thing that is **selected** (the scene in the program, the open tool);
- something that is **ready** (channels ready, camera found);
- a **warning** (no microphone, channel not answering);
- a plain **action** (Convidar, Ajustar, Copiar).

**Other findings.**

- Top-bar and panel buttons are 26 px tall. They pass the 24 px minimum and miss the 44 px the rest of the app uses.
- An unavailable scene is the same tile at 60% opacity, with the reason only in a tooltip.
- The tray has eight icon-only buttons with no labels; meaning comes from tooltips.
- The tool rail's labels are 12 px in light grey on dark grey.
- The on-air state is well marked (red frame, "Ao vivo", timer). Recording is not: the top bar swaps "Saída" for "Gravando" in small grey text.

Capture of the resting state: [estudio-repouso](10-estudio/estudio-repouso-1440x900.png).

## 4. Against current studios

Sources: StreamYard help center ([layouts](https://support.streamyard.com/hc/en-us/articles/13828085960724-Layouts-and-Custom-Layouts), [hotkeys](https://support.streamyard.com/hc/en-us/articles/4409962092948-Hotkeys-on-StreamYard), [scenes](https://support.streamyard.com/hc/en-us/articles/35584990192404-How-to-use-Scenes), [branding](https://streamyard.com/branding)), Restream ([Studio](https://restream.io/studio), [guide](https://restream.io/blog/restream-studio-everything-you-need-to-know/)), and a [2026 comparison](https://marketing.riverside.com/blog/streamyard-vs-restream). Riverside and Zoom Webinars were not checked first-hand in this pass.

**Expected by any host today**

| Capability | StreamYard / Restream | PwStreamer |
| --- | --- | --- |
| Names on screen for each person | Yes | Missing |
| Mute or remove a guest | Yes | Missing |
| A layout with the screen and the guests | Yes | Missing |
| Keyboard shortcuts (mute, scenes, record) | Yes, rebindable | Missing |
| Brand: logo, colour, overlay, background | Yes, as saved brand folders | Partly: the pieces exist, not as a saved set |
| Viewer comments in the studio, shown on screen with a click | Yes | Missing (local chat only, and its list is broken) |
| Scenes that store layout and graphics together | Yes | Missing |
| Recover from a dropped connection | Yes | Missing |
| Backstage | Yes | Yes |
| Banners, ticker, countdown | Yes | Yes |
| Multistreaming with per-channel status | Yes | Yes |
| Local recording | Yes | Yes, one mixed file |

**Nice to have**

- private chat with guests;
- intro video and background music;
- virtual background or blur (today: chroma key only);
- a stream-health meter;
- captions;
- polls and Q&A;
- separate recording tracks, cloud recording;
- reordering people on stage, custom layouts.

## 5. Findings

Severity: P0 misleads or blocks the host's broadcast, P1 makes a task hard or unreliable, P2 is friction. Effort: S hours, M a day or two, L a week or more.

| # | Sev | Area | Finding | Effort |
| --- | --- | --- | --- | --- |
| E1 | P0 | Chat | Sent messages never appear: the list is 0 px tall. | S |
| E2 | P0 | Interface | No "on", "selected" or boundary reaches 3:1; most are 1:1. A host cannot see at a glance that the microphone is live or the offer is showing. | M |
| E3 | P1 | Live | A dropped engine connection ends the whole broadcast with a 6-second notice and no reconnect. | M (notice) / L (reconnect; engine protocol) |
| E4 | P1 | Guests | Screen share removes guests from the program without notice; no layout holds both. | M |
| E5 | P1 | Guests | No names on the picture. | S |
| E6 | P1 | Guests | The host cannot mute or remove a guest. | M (room protocol) |
| E7 | P1 | Guests | A guest removed by a new link still sees "No programa". | S |
| E8 | P1 | Interface | On, selected, ready, warning and action all look the same; recording is barely marked. | M |
| E9 | P1 | Keyboard | No shortcuts; arrows do not move along the scene row. | M |
| E10 | P1 | Customization | Offer, logo placement, camera and teleprompter settings stay in one browser; the scene and what is on the program are lost on every visit. | M (touches `studio_settings`) |
| E11 | P1 | Phone | No "Entrar ao vivo" below `sm`. | S–M |
| E12 | P2 | Scenes | Stopping the screen share changes the program without notice. | S |
| E13 | P2 | Offer | The price applies only on Enter or blur. | S |
| E14 | P2 | Guests | The Pessoas panel clips names and status. | S |
| E15 | P2 | Chat | Messages are lost on reload; moderation mode is fixed. | S–M |
| E16 | P2 | Interface | 26 px buttons; icon-only tray; unavailable scenes at 60% opacity. | S |

## 6. Decisions for the redesign

Taken with the owner before this audit:

1. **Colour: functional roles** on the dark base. Blue for the main action and what is selected, green for ready and on, amber for warnings, red for on air and destructive. This replaces the console's "Voz Única" and narrows "Regra do Ar" to on-air and destructive.
2. **Buttons in three levels:** filled, tonal (a visible fill and border) and quiet.
3. **shadcn/ui as a studio pilot**; the rest of the app keeps its components until the result is seen. The pilot's findings are in section 7.
4. **Mockups first**, on the design canvas, then the build.

Recommended order for the build:

1. E1 and E7 (small fixes).
2. E2, E8, E16: the colour roles and control levels, across the studio.
3. E5, E12, E13, E14.
4. Features the owner picks from the shortlist: names on screen, guest controls (E6), a screen-plus-guests layout (E4), shortcuts (E9), saved looks (E10), live recovery (E3), phone go-live (E11).

E3, E6 and E10 touch the engine protocol, the room protocol or `studio_settings`, so each needs the owner's go-ahead before it starts.

## 7. shadcn/ui pilot

The pilot lives on the branch [`spike/shadcn-estudio`](https://github.com/davidlm24/Streming-App/tree/spike/shadcn-estudio) (commit de264da). It is not meant to be merged. It installs shadcn/ui 4.24 with Base UI (the default since [July 2026](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default)), adds 15 components, and rebuilds one slice of the real studio: the tray, with shadcn's Toggle, Tooltip, Kbd and Button, and the scene row with the same colour roles.

Capture: [piloto-shadcn-estados](10-estudio/piloto-shadcn-estados-1440x900.png). Muted is amber, camera on is green, screen and guides on are blue, recording is red, idle controls have a visible fill and border, and every control has a label.

### What the install does to this app

| Finding | Detail | What the pilot did |
| --- | --- | --- |
| The default `init` is destructive here | It overwrote the app's `--chart-1…5` tokens, changed `--font-sans` to Geist, and added global rules (`* { border-border outline-ring/50 }`, `body { bg-background }`) that would restyle every screen. | Reverted the stylesheet and integrated by hand: only `tw-animate-css` and `shadcn/tailwind.css` are imported, and shadcn's variables point at the app's own roles. No radius, font or global rule changes. |
| File names collide | shadcn writes `components/ui/button.tsx`; the app has `src/components/ui/Button.tsx`, and Windows ignores case. | Components go to `src/components/shadcn/` (`components.json` aliases). |
| `dark:` variants | They expect a `.dark` class the app does not use. | `@custom-variant dark` now means "inside the console". |
| Injected `<style>` | Base UI's ScrollArea and Select insert a `<style>` element, which production's `style-src 'self'` would block. | Not used in the slice. For the build: wrap the studio in Base UI's `CSPProvider disableStyleElements` and add its one scrollbar rule to the app's stylesheet. |
| Popups leave the console scope | Tooltips, menus and dialogs render at the end of `<body>`, outside `[data-surface="console"]`. In the dark theme they look right; in the light theme they would take light tokens inside a dark studio. | For the build: give popups a container inside the console, or mark the popup with `data-surface="console"`. |
| Control sizes | shadcn's defaults are 24–36 px tall; the app uses 44 px targets. | The pilot's tray controls are 64 × 56 px (44 × 44 on phones). Every size variant needs the same treatment. |

### Measured

| | Before | Pilot |
| --- | --- | --- |
| Tray button **on**: border against the tray | 1.00 | 3.95 (green), 7.25 (blue), 5.69 (red) |
| Tray button **muted**: border against the tray | 1.00 | 4.27 (amber) |
| Tray button at rest: border against the tray | 1.00 | 2.31 |
| Icon and label against the button | 6.7–14.2 | 5.0–10.6 |
| Studio script (gzipped) | 59.2 kB | 105.8 kB (+46.6 kB) |
| Shared stylesheet (gzipped) | 19.5 kB | 25.9 kB (+6.4 kB) |
| Main script (gzipped) | 150.4 kB | 151.2 kB |

- **Production build under the real CSP:** no violations and no injected styles with Toggle, Tooltip, Kbd and Button.
- **Keyboard:** Tab reaches the tray, the tooltip opens on focus and shows the shortcut hint ("Microfone M"), Space toggles.
- **Repo checks:** contrast, icons, labels, CSS lint and CSP pass. The design-debt check flags two custom font sizes in the pilot's labels; the build would use `text-xs`.
- **Phone (390 px):** the tray fits in one row with icon-only controls; no sideways scroll. Capture: [piloto-shadcn-390](10-estudio/piloto-shadcn-390x844.png).
- **Not tested:** Dialog, DropdownMenu, Select, Slider, Tabs and ScrollArea were installed but not put on screen; Safari and Firefox; a screen reader.

### Decision

**The contrast problem is fixed by the colour roles, not by the library.** The same tokens applied to the app's own buttons would give the same picture. What shadcn adds is behaviour the app's 17 hand-made components lack: tooltips, sliders, selects, popovers, toggle groups and tested keyboard handling, at a cost of about 47 kB gzipped on the studio's own script.

**Recommendation: adopt shadcn in the studio, with exclusions.**

- **Use it for** the studio's controls: Toggle, ToggleGroup, Tooltip, Slider, Select, Popover, DropdownMenu, Tabs, Switch.
- **Keep the app's own** Modal, ConfirmDialog, Toast and the `.btn` button for now. They are shared with the rest of the app and work; replacing them is the whole-app decision, to take after the studio ships.
- **Conditions:** hand integration as in the pilot (never the default `init`), `src/components/shadcn/`, the CSP provider, popups scoped to the console, and 44 px targets.

## 8. Mockups

On the [design canvas](https://claude.ai/artifact/PrSqLxiHs5VjgG1E1ZeQCD#page-estudio2), page "Estúdio v2". Sources are in [07-directions/](07-directions/) (`E-*.dc.html`); the images below are local renders of the same files.

| Artboard | Shows |
| --- | --- |
| [Papéis de cor e níveis de botão](10-estudio/mockup-papeis-de-cor-1440x740.png) | The four colour roles, the three button levels, and the microphone before and after |
| [Estúdio · ensaio](10-estudio/mockup-estudio-ensaio-1440x900.png) | Off air: a muted microphone in amber, the checklist with one pending item, shortcut hints |
| [Estúdio · ao vivo](10-estudio/mockup-estudio-ao-vivo-1440x900.png) | On air with a guest on stage, recording, the offer showing, signal health, a viewer comment |
| [Estúdio · celular](10-estudio/mockup-estudio-celular-390x844.png) | The phone, on air, with guest controls |

**Colour roles (console):**

| Role | Fill | Border | Ink | Used for |
| --- | --- | --- | --- | --- |
| Blue | `#2C5FB0` | `#7FAAEC` | white | Main action; what is selected or switched on (scene, tool, offer, guides) |
| Green | `#10301F` | `#1F8A55` | `#3DD68C` | Microphone and camera on; channel ready or on air; good signal |
| Amber | `#33260A` | `#A87514` | `#F5B83D` | Pending: muted, missing key, channel not answering |
| Red | `#D91F2D` | `#F4666A` | white | On air, recording, end and delete |
| Tonal (rest) | `#2C2C30` | `#545558` | `#E0E0E2` | Every ordinary control |

Each state also carries an icon and a word, so colour never speaks alone.

**Drawn in the mockups but not built today** (each is a feature for the owner to accept or drop):

- names on the picture for every person;
- mute and remove buttons per guest;
- keyboard shortcuts, shown as key hints on the controls;
- a signal-health reading while on air;
- viewer comments from the channels, with "Mostrar no palco";
- "Entrar ao vivo" and "Encerrar" on the phone.

