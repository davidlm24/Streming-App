# PwStreamer interface v3: research, audit, design system proposal and rollout plan

**18–20 December 2026 · proposal and mockups only, nothing in the application changed**

## Context

The owner finds the whole interface generic and AI-generated; the buttons are the clearest example. This applies to direction D (on `main`) and to the "Estúdio v2" mockups from the last round. The brief asks for five steps: research, audit, a design system proposal with mockups, a plan, then a tiered build. **Visual layer only:** no data logic, auth or storage changes.

This document holds steps 1 to 4. The mockups are on the design canvas and rendered below. No app code is touched until the owner approves them.

Decisions carried over from earlier rounds: functional colour (red, green, amber as states), mockups before code, the app's own components (shadcn stays a separate decision; it would add behaviour and about 47 kB).

## Step 1: research

Fact = stated by the linked source. Inference = my reading. Product details I could not confirm this session are marked.

| # | Pattern | Source product | Why it works |
| --- | --- | --- | --- |
| 1 | **Two monitors: edit on the left, live on the right**, and one "Transition" swaps them | OBS Studio Mode (fact, [OBS overview](https://obsproject.com/kb/obs-studio-overview)) | The operator always knows which picture the audience sees. |
| 2 | **Tally colours: red is program, green is preview**; the Stream and Record buttons turn red while active | vMix (fact from user forum, [thread](https://forums.vmix.com/posts/t8582-GreenPreview-----RedProgram)) | Red means one thing only: output is live. Inference: this is why red must not be reused for errors. |
| 3 | **One key in one place changes role with the state:** Go Live becomes Finish; in record-only mode it becomes Record | Ecamm Live (fact, [Ecamm support](https://support.ecamm.com/en/articles/3370127-using-elgato-stream-deck-with-ecamm-live)) | The highest-stakes action never moves. Inference: it needs a guard, or a reflex double-tap ends the show. |
| 4 | **Optional confirmation before starting or stopping a stream**; users report hotkeys bypass it | OBS (user reports, [forum](https://obsproject.com/forum/threads/start-stream-needs-a-confirmation-dialog.57145)) | Guards the two irreversible moments. The bypass is the cautionary part. |
| 5 | **Ending names the consequence:** "End meeting for all" or "Leave meeting" | Zoom ([host controls](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0065164)) (fact) | The button says who is affected, so nobody ends a session by mistake. |
| 6 | **A countdown before recording starts** (5 s, can be turned off) | Riverside (fact, [support](https://support.riverside.com/hc/en-us/articles/13064972704925-Turn-off-recording-countdown)) | A short armed state gives time to abort and cues everyone at once. |
| 7 | **A health indicator pinned at the top, with the error in words beside it**; red is critical, yellow is moderate | YouTube Live Control Room (fact, [YouTube Help](https://support.google.com/youtube/answer/3006768)) | State is always visible and never colour alone. |
| 8 | **Per-person progress as a number** (upload % beside each participant) | Riverside (fact, [support](https://support.riverside.com/hc/en-us/articles/5287442440093)) | The host sees who has a problem without opening anything. |
| 9 | **Backstage and stage are separate places**, with "Add to stage" and per-guest mute in a People tab | StreamYard (fact, [People tab](https://support.streamyard.com/hc/en-us/articles/39042290705300-Using-the-People-Tab-in-StreamYard), [guest instructions](https://support.streamyard.com/hc/en-us/articles/360043291612-Guest-instructions)) | Being in the room and being on air are different states with different controls. |
| 10 | **"Go Live" fixed in the upper right; the preview must appear first** | StreamYard ([create a stream](https://support.streamyard.com/hc/en-us/articles/10770740689044-How-to-Create-a-Live-Stream)), YouTube ([encoder guide](https://support.google.com/youtube/answer/2907883)) (facts) | A fixed corner for the live action; you see the picture before you send it. |
| 11 | **A left sidebar for the areas of the product; tabs inside the live room** (Stream, Manage) | Restream ([analytics guide](https://restream.io/blog/how-to-monitor-the-quality-of-live-streaming/)), YouTube ([manage settings](https://support.google.com/youtube/answer/9854503)) (facts) | Leaves the full width for the work; the nav never competes with the stage. |
| 12 | **Panels are docks:** each has a header, can be rearranged, and chat sits beside the activity feed | OBS docks ([obsproject.com](https://obsproject.com/)), Twitch Stream Manager ([help](https://help.twitch.tv/s/article/stream-manager)) (facts) | Dense tools stay legible when every region has a name and a boundary. |

- **Phones:** Zoom's mobile app shows "Recording" in the top-left corner, and tapping it pauses or stops (fact, [Zoom](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0062627)). The status doubles as the control.
- **Standards:** colour cannot be the only signal (WCAG 1.4.1), control states need 3:1 (1.4.11), targets at least 24 px (2.5.8) ([W3C](https://www.w3.org/TR/WCAG22/)).
- **Inference, not sourced:** these tools use neutral dark surrounds so the picture's colour reads true, and monospaced numerals for timers and bitrates.
- **Not confirmed this session:** Twitch Studio's desktop interface, each product's typography, and StreamYard's end-of-broadcast confirmation.

## Step 2: what makes the current app look generic

Screenshots (taken 16–18 December from the code now on `main`; not re-run for this plan): [landing](09-reauditoria/site-inicio-1440x900.png), [dashboard](09-reauditoria/painel-populado-sem-plano-1440x900.png), [settings](09-reauditoria/configuracoes-1440x900.png), [studio](10-estudio/estudio-repouso-1440x900.png).

1. **Layout:** every page is a narrow centred column with large empty margins: header, title, hairline, sections. A production tool uses the width.
2. **Navigation:** a top bar of text links, like a marketing site. There is no fixed place for the live state, and the studio is a separate world.
3. **Colour:** near-black neutrals, one saturated blue and a violet corner glow. This is the default dark SaaS palette. Every state is grey.
4. **Type:** Inter for everything at 12–14 px, with a huge tight headline on the landing. Timers, prices and status have no voice of their own.
5. **Spacing:** one airy 24/32 px rhythm on the app pages, while the studio is cramped. Density does not follow the task.
6. **Radii:** 10, 12 and 16 px on everything: buttons, fields, cards, the stage, dialogs.
7. **Shadows and gradients:** the corner glow, an inset highlight on buttons, the gradient logotype, blurred sticky headers.
8. **Icons:** stock Lucide at its default weight, used as decoration beside labels, and alone (with no label) in the studio tray.
9. **Cards and lists:** rounded bordered frames on the landing; settings rows with a chevron; hairline-separated sections.
10. **Forms:** black wells with 12 px corners and borders at 1.5:1; a pill-shaped segmented control.
11. **Buttons:** the blue fill plus ghost outline pair, 26 px tall in the studio; a toggle that is on looks like one that is off (1.0:1).
12. **Status:** pills and 6-second toasts. State is transient where it should be permanent.

## Step 3: proposed system, "Sala de controle"

One idea: **the app is a control room.** State is always on screen in words; controls are keys with lamps; numbers are readouts. Each rule below traces to a pattern above.

**Foundations**

| | Proposal |
| --- | --- |
| Colour | Graphite surfaces in four steps, separated by tone and 1 px lines. Signal colours are used as **lamps and readouts, not as tinted pills**: red = on air and recording only (pattern 2), green = ready and live input, amber = pending, blue = the main action and what is selected. Danger for delete and form errors is red text with a glyph. Light theme: paper white, same lamps. |
| Type | **IBM Plex Sans** for text, **IBM Plex Sans Condensed** in small caps for legends (panel titles, key labels, table headers), **IBM Plex Mono** for every readout (timers, counts, prices, bitrates). One family in three widths. Scale: 12, 13, 14, 16, 20, 28, 40. |
| Spacing and grid | 4 px base. Shell: left rail (64 px, 208 px expanded) + content on 12 columns, left-aligned, up to 1320 px + optional 320 px inspector + a 32 px status bar. Dense in the studio and in tables, relaxed in forms. |
| Radius | 2 px lamps and legends, 4 px keys and fields, 6 px video tiles, 8 px panels and dialogs. No pills. |
| Elevation | None on controls or cards. One shadow, for floating layers only. No glow, no gradients, no blur. |
| Motion | 90–120 ms for state changes; nothing decorative. "Connecting" is a 1 Hz stepped lamp; with reduced motion it becomes a static half-lit lamp plus the word. |
| Icons | Lucide stays (no new dependency) at one weight and two sizes, always with a label except in the phone control bar. State uses five shape glyphs (● on, ◐ connecting, ▲ warning, ■ recording, ✕ error), so it never depends on colour (pattern 7). |

**Components**

- **Buttons as keys:** primary (solid, one per region), secondary (tonal face with an edge line), ghost (text), destructive (red outline; solid only in the confirm step), icon-only (phone bar only).
- **Toggle key:** a lamp bar on its top edge that lights when on, plus an icon and word change ("Mudo").
- **Live key:** a guarded key in the fixed top-right corner (patterns 3, 4, 10). On air it becomes a red readout, "NO AR 12:47", and "Encerrar" is a separate key that names the consequence (pattern 5).
- **Status bar:** always visible at the bottom of the app (patterns 7, 11): on-air state, next webinar, channels, devices; in the studio, signal health.
- **Control bar:** docked under the stage, in labelled groups (Captura, Saída, Sala) instead of a floating pill.
- **Panels as docks:** a header strip with a legend and actions (pattern 12). They replace cards.
- **Video tiles:** name tag, a red tally frame when in the program, a microphone lamp, backstage and stage as separate groups (pattern 9).
- **Also specified:** inputs, switch (rectangular, with I/O), tabs, segmented keys, tables and lists (44 px rows, mono numerals), status readouts, dialogs, toasts (errors persist until dismissed).
- **States for each:** default, hover, focus-visible (2 px ring, offset), active (1 px press), disabled, loading, error, empty, overflow, on-air.

**Rules, and what is never allowed**

- Red only for on air, recording and destructive. Never for decoration or selection.
- State is always a glyph and a word, plus colour.
- One primary key per region. No pills, gradients, glow, blur, or tinted badge with a border.
- A status readout never looks like a button; a button never looks like a status.
- Touch targets 44 px. Contrast: 4.5:1 for text, 3:1 for every state and boundary.

**Mockups** are on the [design canvas](https://claude.ai/artifact/PrSqLxiHs5VjgG1E1ZeQCD#page-v3), page "Sistema v3". Sources: [07-directions/](07-directions/) (`V3-*.dc.html`). The images are local renders of the same files.

| Artboard | Shows |
| --- | --- |
| [Componentes e estados](11-sistema-v3/componentes.png) | Keys in six states, toggle keys, the live key and its phases, status readouts, fields, switch, segmented keys, tabs, scene tiles, docks, the empty state, the persistent notice, video tiles, the rules |
| [Estúdio · ensaio](11-sistema-v3/estudio-ensaio.png) | Off air: a muted microphone as a pending item, the checklist, the docked control bar in three labelled groups |
| [Estúdio · no ar](11-sistema-v3/estudio-no-ar.png) | On air: the red readout and tally frame, recording, the offer on, stage and backstage as separate groups, the status bar |
| [Estúdio · celular](11-sistema-v3/estudio-celular.png) | 375 px, on air, with "Encerrar" and the people list |
| [Painel](11-sistema-v3/painel.png), [tema claro](11-sistema-v3/painel-claro.png), [celular](11-sistema-v3/painel-celular.png) | The left rail, docks in place of the centred column, the channel table, the status bar |
| [Ajustes](11-sistema-v3/ajustes.png), [celular](11-sistema-v3/ajustes-celular.png) | Section nav, docks with rows, the rectangular switch and segmented keys |

**Palette as drawn, with measured contrast** (dark; the light theme passes the same checks):

| Token | Value | Check |
| --- | --- | --- |
| Surfaces: page, surface, panel, key | `#0E0F11`, `#15171A`, `#1C1F23`, `#272B31` | Tone steps plus 1 px lines |
| Key edge | `#6B737D` | 3.7:1 on the surface, 3.4:1 on a panel |
| Ink: high, body, low, dim | `#F2F4F5`, `#D5D9DD`, `#A3ABB3`, `#868F98` | 16.3, 12.7, 7.7 and 5.5:1 on the surface |
| Primary blue | `#2E6BE6` | White text 4.8:1; 3.7:1 against the surface |
| On-air red | `#D92B22` | White text 4.9:1; 3.7:1 against the surface |
| Lamps: blue, green, amber, red | `#6FA0FF`, `#3DDC84`, `#F5B83D`, `#FF6B63` | 5.1 to 8.0:1 against a key |

**Drawn in the mockups but not built today** (each needs the owner's yes; none is in tiers 1 or 2 unless accepted):

- the 3-second countdown before going live;
- "Encerrar" on the phone;
- stage and backstage as separate groups with names on the picture;
- the always-visible status bar and its readouts.

## Revision: v4 (20 December)

The owner reviewed v3 and asked for a more streamlined interface, cleaner buttons, rounder corners, and Magic UI as the reference for the design language. v3 had over-corrected into hard edges. v4 redraws the same nine screens.

Chosen by the owner for this round: a few effects, each with a job; the main button stays brand blue; IBM Plex Sans and Mono stay, without the condensed small-caps labels.

From Magic UI ([component index](https://magicui.design/docs/components)): Dock, Border Beam, Shimmer Button, Magic Card's spotlight, Number Ticker and Dot Pattern. Its base look (near-black surfaces, hairline borders, 12–16 px cards, flat buttons, pill badges) is from my knowledge of the site and was not re-verified.

| | v3 | v4 |
| --- | --- | --- |
| Corners | 2, 4, 6, 8 px | 10 px buttons and fields, 14 px tiles and toggles, 16 px cards and the stage; status chips are pills |
| Buttons | Bright edge, 3 px lip | Flat. Primary solid blue; secondary a faint fill with a hairline; ghost text only; destructive red text on a faint red fill, solid only in the confirm step |
| Toggles | Key with a lamp bar | A rounded icon button in a dock, the word under it, and a dot when on |
| Regions | Docks with header strips and small-caps legends | Plain cards with the title inside; sentence-case labels |
| Status | Square readouts; a status bar on every page | Pills with a shape and a word; one pill in the top-right of app pages; one quiet status line in the studio |
| Navigation | Wide labelled rail | A slim icon rail with labels under the icons, on every page |
| Studio controls | A bar in three boxed groups | One floating dock, grouped by hairline dividers |

**Effects, each with a job.** All stop under reduced motion (checked: the beam becomes a static red ring, the shimmer is removed, the on-air dot stops pulsing).

| Effect | Where | Job |
| --- | --- | --- |
| Border beam, red | Around the stage, only on air | Says "on air" from across the room |
| Shimmer | "Entrar ao vivo" only | Marks the one high-stakes action |
| Dock | Studio controls | One calm place for every capture control |
| Spotlight | Clickable dashboard cards | Shows what is clickable |
| Dot pattern, very faint | Page background | Texture for the empty dark |

The number ticker for timers is specified but not drawn (a still image cannot show it). The v3 rule "no glow, gradients or pills" becomes: light and gradients only in the places above, never as decoration.

**Mockups:** [design canvas](https://claude.ai/artifact/PrSqLxiHs5VjgG1E1ZeQCD#page-v4), page "Sistema v4" (v3 stays on its own page). Sources: `07-directions/V4-*.dc.html`.

| Artboard | Render |
| --- | --- |
| Components and states | [componentes](11-sistema-v4/componentes.png) |
| Studio, rehearsal | [estudio-ensaio](11-sistema-v4/estudio-ensaio.png) |
| Studio, on air | [estudio-no-ar](11-sistema-v4/estudio-no-ar.png) |
| Studio, phone | [estudio-celular](11-sistema-v4/estudio-celular.png) |
| Dashboard | [painel](11-sistema-v4/painel.png), [light](11-sistema-v4/painel-claro.png), [phone](11-sistema-v4/painel-celular.png) |
| Settings | [ajustes](11-sistema-v4/ajustes.png), [phone](11-sistema-v4/ajustes-celular.png) |

**Palette as drawn (dark), measured:** page `#09090B`, card `#111113`, dock `#17171A`; text `#FAFAFA`, `#D4D4D8`, `#A1A1AA`, `#8D8D97` (18.1, 12.8, 7.4 and 5.7:1 on a card); primary blue `#2E6BE6` (white text 4.8:1); on-air red `#D92B22` (white text 4.9:1); state text on its own tint: green 8.4, amber 8.3, red 6.6, blue 7.5:1; field and switch outlines `#63636E` (3.2:1 on a card). The light theme passes the same checks after its green was darkened to `#0A6B39`.

**Different from the plan for this round:** the rail is slim on every page (the plan kept it wide on the dashboard); the countdown before going live is not drawn, since it is a behaviour change the owner has not accepted.

## Step 4: plan

1. **Mockups:** done (above). Waiting for the owner's approval.
2. **Tier 1, tokens and components** (branch `feat/ds-v3-tokens`, Opus): `src/index.css` (tokens, fonts, `.btn`), `src/components/ui/*` (17 primitives), `scripts/contrast-gate.mjs`, `DESIGN.md`, `.impeccable/design.json`, `design-system/`.
3. **Tier 2, screens, one branch per group** (Opus):
   - shell (rail and status bar: `App.tsx`, `AppHeader.tsx`);
   - dashboard, channels, webinars;
   - settings, plan, account, admin;
   - studio and guest room, including the chat list that renders at 0 px;
   - public site and sign-in.
4. **Tier 3, data or auth:** nothing in this plan. Candidates from the audit (settings that follow the account, guest mute, live reconnect) are separate tasks, only if asked.
5. **Does not change:** routes, data, auth, storage, the engine, the room protocol, copy (except labels a new control needs), the logo.
6. **Risks:** three web fonts can slow the landing (measure LCP; subset and preload); every contrast pair is re-derived; `DESIGN.md` is rewritten for the third time this month; the design-system artifact drifts until the owner republishes it; the studio is dense, so regressions are likely there.

## Verification (each tier)

- `npm run verify`, `ds:check`, `test:servidor`, `test:motor`, `build`.
- Headless Chrome at 375, 768 and 1440 px, dark and light: every component state, keyboard paths, accessible names, reduced motion, measured contrast, no sideways scroll.
- Studio: a live to a local receiver with recording on and a guest on stage; every visible control exercised.
- Lab LCP and CLS on the landing against `main`.
- Reported each time: files changed, commits, risks, and what could not be tested (Safari, Firefox and a screen reader are not on this machine).
