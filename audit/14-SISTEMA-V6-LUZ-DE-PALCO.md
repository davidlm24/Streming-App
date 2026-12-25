# Sistema v6 · Luz de palco

25 December 2026 · proposal, with clickable mockups · no app code was changed

This is the design system proposed in answer to the [studio design audit](13-STUDIO-DESIGN-AUDIT.md). The owner asked for "a unique design system, using blur backgrounds, and gradients in some elements", chose to reshape the controls as well as the surfaces, and asked to see the dashboard in the same system. The v5 layout and every behaviour stay as they are.

Mockups: page "Sistema v6" of the [design canvas](https://claude.ai/artifact/PrSqLxiHs5VjgG1E1ZeQCD#page-v6), twelve artboards, listed [below](#the-mockups). They went through three rounds of independent review and three checks of the last changes; [what the reviews changed](#what-the-reviews-changed) says what each one did.

**One decision is the owner's: where the room's light comes from.** The three options are drawn side by side and compared [here](#the-decision-which-light).

![Today and the proposal, both on air](14-sistema-v6/1-antes-depois.png)

## The idea

A studio is a dark room lit by its stage. The room is neutral black, and colour arrives as light: from behind the picture on the program, and from the red of being on air. Panels are smoked glass, thinner on the side that faces the stage, so the light shows through there. Only keys are solid, because you press what is solid.

There is one emitter of light, the stage. Nothing else glows: not a lamp, not a key, not a sign, and not the on-air frame. That single rule is what keeps this from being "dark glass with glow".

Blur and gradients each get a job:

| Element | Its job | Where |
| --- | --- | --- |
| Blur, as light | The soft field behind the panels: the room lit by the stage | Behind the islands, never over the picture |
| Blur, as glass | Shows that something floats over what is behind it | Menus and notices only |
| Gradient, as thickness | The glass of an island is thinner toward the stage | Every island |
| Gradient, as edge light | Replaces the flat 1px border; says where the light comes from | The stage-facing rim of each island |
| Gradient, as relief | Makes a key look pressable | Every solid key |
| Gradient, as the brand | The promise of going live | The launch key "Entrar ao vivo", the frame while it connects, and the logo. Nowhere else |

## What changes for the eye

Each move answers one theme of the audit.

| Audit theme | Today | v6 |
| --- | --- | --- |
| No material, no light | Three flat greys with a thin border | A dark room, a light behind the picture, smoked-glass islands with a lit rim, real glass on what floats, solid keys with a side |
| One "selected" look for four meanings | Navy fill with a blue outline, everywhere | Open (where I am): a bar of ink at the tab's edge. Chosen (a setting's value): the blue tint. In the program: a white bar under the thing's own picture. On air: that bar turns red |
| On air is a 2px line; a drop is the quietest state | A ring and a small pill | A red frame, a red plate with the largest number on screen, and a red bar under everything the public sees. On a drop the light goes out, the frame is reduced to four corner brackets, a plate says when it fell and the signal path shows where |
| One tile, 17 times | Icon over a label in a rounded square | Four shapes: scene keys (small monitors), instruments that lead with their reading, a tools rail of names with live readings, rows with a latching key |
| Cards in cards with switches | Bordered card, title, grey line, switch | A row led by a miniature of the thing itself, with a key that latches: "Pôr no programa", "No programa", "No ar" |
| Borrowed effects | Looping shine, border beam, blinking dot | None of the three. The launch key is still; the clock ticking is the liveness |
| Stock icons | Lucide outlines | Nineteen glyphs drawn like the scene diagrams: solid masses with cut-outs. The studio's tools have no icon at all |
| Preparar is a settings list | Check, label, value, chevron | The path of the signal: sources join a bus, the bus feeds the program, the program feeds each channel |

## The decision: which light

The room has one soft field of light behind the frame, in the frame's own shape, falling off with distance. Three sources are drawn on the same screen (artboards 1 to 3). All three share one ceiling, are off when the live drops, never cover the picture, and are replaced by a solid twin on phones.

| | A · from the picture | B · from the show's colour | C · from the brand |
| --- | --- | --- | --- |
| Where the colour comes from | A small, blurred copy of the program, reduced to its colour | The colour the creator picked for their graphics | The logo's three colours, fixed |
| The room in these mockups, on average (share of white) | 0.51% | 0.98% | 1.19% |
| Its brightest point | 1.73% | 1.46% | 1.87% |
| The on-air frame against the room | 3.1:1 or more | 3.2:1 or more | 3.0:1 or more |
| What the room looks like | Uneven: lit beside what has colour, unlit beside the black of the picture | An even wash | An even wash |
| With no setting touched | Lit by whatever is on the picture | Almost unlit: the default colour, Grafite, gives 0.4% and no hue | Lit, the same for everyone |
| Different for each account | Yes, and for each scene | Only for accounts that picked a colour | No |
| Cost while live | A tiny copy of the picture a few times a second, and its level | None | None |
| What can go wrong | It changes with every cut, so its level has to fall at once and rise slowly or the room swells. A red picture lights the room red, in rehearsal too. A show of grey or dark slides would get a grey room unless the app weighs colour better than the mockups do | A red or pink show colour sits beside the on-air red | It is the closest to a generic coloured glow |

![The three lights on the same screen, and light A again in another scene](14-sistema-v6/2-tres-luzes.png)

Numbers are from the final renders at 1440 × 780; the unlit room is 0.18%. The three are levelled on purpose, so the choice is about where the colour comes from and not about strength. A reaches the same peak as the others and is half as bright on average on this screen, because its light is local.

**Recommendation: A.** It is the idea itself, the stage lighting the room, and the most distinctive of the three. It works from the first minute for every account, with nothing to set: across the six scenes of this live the room averages between 0.45% and 0.8% of white. A white slide gives only a faint grey (0.5% to 0.7%), and the room is dark only when the host is alone with the camera off. A grey or dark slide is the weak case: the mockups' filter lets grey through, so such a show would light the room in grey, as strongly as a coloured picture. The app's version should weigh each pixel by how colourful it is, so that grey adds as little as white. Its price is that it is the quietest of the three on average, that it is uneven, and that it is the only one that needs work while live: a small copy of the picture and a level that is smoothed. B is the one to choose for an even, steady wash that is stronger on average, knowing that it appears only after the creator picks a colour: with the default it is almost unlit, so it needs a rule for those accounts and for red or pink colours. C is the simplest and the least personal. A and B could also be combined later (the show's colour as a steady base, the picture on top); that is not drawn and would need its own share of the ceiling.

An earlier draft of this write-up recommended B, on the argument that A gives almost nothing beside a slide. That was true before the lights were levelled and is not true now: the slide scenes are among A's brightest (0.7% on average). The last review caught it.

## Foundations

### Ground and light

- **Poço (the well).** The area around the picture: neutral near-black (`#060607`), no tint. The greys stay neutral, as chosen in direction D; colour is never paint.
- **Luz (the light).** One field, one source, as chosen above.
- **One ceiling in the studio, whatever the source.** Beside the frame the room does not pass 1.9% of white once the picture has settled. While the picture moves it is held under it too: the last check recorded 345 changes of picture, found one kind (the host alone, between two scenes) that touched 2.0% for a tenth of a second, and with the margin widened afterwards that one measures 1.8%. That is the level at which the on-air frame still holds 3:1 against the room by itself, and it leaves the quietest text far above 4.5:1. A page without a frame, such as the dashboard, keeps the looser limit that protects text: 4%.
  - **A follows colour, not brightness.** A filter keeps the hue of each pixel, raises its saturation and makes bright pixels transparent, and the copy has no black of its own. So black adds nothing, white adds only a faint grey, and a face or a coloured graphic tints the room.
  - **A's level belongs to the system.** The brightest point of the room is brought to the ceiling, by at most three times. When the picture changes, the level falls at once to the lowest of the pictures involved, less a margin while something travels, never rises above what it is at that moment, and rises slowly once the picture has settled. A graphic that only appears or leaves moves nothing, so it gets no margin. In the mockups the level was measured for 96 pictures (six scenes, who is on stage, the banner, the camera) at every window size drawn: the brightest point is between 1.6% and 1.8%, except where the three-times limit stops it (the host alone with the camera off, 0.2% to 1.4%) and with the offer on, which the table does not know and where it can stop at 1.5%.
  - **B is capped by the recipe, not by the sample.** Whatever colour arrives is clamped in lightness and chroma before it is used. With the app's six show colours the room peaks between 0.51% (Grafite) and 1.73% (Verde); a cyan from the picker, the worst hue for this recipe, reaches 1.87%.
  - **C is fixed**, so its level is the one measured.
- **Limits, whichever source.** Never over the picture. Off when the live drops. Absent on phones and in the solid twin. The light only adds. In the mockups its copy of the picture has no black of its own; in the app the copy is a video frame, so black has to be made transparent there, or it would darken the room.

### Materials

| Material | Job | Recipe | Solid twin |
| --- | --- | --- | --- |
| Poço (well) | The room | `#060607` | Same |
| Ilha (island) | A permanent panel: people, the desk under the program, tools | `#2C2C34` at 38% on the lit side, thickening to `#151519` at 74%; a 1px rim that is bright toward the stage and fades; no backdrop filter, because the light behind it is already blurred | `#1B1B1E` |
| Vidro (glass) | What floats over the picture or over moving content: menus, notices | A fill at 66% with a real 22px backdrop blur, darkened last so white behind it has a ceiling; a lit top edge; a long shadow | `#26262B` with its shadow |
| Fumaça (smoke) | The dim under a dialog | Black at 60%, no blur, and the program stays uncovered. The dialog itself is solid: it holds a decision | Same |
| Tecla (key) | Anything pressed | Solid, top-lit, with a 2px side. Pressed, it travels 2px and loses its side | Same |
| Placa (plate) | A sign: on air, dropped, a notice | Flat, 3px corners, in a dark bezel. A plate is read, never pressed; whatever opens something carries a chevron | Same |

Never glass on glass. Never a bordered card inside an island: rows are separated by space or one hairline.

### Colour roles

| Role | Colour | Used for |
| --- | --- | --- |
| Ink | `#F4F4F8`, `#E0E0E2`, `#AAAAAD` | Text, in three weights. `#8A8B8D` only for non-text marks |
| Action | A blue key, `#356FE6` to `#2A62D6` | The main action of a screen, other than going live |
| Launch | `#306CE1` to `#8057E0` to `#CE327B` | "Entrar ao vivo" and "Entrar de novo", and the frame while it connects. It is the logo's gradient on the logo's diagonal, deepened so white text reaches 4.8:1 at every stop. The key leaves the bar while live, so its pink never sits beside the on-air red |
| Chosen | Blue tint with a blue line | The value of a setting: a segmented option, a corner, a colour |
| Preview | `#7FAAEC` | The scene waiting on the cut desk: its ring, the ends of its bar, and the same two marks on the "Corte" key. The key itself is a dark cap, blue only while pressed |
| In the program | White | A bar under the picture of what is in the program, while nobody is watching yet |
| On air | `#D91F2D` for the two fills, `#FF7880` for thin marks | Carmine fills only the frame and the "No ar" plate. The lighter red draws the bars, lamps and wires of what the public is seeing now, and only while a channel receives |
| Ready | `#3DDC84`, a disc | A live input, a channel receiving |
| Attention | `#F5B83D`, a triangle | Muted, no video, missing, arrived |
| Loss | `#F4666A`, a drawn cross | The live dropped, a channel without signal. Also the text of the one danger key, which is dark and appears only inside a confirmation |
| Off | A hollow ring | Optional and not connected; rehearsal |
| In progress | A half disc in ink | A step under way, such as "Conectando…" |

Every state is a shape and a word: five shapes, five words. A lamp never stands alone, and no two states share a shape.

### Type

IBM Plex Sans and IBM Plex Mono stay. The scale has real steps: 12 for labels, 14 for text, 16 for titles, 20 for the on-air clock, 28 for the one large heading of a page. Mono is for every number that runs or aligns. No uppercase tracked labels. Weight never changes with state, so a label does not move when its key lights.

### Shape

Three families, six tokens. A picture is square: the program, the preview, miniatures and plates (3px). A key is round: 8, 10 or 12px by size. A container is rounder: glass at 14px, islands at 18px. Status is no longer a pill; it is a lamp and a word, or a plate.

### Glyphs

Nineteen glyphs for the studio's nouns and signs (microphone, muted, camera, camera off, screen, record, stop, offer, people, invite, prepare, present, graphics, notes, on air, launch, guides, lost, attention), drawn as solid masses with cut-outs on a 24 grid, in the manner of the scene diagrams the product already had. Small universal marks (chevrons, plus, check, ellipsis) stay as plain strokes. Signs are always drawn glyphs or lamp shapes, never typed characters.

### Motion

Three moments, each with an end. Pressing a key: it travels 2px and comes back in 120 ms. Going live: the frame carries the brand gradient while connecting, then turns red once. A Fusão: the mix between preview and program for exactly its length. Nothing decorative loops; the microphone's meter and the clock move because they are readings. Under a pointer a dark key brightens and a coloured key darkens, so its label loses little contrast: the filter darkens the label with the key, and the very top edge of the action key falls to 4.41:1 while the area the label covers stays at 4.6:1 or more. With reduced motion, every state arrives at once and light A is switched off.

## The four shapes

The audit's strongest "made by a machine" sign was one tile, icon over label in a rounded square, used 17 times for six different jobs. v6 gives each job its own shape.

1. **Scene keys.** Each is a small monitor with a diagram of its layout, the name under it and a bar that says where the scene is: dark at rest, blue ends when it waits in the preview, white in the program, thicker and red on air. On the phone a scene at rest has no bar.
2. **Instruments.** A key that leads with its reading in place of an icon, with a lamp and a word under it, the lamp first. The offer is the exception: its state is the bar under its miniature, so it has a word and no lamp. The microphone shows its level in 12 whole segments; the camera shows its own picture, and when it is off a crossed camera, an amber triangle and "Sem vídeo"; recording is a dark key with a running clock, a green disc and "Gravando"; the offer shows a miniature of what goes on screen, dimmed until it is in the program. An instrument is one button whose inside changes, and it keeps one width in every state, so its neighbours never move and it keeps the keyboard's focus when pressed.
3. **The tools rail.** No icons. Each tool is its name, with a live reading above it: Preparar shows one lamp for each source in use and one for the channels, Apresentar the slide count, Personalizar the Programa node and how many graphics are in the program, Conversa nothing. The name leads and the reading follows; each tab repeats its reading in words for a screen reader. The open tool has the brightest ink and a 3px bar at the tab's edge, on the side of the panel it opens: the left edge in the studio's rail, the bottom edge of the phone's tabs. Outside the studio the app's destinations keep their glyphs: places get a glyph, tools get a reading.
4. **Rows that latch.** Everything that can go on air is a row led by a miniature of the thing itself, with a bar under the miniature when it is in the program. Its key latches in place, at one width, with its lamp at the far end, and names the state: a ring and "Pôr no programa", a white lamp and "No programa", a red lamp and "No ar". People use the same key ("Pôr no palco", "No palco"). A picture that is out of the program is dimmed to 60%: faces in the backstage, graphics, the offer, and the slides that are not the current one.

Preparar draws the real path of the signal. Camera, microphone and screen join a bus, the bus feeds the Programa node, and the program feeds one node per channel. A wire has the colour of what passes through it: green from a live source, amber from a muted microphone or a camera that is off, grey from the program to the channels in rehearsal, the on-air red while live. An optional source that is off is a hollow ring with no wire. A broken link is dashed in the colour of loss and stops short of a cross, with the words "sem sinal", so a drop shows where the signal stops.

The frame says the state of the live in four ways, and the sign in the top bar says the same in words: white at 50% in rehearsal ("Ensaio"), the brand gradient while connecting ("Conectando…"), carmine with a black line inside it on air ("No ar" and the clock), four corner brackets after a drop ("A transmissão caiu às 19:42").

## Outside the studio

The dashboard is mocked up in the same system, dark and light, to judge it away from the studio.

- Islands, keys, lamps and the three text inks carry over unchanged.
- The light comes from the brand, from one corner. There is no stage on a dashboard, so there is no picture to light the room, and no frame to protect: the limit is the one that keeps text readable, 4% of white.
- Red does not appear at all. Nothing on a dashboard is on air.
- "Antes de entrar no ar" is a plain checklist of lamp, name and value. The signal path belongs to the studio, where the signal is.
- The light theme re-points the same tokens: white glass on a pale room, light keys with a grey side, dark ink. Only the dashboard is drawn on paper; a paper studio would need the same work for the preview blue, the loss colour, glass and plates.

## Rules that would change

These need the owner's yes, because they rewrite rules in `DESIGN.md`:

1. **Regra do Ar.** Today full red appears on the frame and the "No ar" pill only. In v6 carmine still fills only those two, but while a channel receives a lighter red also marks what the public sees: the bar under the scene, the people on stage, the graphics and the current slide, the latch's lamp, and the wires from the program to the channels. Red never appears off air; a drop has its own colour and its own shape.
2. **The surround of the picture.** `src/index.css` says the area around the video is invariant. In v6 it varies inside a capped, dark band. With light A it also changes slowly with the picture.
3. **The brand gradient leaves the logo**, for the launch key and the frame while it connects.
4. **Islands are translucent**, so the contrast check has to test each one at its darkest and brightest composite.
5. **Lucide leaves the studio's nouns**, and the tools rail loses its icons.
6. **"Selected" stops being one look.** The blue tint keeps only the meaning "the value of a setting".

## Accessibility and fallbacks

- Contrast is measured on the composite, at the brightest the light can be, not on token pairs. In the nine studio artboards no text is under 4.5:1 (the weakest are white on the launch key at 4.80:1 and the "No ar" plate at 5.02:1) and no state mark is under 3:1 (the weakest is the grey wire of rehearsal at 3.3:1). The on-air frame holds 3:1 against the room under all three lights (3.0 to 3.2:1 at its weakest point) and 4.18:1 against the black line inside it. The rehearsal frame holds 4:1 or more against the room, and 3:1 where a menu's shadow falls on it.
- A solid twin replaces every translucent surface on phones and under `prefers-reduced-transparency` and `prefers-contrast: more`; the phone mockup is drawn in it. In the build the cut is 1024 px of window width, so tablets get the solid twin too. Where the browser lacks backdrop filters the glass turns solid. Falling to the twin when the program starts losing frames belongs to the build, not to the mockups.
- Under forced colours the frame in every state, the bars, the lamps, the wires and the meter take a system colour, a disabled key looks disabled, and every state keeps its word. With more contrast, islands, keys and miniatures gain an edge of 3:1 or more, and pictures that are out of the program are no longer dimmed.
- The focus ring is white with a dark gap on glass, on a key and on a red plate (dark with a light gap on paper), and it is whole on every control that was checked. Where a control sits against an edge, the ring is drawn inside it.
- **Focus follows the key.** A key that changes state is the same element before and after. When a key's own action removes it, focus goes to the control that takes its place: a person moved between stage and backstage keeps focus on their key; "Entrar ao vivo" hands it to "Cancelar" and then to "Encerrar…"; "Encerrar…" hands it to the launch key; a "Ligar" key in the signal path hands it to the row that replaces it; opening or closing Pessoas, or closing a tool, hands it to the key that undoes that. "Dispensar" hands it to a harmless neighbour, not to the launch key. On the phone, which has no launch key, focus goes to the title after "Encerrar…".
- **A hand-over needs a guard.** The key that receives focus this way does not answer for about half a second, a held key never repeats a press, and the second click of a double click never lands on a different key. Without that, two quick presses on one key would act on the next: in an earlier build, two presses on "Dispensar" put the studio on air.
- On the phone every control is 44px or more.
- The light is chrome. It never enters the recorded or transmitted picture.

## The mockups

Page "Sistema v6" of the canvas. The nine studio artboards are clickable: scenes, instruments, tools, latches, people, going live and ending all answer.

| # | Artboard | What it shows |
| --- | --- | --- |
| 1 | No ar, luz A | On air at 1440 × 780, light from the picture. Change the scene and the room changes |
| 2 | No ar, luz B | The same screen, light from the show's colour |
| 3 | No ar, luz C | The same screen, light from the brand |
| 4 | Ensaio | Rehearsal, Pessoas open, the microphone menu in real glass |
| 5 | Mesa de corte | Preview and program, "Corte" and "Fusão", what the next cut changes |
| 6 | A live caiu | The drop: the light off, the brackets, the plate with the time, the path showing where |
| 7 | Monitor grande | 1920 × 945, both sides open, the offer on air |
| 8 | Notebook de 1366 × 768 | Rehearsal with Preparar open: the first thing a new user sees |
| 9 | Celular | On air, in the solid twin |
| 10 | Painel, escuro | The dashboard |
| 11 | Painel, claro | The dashboard on paper |
| 12 | Folha de componentes | Fourteen rows: materials, light, frame, keys and states, plates and signs, scenes, instruments, rows, navigation, the signal path, type, shape, glyphs, and what the system never does |

Pictures of the rest: [rehearsal and the drop](14-sistema-v6/3-ensaio-e-queda.png), [the cut desk](14-sistema-v6/4-mesa-de-corte.png), [the dashboard, dark and light](14-sistema-v6/5-painel.png), [the phone](14-sistema-v6/6-celular.png), [the component sheet](14-sistema-v6/7-folha-de-componentes.png). The twelve pages as published are in [14-sistema-v6/mockups](14-sistema-v6/mockups/); they need the canvas to run.

Not drawn, or drawn and not clickable: the menus other than the microphone's (720p, the camera, "⋯"), the Tela key, a paper studio, and the phone in rehearsal with a way to go live (the phone cannot start a live today).

## What the reviews changed

Each round used reviewers that had not seen the previous answers, and each finding was either fixed or answered with a reason.

1. **Round 1, on the first draft** (35 findings from three reviewers: borrowed looks, finish, accessibility). Its verdict was that the draft read as "the next stock look, dark glass with glow". It removed fourteen glows from one live screen and gave the system its one-emitter rule; retired the lit white key, so the tally bar alone says what is in the program; made the latch a solid key; turned a stock stepper into the signal path; gave the glass a brightness ceiling so a menu holds over a white slide; redrew the glyphs; fixed keys that moved their neighbours; and added the answers to reduced transparency, more contrast and forced colours.
2. **Round 2, on revision 2** (21 findings from two reviewers). It found the light following brightness, so a slide gave a grey haze and two cameras almost nothing. Revision 3 made light A follow colour and gave light B its own cap; let names lead in the rail; coloured the signal path by what flows; made "Corte" a dark cap; gave the latch one width; put instrument lamps before their words; drew the camera-off and connecting states; reduced the dropped frame to brackets; separated the on-air red from the red of loss; and fixed the phone's small targets.
3. **Round 3, on revision 3.** Both reviewers confirmed the 21 findings closed or, for two, nearly closed, and judged the studio ready to show. They raised thirteen small points; the patch that followed removed the on-air frame's glow (it had become brighter than the light, and took two rows of pixels past the brightness limit), made the microphone and camera keep keyboard focus, took a bare number out of the phone's header, dimmed the slides that are out of the program, widened the rail's marker, and closed four cut focus rings.
4. **A check of that patch** (two reviewers). The patch held. They found seven small defects, five caused by the patch itself: a marker split in two on the paper dashboard, a hover that whited out paper keys, a disabled key that looked enabled under forced colours, the phone's tab marker lost in its focus ring, and dimmed slides that lit up for a pointer but not for the keyboard. They also showed that twelve other presses still dropped keyboard focus, and that the three lights differed mainly in strength: A was about four times dimmer than B and C in every scene, so the choice was between no light and two colours. The answer was the ceiling shared by the three lights, the level of light A set by the system, a light that only adds, and focus following every key that removes itself.
5. **A final check of those changes** (two reviewers, who also read this write-up against the pages). The renders held: the three lights re-measured as stated, and in 225 more pictures light A never passed the ceiling once settled. They found that it did pass it for about a second on every cut, because its level jumped while the picture was still moving; that the new hand-over of focus let a second or held press act on the key that received it; that four keys still dropped focus; and that this write-up argued against light A with a fact that the levelling had made false. The answers were the level that falls at once and rises slowly, the guard on the hand-over, the four keys, and the recommendation, which went back to A.
6. **A last narrow check of that batch** (two reviewers; 345 recorded changes of picture and 1,169 key presses). It held, and both judged it ready to show. What they still found was small and came with fixes that were applied and tested again: a wider margin for the one change that touched 2.0%, a level that never steps up in the middle of its rise, no dimming when only a graphic is toggled, a double click that counts as one press, and the sheet's own specimens no longer moving focus across the sheet.

## Not decided, not checked

- **Which light.** The owner's decision, above.
- **Light B and neutral colours.** With Grafite, the default, B is almost no light (0.4% on average); with Branco it is a grey (1.1%). If B is chosen, those accounts need a rule. The simplest is that a show with no colour chosen has a neutral room.
- **Light B and red.** A red or pink show colour gives a room in the same family as the on-air red, darker and duller. If that is too close, the recipe can turn those hues toward plum or amber.
- **Light A's level in the app.** The mockups use a measured table and a timer. The app has to compute the level from its small copy of the picture, with the same rule: down at once, up slowly.
- **Light A and grey pictures.** The mockups' filter empties white and leaves black out, but lets grey through. Weighing each pixel by its colourfulness is part of the app's version and is not drawn.
- **Light B in older browsers.** The clamp uses CSS relative colour. Where that is missing the light is off, which is safe; the app should clamp in script instead.
- **The cost of light A while live.** It should be a tiny copy of the program redrawn a few times a second and blurred by CSS, never a filter on the full picture. It was not measured on a weak laptop; the build starts with a late-frame counter for that reason.
- **A tight desk.** At 1366 × 768 with a tool open the desk under the program has no pixel to spare. One more instrument, or a longer scene name, needs a different answer there.
- **Not tested at all:** Safari, Firefox, a screen reader with speech, a real phone, and the system in the app. Everything above was measured in headless Chrome on the mockups.

## How it would be built

The audit's technical section has the detail. In order:

1. **Safety first.** A late-frame counter in the program loop, and the automatic fall to the solid twin. The contrast check learns translucent surfaces and fails on any surface it cannot resolve.
2. **Tokens, materials and keys**, in the studio's scope only, each with its twin.
3. **The studio's shell**: islands, the light, the top bar, scene keys and instruments.
4. **Panels and people**: rows with latching keys, the path of the signal, people rows, menus, notices and dialogs.
5. **The phone twin, then the documents**: `DESIGN.md`, its sidecar and the design-system page.
6. **The dashboard and the rest of the app**, as a separate decision.

Each step ends with a live run with a guest and a recording, and a measured frame count with the light on and off. Steps 1 and 2 are built in pull request #91, which changes nothing a screen shows; the visible change starts with step 3.
