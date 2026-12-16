# PwStreamer redesign: visual directions

**Phase 2 of the [redesign brief](05-PRODUCT-REDESIGN-BRIEF.md) (step 2 of 7) · 16 December 2026 · Baseline [22f2677](https://github.com/davidlm24/Streming-App/commit/22f267748fe19ffcc940ea16a98dcafe49eb9798)**

Four directions for the homepage, the dashboard and the studio, each shown on desktop and phone. A, B and C came first; D was drawn from the owner's feedback on them. They are mockups: no application code changed. One direction is to be picked before step 3 applies it to the shared primitives and tokens.

The mockups live on a design canvas, private to the account owner: <https://claude.ai/artifact/PrSqLxiHs5VjgG1E1ZeQCD>. The canvas sources are kept in [07-directions/](07-directions/) as a record. They are the canvas's own files and do not open on their own in a browser.

## What is the same in A, B and C

- **Identity.** The existing name, logo, Inter for text, Poppins inside the logo only, and the colour tokens of `src/index.css`. The brand blue fills the one action of a screen, and carmine means on air.
- **Scenario.** One webinar, "Aula aberta: precificação para confeitaria", today at 20:00. It was planned for YouTube and Facebook, and Facebook has no stream key. A guest is on stage, a PDF slide is in the program and a QR offer is showing. All of it is sample data.
- **Stage picture.** One drawn stage (`Palco.dc.html`) is reused in every screen, so only the interface around it differs.
- **Structure from the brief.** The homepage leads with the show and a 40-second walkthrough. The dashboard has a main event area and a readiness column that separates channels, transmission and devices. The studio has five tool groups (Preparar, Pessoas, Apresentar, Personalizar, and Comunicação, labelled "Conversa").
- **Honesty.** Plans and limits come from `src/lib/plans.ts`. No testimonials, usage numbers or checkout. Channels are described as RTMP with server and key.

## The directions

| | A · Sala escura | B · Mesa de transmissão | C · Palco aberto |
| --- | --- | --- | --- |
| Idea | A dark room where the picture is the only light | The product as broadcast equipment | A stage the host is walked onto |
| Structure | 1px lines, no cards | Tonal panels on a grid, each with a header | Soft cards with large radii and shadow |
| Type | Large, quiet display headlines | Compact, with mono for every measure | Larger body text, friendlier sentences |
| Shape | Pill actions, 10–12px frames | 6–10px everywhere | 14–28px everywhere |
| Density | Low | High | Low to medium |
| Workspace theme | Dark by default | Dark by default | Light by default |
| Studio | Biggest stage, a slim tool rail, a floating tray | Sources column, docked controls, per-channel list, status bar | Labelled round controls, a people column, guidance in sentences |

### A · Sala escura

The closest evolution of the shipped system ("O Lançador"): it keeps the line-not-card rule and the scarce colour, and adds the cinematic scale the brief asks for.

- **For:** lowest risk and least rework in step 3. The stage gets the most room of the three.
- **Against:** it is the least changed, so the redesign may read as a refinement. State is said in sentences, which takes more reading than B's instruments.

### B · Mesa de transmissão

Every state has a labelled place: a destinations table that says who receives the live, a per-channel list in the studio, and a status bar that stays after a toast is gone.

- **For:** the strongest answer to the baseline's findings about hidden state (channels, recording, what is on air). It suits a returning producer.
- **Against:** the smallest stage of the three and the most to learn. It can intimidate a first-time webinar host, who is the brief's first audience.
- **Rule changes it needs:** panels with headers replace the line-not-card rule, and control radii drop from 16px to 6–10px.

### C · Palco aberto

Written for the host who is not a producer: numbered steps, labels under every control, and sentences that say what the audience sees.

- **For:** the easiest first session. Its light workspace suits long daytime use, and its controls have the largest touch targets.
- **Against:** the lowest density, so more scrolling and fewer things visible at once in the studio. Icon-only tool tabs hide four of the five group names.
- **Rule changes it needs:** cards and shadows replace the line-not-card rule, the body size rises from 14px to 16–17px (a fifth size), and the light theme becomes the default.

### D · Preto limpo (added after feedback)

Feedback on A–C, 16 December: the colour palette did not please, B's squarer shapes did, and the result should be darker, cleaner and more current in layout, effect and structure, with a more streamlined interface.

- **Palette.** A true near-black with neutral greys replaces the blue-grey ramp. Selection is white on a faint white fill, not a blue fill, so colour is left to the one action and to the on-air red. The accent is a switch on the canvas (brand blue, violet, green or white).
- **Shape.** Close to B's, rounded one step after a second round of feedback: 10px controls, 12–16px containers.
- **Structure.** No boxed panels with header bars: regions are split by faint lines and labelled in small text. The studio has two columns, not B's three, so the stage is larger. B's channel panel and footer become one status line.
- **Effect.** A translucent control bar with blur, a soft glow around the stage while on air, a gradient glow in the top-right corner of every screen (the accent blending into the logo's violet) and a hairline gradient border on the poster.
- **Sample show.** D uses a neutral stage picture (`Palco2.dc.html`) in place of the beige and orange one.
- **Against:** it moves furthest from the shipped tokens. The neutral ramp, the white selection and the corner glow are all new, so step 3 would rewrite the colour tokens of all three themes. Its light workspace theme is drawn only for the dashboard.

## What the mockups do not show

- Each homepage shows the hero, the walkthrough and four or five sections. Estúdio, Ferramentas and the full FAQ follow the same pattern in each direction.
- The dashboards have a light/dark switch (the canvas's Tweaks). The studios have an on-air/rehearsal switch. Other states (loading, failure, empty account) are not drawn.
- The presenter and guest are drawn silhouettes, standing in for real camera pictures.
- Checked by looking at the rendered canvas in Chromium at desktop width. The phone dashboards and two of the phone homepages were checked only at overview scale. Contrast was chosen from the token pairs the repository already verifies, and was not measured again.

## Decision

**Direction D was chosen on 16 December 2026.** Step 3 applies it to the shared primitives and tokens and documents both workspace themes and the console. The landing page tools are in [08-LANDING-TOOLS.md](08-LANDING-TOOLS.md).
