# PwStreamer: UI/UX audit after v4

**22 December 2026 · the whole app on `main` at [65698cb](https://github.com/davidlm24/Streming-App/commit/65698cb), studio in most depth · report only: no app code changed**

## The answer

**Not ready to deploy yet.** A host working alone, with or without slides, needs only the first batch of fixes [below](#what-to-fix-first), if the studio is open in a large window. On a common laptop, the small picture and the covered buttons stay until the third batch (A8). Lives with guests need the second batch too.

A simple live already works from start to finish in the test, with two receivers on this computer in place of YouTube and Facebook: it reached both, one that had failed came back, and it ended cleanly. A real platform was not tried. The problems start when something goes wrong or when the host does more than talk to the camera, because the studio then keeps showing that everything is fine.

The five things that matter most:

1. **The public stops hearing and seeing a guest whenever the host leaves the "Grade" scene**, for example to share a screen. The studio still says the guest is "No palco". ([A1](#a1))
2. **A live that drops leaves no trace.** One message shows for about 6 seconds; after that the studio looks ready to start, with green channels. ([A2](#a2))
3. **A guest can join without their sound or picture ever arriving, and nothing says the connection failed.** It happened in 4 of 15 automated joins on a busy computer. How often it would happen to real people is not known. ([A3](#a3))
4. **Slides and clips do not leave the program** when the host presses "Tirar do programa". ([A6](#a6))
5. **On a common laptop the program is a thumbnail**, and the dock covers buttons the host needs. ([A8](#a8))

About half of the serious problems have small fixes. [What to fix first](#what-to-fix-first) puts them in order and marks the ones that need your decision.

**What v4 changed:** it did what it set out to do. States now have their own colour, sign and word, no text at rest fails contrast, and nothing scrolls sideways at any width. It also brought in four main defects:

- the webinar menu that gets cut off (A17);
- taller bars that shrink the program (A8): at 1440 × 900 it was 974 × 548 and is now 796 × 448, a third less area;
- on-air text in the wrong font (A47);
- checkboxes that look like radio buttons (A66).

Two smaller ones also come from v4: the faint red frame on air (A42) and the words cut in the dock (A52).

Most of the other serious problems are older. Eight were already in the studio audit of 18 December ([see the list](#earlier-findings-checked-again)), and the ended trial (A22) was already noted on 16 December. The rest appear now mainly because this audit tried more things: repeated guest joins, slow internet, a lost microphone, a second browser, slides and clips on the program, short laptop windows, account failures and each claim on the site.

## How to read this

| Mark | Meaning |
| --- | --- |
| **P0** | Misleads the host or the public about the broadcast, or blocks it |
| **P1** | A main task is unreliable, hard or impossible for some people |
| **P2** | Friction, wording or polish |
| **S / M / L** | Size of the fix: one or two files / several files, a new state or a new message in the guest room / a redesign or a new behaviour in the engine |
| **You** | Needs your decision first: it changes the engine or room protocol, the saved studio settings, or the product |
| **Seen** | Reproduced in the running app. "Code" means it was read in the code and not reproduced. |

Every P0 and P1 was seen in the running app, except where its entry says otherwise. P2s come from captures, measurements or code. A second reviewer tried to disprove most of them, and what didn't hold up was removed or lowered. A few were found after that review, so they had one check less: A9, A39 to A41, A49, A50, A78 and A93.

## P0: the studio says one thing and the public gets another

<a id="a1"></a>
### A1 · A guest on stage is silent and invisible in every scene except "Grade"

- **What happens:** the host puts Bruno on stage and shares a screen. Bruno's card still reads "● No palco" and the host still hears him. The public gets neither his picture nor his voice.
- **Seen:** with the host muted, the recorded program measured −20.9 dB in Grade, **−91.0 dB (silence) with the screen shared**, and −24.6 dB back in Grade. The guest's own page is the only one that tells the truth ("No palco, fora do ar").
- **Why:** sound follows the picture on purpose, and only Grade draws guests. No scene shows a screen and a guest together. [compositor.ts:157-160](../src/lib/palco/compositor.ts), [Estudio.tsx:606](../src/components/Estudio.tsx), [cenas.ts:28-35](../src/lib/cenas.ts)
- **Fix, in this order:**
  1. Make the studio's card tell the truth: "No palco, fora do programa" (S).
  2. Keep the voice of everyone on stage in every scene (in two-monitor mode, only after the cut that brings them in, as today), **together with** two new sentences: "o público ouve você, mas não vê" on the guest's page, and "No palco, só a voz no programa" on the studio's card (M). Never ship the voice alone: the guest would be heard while both screens say they aren't. **You:** this changes what the room sends.
  3. Add a scene with the screen and the guests (M).
- **Capture:** [the cards say "No palco", the program shows only the screen and the host](12-ui-ux/sala-tela-com-convidados-1440x900.png)

<a id="a2"></a>
### A2 · A live that drops leaves no trace on the screen

- **What happens:** the connection to the engine drops. A message appears and is gone by 6 seconds. Then the bar says "Ensaio", the channels are green and Preparar says "Pronta". A host who was looking at their slides goes on talking to nobody.
- **Seen** by stopping the engine during a live, and again with a slow upload (A4). There is no automatic reconnection.
- **Why:** a live that fails *to start* already leaves a lasting message. A live that drops never uses it. [Estudio.tsx:1060-1066](../src/components/Estudio.tsx), compare line 1083
- **Fix:** use the two places that already do this, Preparar and the status line, with new words: "A transmissão caiu às 14:32 · Entrar de novo", until the host acts. Add it to the top bar too, which shows only "Ensaio" today (S). The words there today, "a última tentativa não entrou no ar", would be false for a live that did go on air. **You:** reconnecting to the same live by itself changes the engine protocol (L).
- **Capture:** [the studio a few seconds after the live dropped](12-ui-ux/motor-caiu-no-ar-1440x900.png)

## P1: main tasks that fail or mislead

### In the studio, on air

<a id="a3"></a>
#### A3 · A guest can join without their sound or picture ever arriving, and nothing says the connection failed

- **What happens:** the guest enters, shows up in the studio and can be put on stage, but the connection behind it was never made. The public gets a grey silhouette and silence. The guest's page says "**No ar** · O público está vendo e ouvindo você agora."
- **Seen:** in **4 of 15 joins**, each from a fresh browser and watched for 20 to 45 seconds. In a real live of 1 min 42 s, one more guest was still missing at 1:26.
- **Why P1 and not P0:** the host can see and hear that something is wrong. The program shows the silhouette with "Sem imagem da câmera", and the guest is silent in the room too. But those words describe a camera problem, so nothing points to the connection. Only the guest is told something false.
- **Why it happens:** both sides call each other at the same moment, so one browser drops its own call to answer the other's. In the four failures, the guest's browser then never found its own network address, and the app sent the host an answer without one. The app has no time limit, no second try and no "conectando" for this case. [malha.ts:117-131, 317-334, 354-376](../src/lib/sala/malha.ts)
- **How sure:** the missing time limit and second try are certain. Why the browser stops finding its address is not proven. Both sides called at once in all 15 joins, so that alone doesn't explain it. The difference is when the call was dropped: in 9 joins the guest's browser dropped it before finding any address, and all 4 failures are among those 9; the other 6 all connected. These joins ran in automated Chrome on a busy machine, so **please try it with two real computers**. If it happens there, fix it before anything else in the guest room.
- **Fix (M):**
  1. Show "conectando…" on the host's card, and don't tell the guest "No ar" before the connection with the host is made.
  2. Let only one side make the first call, which avoids the double call. This is the first thing to try, and it needs no new message. That side must call even without a camera or microphone, the other side must still be able to call later, and a call that arrives early must be kept, not thrown away.
  3. Start again if nothing connects in about 15 seconds; joins that worked took up to 9. **You:** this can change the room's messages.
  4. Until then, asking the guest to leave and enter again starts a new attempt.
- **Captures:** [host's side](12-ui-ux/sala-convidado-nunca-chega-1440.png), [guest's side, in rehearsal](12-ui-ux/convidado-nunca-chegou-no-palco-1280.png), [guest's side, on air](12-ui-ux/convidado-no-ar-grade-1280.png)

<a id="a4"></a>
#### A4 · Weak internet gives no warning until the live is cut on every channel

- **Seen:** with the upload limited to 480 kbit/s, the studio showed a normal red "No ar" for about 17 seconds. Then it ended the live by itself. A minute later the screen looked as it does before a live: "Ensaio" in the bar and "Fora do ar: nada está sendo transmitido" at the bottom. Nothing said that a live had been cut.
- **Why:** the browser measures how much video is waiting, but only uses it to cut the live. [transmissor.ts:25-27, 139-143](../src/lib/palco/transmissor.ts)
- **Fix:** well before the limit, show a lasting "Conexão instável: a live pode cair" in the red pill and the status line (M).
- **Capture:** [no warning with 2.7 MB of video waiting](12-ui-ux/live-internet-fraca-sem-aviso-1440.png)

<a id="a5"></a>
#### A5 · A microphone or camera that stops on air still looks on

- **Seen:** the microphone was stopped during a live. The channel received about 14 seconds of silence, until another microphone was chosen. One message showed for less than 7 seconds. The dock stayed green and Preparar kept its check mark and the device's name. The only lasting sign was the empty sound meter in the dock, which is why this is P1 and not P0. Choosing another microphone did bring the sound back. Only the microphone was tested; by the code, a camera that stops does the same.
- **Why:** the "stopped" event shows a message but doesn't update the studio. [Estudio.tsx:1185-1194](../src/components/Estudio.tsx)
- **Fix:** update the studio on that event, so the existing "Sem microfone" and "Sem câmera" states appear. In the same change, keep the device menu there (today it disappears in that state, and choosing another device is what brings the sound back), and make it ask only for devices that still work. By the code, when the only webcam, with its own microphone, is unplugged, choosing another microphone also asks for the missing camera, and the whole request fails (S).
- **Capture:** [microphone dead, dock green](12-ui-ux/live-microfone-parou-depois-1440.png)

<a id="a6"></a>
#### A6 · "Tirar do programa" doesn't take slides or a clip off the program

- **Seen** with a PDF and with a clip. After the click the picture stays on the program, while the button already reads "Pôr no programa". **Deleting the clip doesn't remove it either:** its last frame stays on air. The only way out is to change scene.
- **Why:** the scene still needs a screen, so the automatic cut waits. Stopping a screen share handles this case; slides and clips don't. [Estudio.tsx:704-713, 754-768](../src/components/Estudio.tsx), compare 724-728
- **Fix:** do the same as when a share stops: go back to the camera scene, unless a screen is still being shared (S).
- **Captures:** [slides](12-ui-ux/slides-tirar-do-programa-1440x900.png), [clip](12-ui-ux/clipe-tirar-do-programa-1440x900.png)

<a id="a7"></a>
#### A7 · On a computer, the chat never shows what you send (the one you reported)

- **Seen:** the header counts "2 mensagens" and the list is 0 px tall. On a phone it works. It also blocks pinning a message to the program.
- **Why:** the list fills a container that has no height on a computer. [PainelDoEstudio.tsx:169](../src/components/PainelDoEstudio.tsx), [Estudio.tsx:1347](../src/components/Estudio.tsx)
- **Fix:** give that container a height (S). In the same change, stop hiding the host's own messages as spam when they contain a link or "grátis": [App.tsx:610-622](../src/App.tsx) (S).
- **You:** this chat is a private notepad today. Comments from YouTube and Facebook don't reach the studio, and viewers see only a message you pin to the program. That is why this is P1 here, although the studio audit called it P0. Decide whether to bring real comments in or to remove it.
- **Capture:** [two messages counted, none shown](12-ui-ux/chat-com-mensagens-1440x900.png)

<a id="a8"></a>
#### A8 · On a laptop the program is a thumbnail and the dock covers buttons

| Window | Program picture | Two-monitor mode |
| --- | --- | --- |
| 1920 × 1080 | 1116 × 628 | — |
| 1440 × 900 | 796 × 448 | 432 × 243, preview 196 × 110 |
| 1366 × 768 | 562 × 316 | 292 × 164, preview about 56 × 32 |
| **1366 × 650** (that laptop with the browser's bars) | **352 × 198** | **166 × 93, no preview visible** |

- **Seen at 1366 × 650:** the dock covers the "Tela" scene button. In two-monitor mode it covers **both "Corte" and "Fusão"**. Nothing scrolls, so the mouse can't reach any of the three; only the keyboard can.
- **Why:** the picture gets the height left over from the scenes, dock, people strip and status line. v4 took about 100 px of height from it: a taller dock (+40), a new status line (+33), a taller top bar (+16) and a taller people strip (+11). By calculation, the program was about 530 × 298 at 1366 × 650 before v4, with all the scenes in one row. [MonitoresDoEstudio.tsx:100-113, 204-213](../src/components/MonitoresDoEstudio.tsx)
- **Fix:** hide the people strip until someone is in the room, use a one-line dock in short windows, and never let the dock cover the scenes (M). By calculation, hiding the strip alone takes the program from 352 to about 540 px wide in that window.
- **Captures:** [one monitor](12-ui-ux/estudio-notebook-1366x650.png), [two monitors](12-ui-ux/mesa-de-corte-notebook-1366x650.png)

<a id="a9"></a>
#### A9 · A guest link only works with the browser that created it

- **Seen:** the same account opened in two browsers gave two different links. A guest with the first link waits on "Esperando quem convidou você abrir o estúdio…", while the host in the second browser reads "Ninguém entrou ainda." By the code, clearing the browser's data does the same, and a link that was replaced also waits for ever (these two were not reproduced).
- **Why:** the room's code is stored in the browser, not in the account. [malha.ts:418-440](../src/lib/sala/malha.ts)
- **Fix:** store it with the account (M). **You:** it changes the saved studio settings. Until then, add a line under the link: "Este link vale para o estúdio aberto neste navegador." (S)
- **Capture:** [the host sees nobody](12-ui-ux/link-de-outro-navegador-estudio-1440.png)

#### A10 to A16

| # | What the person meets | Fix | Size | Where |
| --- | --- | --- | --- | --- |
| **A10** | **No names on the picture.** Three people in Grade and viewers can't tell who is speaking. The site's demo shows names. [Capture](12-ui-ux/sala-dois-no-palco-1440x900.png) | Draw a name on each box, with one switch to hide them. **You:** `DESIGN.md` says no names on air. | M | [compositor.ts:412-433](../src/lib/palco/compositor.ts) |
| **A11** | **The host can't mute or remove one guest.** The only action is "Tirar do palco". Removing someone means a new link, which drops everyone. | First mute them for the public, in the host's own mix, **together with** a sentence on the guest's page: "o público vê você, mas não ouve" (M). Then "Tirar da sala", with a warning to the host that the person can come back with the same link until a new one is made. **You:** both change what the room sends. | M | [PainelConvidados.tsx:120-135](../src/components/PainelConvidados.tsx) |
| **A12** | **A guest's microphone button reads reversed to a screen reader:** a live microphone is announced as "não pressionado". The host's dock uses the opposite rule. Read from the page's attributes; no screen reader was run. | One rule in both places: remove the pressed state and say the state in the name, always with the word on screen inside it. Guest's page: "Microfone, ligado" and "Microfone mudo". Dock: "Microfone, ligado" and "Mudo, microfone desligado". The same for the camera. What shows on screen doesn't change. | S | [SalaDoConvidado.tsx:321, 332](../src/components/SalaDoConvidado.tsx), [BandejaDoEstudio.tsx:209-210](../src/components/BandejaDoEstudio.tsx) |
| **A13** | **A phone can't start a live and shows no way to end one.** "Sair do estúdio" does end it, but nothing says so. [Capture](12-ui-ux/live-no-ar-390.png) | Put "Encerrar" in the strip while on air (S). **You:** going live from a phone is a product decision. | S | [BarraDoEstudio.tsx:243, 254-269](../src/components/BarraDoEstudio.tsx) |
| **A14** | **On a tablet, or a laptop at 200% zoom, the studio says "para entrar ao vivo, abra o estúdio num computador"** under a working "Entrar ao vivo". [Capture](12-ui-ux/estudio-ativo-768.png) | Show that sentence only below 640 px. | S | [BarraDoEstudio.tsx:276-291](../src/components/BarraDoEstudio.tsx) |
| **A15** | **No keyboard shortcuts.** Every change on air means finding a small target with the mouse, or pressing Tab until you reach it. Restream and Riverside both publish theirs. | M, V and Alt+1–7, off while typing, shown in each button's tip, with a switch to turn the one-letter keys off (an accessibility rule). | M | [CenasETransicao.tsx:170-204](../src/components/CenasETransicao.tsx) |
| **A16** | **Reloading the studio loses the scene, and the banner, ticker, timer and offer that were on.** The logo, background and overlay come back, but only in the same browser. | Save them and offer "Repor como estava". **You:** it changes the saved studio settings. | M | [Estudio.tsx:532-566](../src/components/Estudio.tsx) |

### In the account

| # | What the person meets | Fix | Size | Where |
| --- | --- | --- | --- | --- |
| **A17** | **The "⋯" menu is cut off on the last webinar, or the only one.** "Reagendar" and "Excluir webinar" can't be clicked, and deleting exists nowhere else. v4 brought this in. Captures: [computer](12-ui-ux/webinar-menu-cortado-1440.png), [phone](12-ui-ux/webinar-menu-cortado-390.png) | Remove `overflow-hidden` from the card and round the top corners of its first row. | S | [WebinarsPagina.tsx:91](../src/components/WebinarsPagina.tsx) |
| **A18** | **"Conectar canal" replaces the key of a channel you already have.** Adding a second YouTube account overwrote the first, and the message said "YouTube salvo". [Capture](12-ui-ux/canal-segunda-conta-1440.png) | Offer "Conectar outra conta" when that platform already has a channel. | M | [AddChannelsModal.tsx:184-185, 242-249](../src/components/AddChannelsModal.tsx) |
| **A19** | **"Tudo pronto" for a live after the trial ends.** Trial ending in 5 days, live in 10 days, all green. By the code, the server would refuse it on the day. [Capture](12-ui-ux/painel-teste-acaba-antes-1440.png) | Compare the two dates: "Seu teste termina em 27/12, antes desta live." Also "faltam 1 dia" → "falta 1 dia". | M | [prontidao.ts:82-101](../src/lib/prontidao.ts) |
| **A20** | **If the profile service fails, a signed-in person lands on the public home** with no message, as if signed out. [Capture](12-ui-ux/perfil-falhou-1440.png) | "Você entrou, mas não deu para abrir a sua conta agora", with "Tentar de novo" and "Sair". | S | [dadosDaConta.ts:366-370](../src/lib/dadosDaConta.ts) |
| **A21** | **Pages have no address.** The back button leaves the app, a reload always opens Painel, and every tab has the same title. | One address and one title per page. | M | [App.tsx:196, 668](../src/App.tsx) |
| **A22** | **An ended trial is a dead end.** "Ver planos" leads to prices with no button and no contact. The text is honest; the person still has no way forward. [Capture](12-ui-ux/plano-claro-1440.png) | **You:** extend trials until plans are on sale, or offer a contact or waiting list. | S | [PlanoPagina.tsx:44-45](../src/components/PlanoPagina.tsx) |

### On the public site

| # | What the person meets | Fix | Size | Where |
| --- | --- | --- | --- | --- |
| **A23** | **The Terms and Privacy texts describe another product.** They offer on-demand video, dedicated hosting and embedded players, and name Stripe and Google Cloud. They don't mention stream keys, uploaded media, or guests' names, cameras and voices. [Capture](12-ui-ux/site-legal-1440.png) | **You:** rewrite them from what the product does today and have them checked for LGPD. | M | [LegalModals.tsx:61-80, 125-130, 222-233](../src/components/LegalModals.tsx) |
| **A24** | **The demo at the top shows what the studio can't do:** slides with guests, and names on people. [Capture](12-ui-ux/site-inicio-1440.png) | Until A1 and A10 are done, open the demo on "Slide e você", take "Slide e pessoas" out of its list and remove the names drawn on people. | S | [DemoDoEstudio.tsx:17](../src/components/site/DemoDoEstudio.tsx), [PalcoDeDemonstracao.tsx:18-19, 145, 150](../src/components/site/PalcoDeDemonstracao.tsx) |

## What to fix first

| Batch | What | Why together | Size |
| --- | --- | --- | --- |
| **1. Before any deploy** | A1 (the card), A2 (lasting message), A4, A5, A6, A7, A12, A14, A17, A18, A20 | All stay in the interface, so none needs a protocol or database change. This removes the worst false signals. Before A7, decide whether the chat stays: if you remove it, there is nothing to repair. | Mostly S, two M · **You** (A7) |
| **2. Before inviting guests** | A3, A1 (voice and scene), A9, A11 | The guest room. Start by trying A3 on two real computers. | M · **You** (A1, A9, A11 and step 3 of A3) |
| **3. The studio on a laptop** | A8, then three rows from [Questioning v4](#questioning-v4): names under the scenes, the tool panel using the empty space, and square corners on the monitors | One layout job. Worth a mockup first, for you to approve. | M |
| **4. What the site and the trial promise** | A23, A24, A22, A19 and the site's P2s (A80 to A93) | Mostly text; A19 is a date check in the app. A23 has the most legal weight, because every new account accepts those texts: start it now, without waiting for the other batches. A84 is also a false statement about people's files. | S–M · **You** (A22, A23 and the rows marked) |
| **5. Next improvements in the studio and account** | A10, A13, A15, A16, A21 | Real value, less urgent. | M · **You** (A10, A13, A16) |

The other P2s (A25 to A79, A94 to A96) and the other rows under Questioning v4 don't need a batch of their own. Do each one together with the batch that changes the same screen; the first sentence of the site goes with batch 4.

Two bigger jobs are in no batch, because they wait for your decision: reconnecting a dropped live by itself (A2, L) and bringing real comments into the chat (A7).

<a id="questioning-v4"></a>
## Questioning v4

You asked for v4 to be questioned as well as checked. These are opinions with a reason and a cost, not bugs. Only three of them started with v4: the smaller picture (with the empty space beside it), the shimmer and the rounder corners. The others are older, and v4 kept them. Comparisons come only from other products' public pages and help centres.

**Worth changing**

| Change | Reason | Cost |
| --- | --- | --- |
| **Give the picture priority in the studio** (A8) | At 1440 × 900 the program takes 28% of the window, and 344 px under it go to strips. The site says "o palco fica com a maior parte da tela", which is not true at any size measured. | M |
| **Write names under the scenes** | Six outlines that look alike, with names only in a tooltip, so never on touch. One click is public at once. The site's own demo shows names, and so do StreamYard's help pages. | S |
| **Let the tool panel use the empty space** | At 1440 px it cuts names to "Bru" and "N…" while about 128 px sit empty on each side of the picture. Do this after A8. | M |
| **Shimmer on "Entrar ao vivo": once, not for ever** | It crosses the button every 3.2 seconds while the host is setting up. At its brightest point the button's text drops to about 2.8:1 (calculated; the minimum is 4.5:1). Run it once, when the button becomes ready. | S |
| **Square corners on the two monitors** | The program goes out square, but the studio shows it with 16 px round corners, so a slide's corners look cut. | S |
| **Start every page at the same line** | From Painel to Webinars the title jumps 192 px to the right. | S |
| **Keep the host's face when slides go on** | Sharing a screen keeps the face; opening a PDF removes it. | S |
| **Make text buttons look different from captions** | On a phone, "Abrir o estúdio sem agenda" (a button) looks the same as the note above it. | S |
| **Keep the picture and microphone in view on a phone** | Opening any tool pushes both off the screen. | M |
| **Say "uma live para vários canais" in the first sentence of the site** | The first screen could describe any webinar tool. | S · **You** |

**Better left as it is**

- **Copying OBS** (two monitors by default, chat always open, an icon-only dock). For someone teaching alone, the calm single monitor is an advantage. Two monitors would leave the program with less than a third of its area (432 × 243 instead of 796 × 448 at 1440 × 900).
- **Another new look.** v4 is quiet, which suits a control room. A real picture of someone teaching on the site would add more character than new colours.

## P2: friction, wording and polish

### Going live

| # | What happens | Fix | Size | Where |
| --- | --- | --- | --- | --- |
| A25 | While connecting, Preparar says "No ar" and the status line says "Fora do ar" (code). The top bar is right | One shared state, with "Entrando ao vivo" | S | Estudio.tsx:1333, PainelPreparo.tsx:176 |
| A26 | After confirming there is no way to cancel until the server answers (7 s in the test, up to about 20 s), even if the wrong channel was chosen | Allow cancelling while it connects | M | Estudio.tsx:1196-1200 |
| A27 | The final summary lasts 3 seconds and counts only channels on air at that instant, so it can say "Nenhum canal chegou a receber" after a good live | Remember every channel that was on air; keep the result until the next live | S | Estudio.tsx:1094-1101 |
| A28 | "Tirar da live" on a channel that is reconnecting is final and doesn't ask (code) | Ask, and say the server is still trying | S | Estudio.tsx:970-984 |
| A29 | A channel removed on purpose still counts as missing: "1/2" to the end | Leave it out of the total | S | canaisDaLive.ts:94-102 |
| A30 | "Fora do plano" sounds like the subscription, not the webinar's plan | "Não estava marcado neste webinar" | S | destinos.ts:115-123, ConfirmarAoVivo.tsx:123, Dashboard.tsx:480, 509 |
| A31 | The go-live dialog warns about a muted microphone, not about a camera turned off (code) | Add that warning | S | Estudio.tsx:1024-1027 |
| A32 | The public sees technical text such as "Sem imagem da câmera" | Draw only the name on air | S | compositor.ts:429, 435 |
| A33 | If the browser doesn't release the audio, the whole live is silent and only a 4-second message says so (code). P2 because it should be rare: the click that confirms the live normally releases the audio | Keep "sem som" beside the clock | S | Estudio.tsx:1036-1046 |
| A34 | "1080p" is sent at the 720p data rate, so text can look soft (code). **You:** the fix uses more of the host's internet and more of the server in every 1080p live | Send the real size and a matching rate | S | transmissor.ts:27, 100 |
| A35 | On air, Preparar says "Os 2 canais ligados estão prontos" while one is failing | Read the live's channels | S | PainelPreparo.tsx:158-173 |
| A36 | The go-live and end dialogs open with focus on the X; focus may also be lost right after going live (second part: code) | Focus "Cancelar"; keep focus on the new button | S | Modal.tsx:115-123, BarraDoEstudio.tsx:232-268 |
| A37 | While a channel fails, the loudest button is "Fechar" | Make "Tentar de novo" the blue one | S | CanaisDaLive.tsx:88 |
| A38 | Starting or stopping a screen share changes the program without a word | "A tela parou · o programa voltou para a sua câmera" | S | Estudio.tsx:724-746 |
| A39 | Live already running on another computer: the second one says "Espere alguns segundos e tente de novo", which can't work | "Esta conta já está ao vivo em outra janela ou computador. Se a sua live acabou de cair, espere uns 15 segundos e tente de novo." | S | motor.ts:252 |
| A40 | Signing out in another tab makes the browser ask "sair do site?" in the tab with the live, without a word about the live. Accepting ends the live | Warn in the tab where the person signs out | M | App.tsx:107-113 |
| A41 | If the engine is closing a live when its first 10 seconds run out, the host reads "A conexão com o servidor de transmissão caiu" instead of the real reason (seen once in the engine's log; what the host reads is from code). **You:** this fix and the new sentence in A39 are in the engine, which is published separately from the app, so decide when to update it | Stop that timer once the live is accepted | S | motor.ts:179-184 |
| A42 | On air, the white corner marks never appear, and since v4 the frame is a faint red instead of a solid one | Don't clip the marks; use solid red | S | PalcoDoPrograma.tsx:32, index.css:668-673 |

### Slides, graphics and recording

| # | What happens | Fix | Size | Where |
| --- | --- | --- | --- | --- |
| A43 | Sharing a screen while slides are on the program: the dock says "Tela" is on, the program still shows the slides. [Capture](12-ui-ux/slides-com-tela-compartilhada-1440x900.png) | The newest one wins | S | Estudio.tsx:730-745 |
| A44 | "Anterior" and "Próxima" exist only inside the slides tab, so reading the script or the chat hides them | Show them under the picture while a PDF is on | S | SecaoDaApresentacao.tsx:85-106 |
| A45 | Guests never see the slides or clips, and nobody tells the host (code). **You** | Send them to the room. Until then, say so. | M | Estudio.tsx:521 |
| A46 | "Editar", "Excluir" and "Zerar" are 16 px tall, on phones too | 44 px targets | S | PainelGraficos.tsx:198-203, 591-593 |
| A47 | Banners, timer and offer go on air in a different font from the studio's. The program still asks for Inter, which v4 stopped loading, so a computer without Inter uses its own system font (second part: code) | Use IBM Plex Sans on the program | S | medidas.ts:42-43 |
| A48 | "Chosen" is drawn four different ways in one panel | One way: the blue outline | S | PainelGraficos.tsx:327-338, PecasDoPainel.tsx:305-320 |
| A49 | A recording becomes a file only when the host stops it, so a crash loses all of it, and nothing says so (code) | Say it beside the timer; later, write to disk while recording | S, then M | gravador.ts:6-9, 47-64 |
| A50 | The recorded file has no duration, so some players may not show its length or jump to the middle (not tried in a player) | Write the duration when it ends | M | gravador.ts |
| A51 | Messages name tools that don't exist: "ferramenta Mídia", "ferramenta Sala", "bandeja" | Use the names on screen | S | Estudio.tsx:501, 783, 1188, 1276; PainelAudio.tsx:43, 49 |
| A52 | "Sem micr…" and "Sem câm…" are cut in the dock; "Convidar" appears twice | Shorter words; one "Convidar" | S | ControleDoDock.tsx:76, TrilhoDaSala.tsx:152 |
| A53 | Two-monitor mode: the text in "No próximo corte" is cut, and so is the link back to one monitor | Let the box use the free height | S | MonitoresDoEstudio.tsx:70-80, 255 |
| A54 | With no zoom, the "Horizontal" and "Vertical" camera sliders are off and read "centro" with the handle at the far left | Rest the handle in the middle | S | PainelCamera.tsx:143-160 |

### Guests

| # | What happens | Fix | Size | Where |
| --- | --- | --- | --- | --- |
| A55 | A person's card is a hidden switch: one click puts them on air, or takes them off | Show the action on the card | S | TrilhoDaSala.tsx:90-118 |
| A56 | No message says that a guest has arrived. On a computer a small card appears under the picture; on a phone or tablet nothing shows it unless "Pessoas" is open | "Ana entrou na sala", and a number on "Pessoas" | S | Estudio.tsx:226-258 |
| A57 | An off-air guest reads "no próximo corte de quem opera", which isn't true in the normal mode | "Quem convidou está mostrando outra coisa agora" | S | sala/palco.ts:35 |
| A58 | Guests can't choose or test their microphone and camera | A sound meter and two lists before entering | M | SalaDoConvidado.tsx:206-259 |
| A59 | "Sair da sala" drops an on-air guest with one tap | Ask only while on air | S | SalaDoConvidado.tsx:155-161 |
| A60 | When the host leaves, or the guest's network blocks the call, the guest reads "Esperando quem convidou você abrir o estúdio…" (the network case: code) | Say which one it is | M | SalaDoConvidado.tsx:270-271, malha.ts:317-318 |
| A61 | The guest room and the invalid-link page have no heading, and connection changes aren't announced | A heading, focus and a live region | S | SalaDoConvidado.tsx:185-201, 266-291 |
| A62 | An invite pasted in WhatsApp previews as an advert for PwStreamer (code) | Its own title: "Convite para a sala" | S | index.html:3-11, vercel.json |

### Account

| # | What happens | Fix | Size | Where |
| --- | --- | --- | --- | --- |
| A63 | On a new device, or after signing in again, the app says there are no channels until they load, and keeps saying it if loading fails (code). The Agenda card is an empty box while webinars load or fail | The same loading and failure states the Webinars page has | M | dadosDaConta.ts:661-669, CanaisPagina.tsx:124, Dashboard.tsx:244, 475, 494 |
| A64 | With the trial ended, channels still show a green "Recebe"; only one of two problems is counted; on a phone the card that explains it comes third | Neutral pills; list every problem; move it up | S | Dashboard.tsx:215-232, prontidao.ts:82-101 |
| A65 | "Estúdio" in the rail opens without the next webinar, or with an old one (code) | Open the next webinar | S | App.tsx:300, 543-546, 668 |
| A66 | "Canais planejados" checkboxes look like radio buttons | A smaller corner radius | S | CaixaDeSelecao.tsx:29 |
| A67 | Deleting a webinar also deletes its script (code), and the question doesn't say so | Add "e o roteiro. Não dá para desfazer." | S | WebinarsPagina.tsx:46 |
| A68 | "Entrar" on a webinar means "open the studio", and a screen reader hears "Entrar, Entrar, Entrar" | "Abrir no estúdio", with the webinar's name in the label | S | WebinarLista.tsx:101-103 |
| A69 | In the light theme the keyboard focus ring is almost invisible: 2.37:1, and the minimum is 3:1 | Use the darker blue in the light theme | S | index.css:486-490 |
| A70 | Clicking outside the channel dialog, or pressing Esc, throws away a pasted key (code) | Ask before discarding | S | AddChannelsModal.tsx:215-229 |
| A71 | For Instagram and LinkedIn, the channel form says "copie o servidor e a chave", then says the server is already right | Check each platform; drop one of the two | S | AddChannelsModal.tsx:66, 90, 267-271 |
| A72 | Empty screens suggest "um servidor RTMP seu", which the trial can't use | Name another platform | S | CanaisPagina.tsx:127, Dashboard.tsx:496 |
| A73 | Plano, Cadastro and Administração show no location and no way back | Light up "Ajustes" and add "‹ Ajustes" | S | AppHeader.tsx:83-88 |
| A74 | A button inside a page can open the next page part-way down, with focus lost (code) | Go to the top and focus the title | S | App.tsx:195-210 |
| A75 | Agenda titles are cut to a few words, and the card gives no way to read the full title (only the Webinars page shows it) | Two lines | S | Dashboard.tsx:293-295 |
| A76 | Text links are 16 px tall and row menus 32 px, under the project's own 44 px rule | Larger touch areas | S | AcaoDeTexto.tsx:36-44, Menu.tsx:93 |
| A77 | Signed-in people see the public site until the session loads (code), and opening Administração for the first time blanks the whole app for a moment | A "loading" state; keep the rail visible | S | App.tsx:647, 665 |
| A78 | There is no help link in the app. The only contact is an e-mail address inside the legal texts, and it isn't a link | One link in the footer or the account menu | S | App.tsx:735-752 |
| A79 | Small text: the admin subtitle speaks to developers, "YouTube" shows twice per channel, and the last plan divider stops short | Three small edits | S | SuperAdminPanel.tsx:113, PlanoPagina.tsx:78 |

### Public site and signup

| # | What happens | Fix | Size | Where |
| --- | --- | --- | --- | --- |
| A80 | The plan lists sell differences that don't exist: 1080p, teleprompter and screen sharing are open to every account today, and "Sem marca d'água" is sold although no plan has a watermark. **You** | Keep only the real differences | S | plans.ts:92-152 |
| A81 | "Até 12 pessoas na tela" is sold, but the room was designed for about six guests. **You** | Publish the highest number that passes a real test | M | plans.ts:123, 148 |
| A82 | The closed plan rows say "3 horas de transmissão ao vivo"; "por mês" appears only after opening the row. **You** | Add it | S | ListaDePlanos.tsx:42-45 |
| A83 | The FAQ says any RTMP server works, but the trial locks your own server. **You:** choose one of the two fixes | Say "servidor RTMP próprio: a partir do plano Standard", or open it during the trial until plans are on sale | S | SecoesDoSite.tsx:103, 617 |
| A84 | "Os arquivos que você abre e a gravação ficam no seu computador" is false for clips, logos and backgrounds | "O PDF e a gravação ficam…" | S | SecoesDoSite.tsx:482 |
| A85 | The site doesn't say that PwStreamer has no viewer or registration page (people watch on YouTube, Facebook and so on), or what happens after day 30. That a computer is needed appears only inside one closed FAQ answer | Three short FAQ answers, and one line on phone signup | S | SecoesDoSite.tsx:606-631, AuthAndPricing.tsx:362 |
| A86 | The site says the script is saved when scheduling, but it is written later, in the studio | Correct the sentence | S | SecoesDoSite.tsx:306, 347 |
| A87 | Signing in with the wrong Google account creates a new empty account, without showing the terms (code) | One line under the button | S | AuthAndPricing.tsx:282-295 |
| A88 | Cancelling at Google returns to the wrong screen, or to a stuck button (code) | Return to the screen it started from | S | AuthAndPricing.tsx:132-154 |
| A89 | On a phone the names, the price and the QR hint in the hero picture are 4 to 6 px tall. On every screen the "Câmera" card shows a grey dome instead of a person | Bigger text; show the head | S | PalcoDeDemonstracao.tsx:70, SecoesDoSite.tsx:552 |
| A90 | The demo's QR code has no `https://`, so some phones may search for the text instead of opening the page (not tested) | Add `https://` | S | PalcoDeDemonstracao.tsx:157 |
| A91 | No browser icon and no picture when the link is shared | Add both | S | index.html |
| A92 | The legal dialogs still have the old look | Do it with A23 | S | LegalModals.tsx |
| A93 | Fonts load in a chain from Google, which delays the first text | Load them directly, or host them | S | index.css:5 |

### Phone and tablet studio

| # | What happens | Fix | Size | Where |
| --- | --- | --- | --- | --- |
| A94 | On a phone, Preparar says "Entrar ao vivo, no alto", and no such button exists there | Its own sentences for small screens | S | PainelPreparo.tsx:177, 186 |
| A95 | On a tablet the live's name shrinks to "A.." | Move the pill and "Canais" to the strip below | S | BarraDoEstudio.tsx:191-231 |
| A96 | At 200% zoom the dock hides the lower third of the picture | Solve with A8 | S | MonitoresDoEstudio.tsx:293-296 |

## Earlier findings, checked again

**The studio audit of 18 December** (`10-STUDIO-AUDIT.md`, still in PR #73). v4 was visual only, so most of these were never scheduled.

| # | Finding | Now |
| --- | --- | --- |
| E1 | Chat doesn't show messages | **Open**: A7. P0 in that audit; P1 here, because the chat is a private notepad today: viewers see only a message you pin, and a live can go on without it |
| E2 | Selected state had no contrast | **Partly fixed**: clear for the scenes and for the microphone, camera and recording. Still faint: "Tela", "Guias" and "Oferta" when they are on (only a small blue dot), and the open item in the tool rail and the navigation (about 1.31:1). A blue outline would fix both; do it with A48 |
| E3 | A dropped live leaves no trace | **Open**: A2 |
| E4 | Screen sharing drops the guests | **Open, and worse than reported**: they lose sound too, A1 |
| E5 | No names on the picture | **Open**: A10 |
| E6 | Can't mute or remove a guest | **Open**: A11 |
| E7 | A guest removed by a new link isn't told | **Open, but smaller than reported**: the false "No programa" goes away after about 4 seconds, and then the guest waits for ever without an explanation, A60. The fix for A9 doesn't solve this |
| E8 | No colour hierarchy | **Partly fixed**: states have colours now, but "chosen" still has four looks, A48 |
| E9 | No shortcuts | **Open**: A15 |
| E10 | The studio's look isn't saved | **Open**: A16 |
| E11 | A phone can't go live or end | **Open**: A13 |
| E12 | Stopping a share says nothing | **Open**: A38 |
| E13 | The price applies only on Enter or on leaving the field | **Open, on purpose**: the field explains it. Low value to change. |
| E14 | The Pessoas panel cuts names | **Open**: see "tool panel" under Questioning v4 |
| E15 | Chat is lost on reload; its moderation can't be changed (code) | **Open**: decide with A7 |
| E16 | Small targets, scenes without names | **Partly fixed**: the dock has words and big targets; scenes still have no names |

**The redesign re-audit of 16 December** ([report 09](09-REAUDIT-REPORT.md)): the findings that were still open or partly fixed then, plus the new ones it raised.

| # | Now |
| --- | --- |
| 3, 11, 12, 14, 22, 26, 28, 29, 30, 31, 32 | **Fixed.** 22 was checked in the code only. Two left something smaller behind: the sentence added for 26 is wrong on tablets (A14), and after 28 some buttons inside pages still lose the focus (A74). |
| 23 | **Partly fixed:** "Reagendar" still opens a dialog called "Editar webinar" (read in the code) |
| 27 | **Partly fixed:** the empty band is gone, but the summary can be wrong, A27 |
| 4 | **Not checked:** it is about production, which this audit didn't touch |

## Scores

Scale from 1 to 5, as in reports 06 and 09: 1 blocks the task, 3 needs a workaround, 5 is clear and reliable. Each cell shows 16 December → now; one number means no change, and "—" means not scored.

**Lower numbers don't mean v4 made the app worse.** This audit tested things that reports 06 and 09 didn't: the sound the public gets, dropped connections, lost devices, short laptop windows, and each claim on the site. Only the drop in Webinars, and part of the one in production tools (A8), come from v4. The three scores that fell to 2 come from the last tests: A1, A3 and A9 for the guest room, A2, A4 and A5 for the transmission.

| Surface | Hierarchy | Discoverability | Task completion | Error recovery | Accessibility | Responsive |
| --- | --- | --- | --- | --- | --- | --- |
| Public home | 5 → 4 | 4 | 4 → 3 | — → 4 | 4 | 4 |
| Sign-in and signup | 4 | 4 | — | 2 → 3 | — → 4 | 4 |
| Dashboard | 5 → 4 | 4 | 4 | 4 | 3 → 4 | 3 → 4 |
| Webinars and scheduling | 4 | 4 | 4 → 3 | 4 | 4 | 4 |
| Channels | 4 | 4 → 3 | 4 → 3 | 4 → 3 | 4 | 4 |
| Studio: setup and devices | 4 | 4 | 4 | 4 | 3 → 4 | 3 |
| Studio: production tools | 4 → 3 | 4 → 3 | 4 → 3 | 4 → 3 | 3 | — → 3 |
| Guest room and host controls | 5 → 4 | 4 | 4 → 2 | 4 → 2 | — → 3 | 4 |
| Local recording | 4 → 5 | 4 | 4 | 3 → 4 | — → 4 | — |
| Transmission | 4 | 4 | 4 | 3 → 2 | — → 4 | 2 |
| Settings, account and plan | 3 → 4 | 4 → 3 | 2 | — | 4 | 4 |
| Admin | 4 | 4 | 4 | — | — → 4 | — → 4 |

**Speed is not scored.** This machine was busy with other projects, so the numbers can't be compared with December 16. On the slow-phone profile the headline took 4.2–4.7 s (target 2.5 s), layout shift was 0.07 (target 0.1), and the slowest tap took 350–430 ms (target 200 ms). The code the browser downloads is about the same size: 152 kB for the main part (150 kB on 16 December) and 61 kB for the studio, both compressed. Measure again on a quiet machine before drawing conclusions.

## What works well

- **A live to two channels (test receivers on this computer):** one channel failed and came back without disturbing the other. The list gives each channel's state, the reason and for how long.
- **Ending and leaving:** the dialogs say exactly what happens to the public. Leaving or closing the tab during a recording asks first.
- **Failing to start** a live leaves a clear, lasting explanation. That is the model for A2.
- **Recording** is obvious: a red tile, a timer, and the word in three places.
- **Webinars:** loading, failure and old-copy states say what is happening, and a failure offers "Tentar de novo". The Agenda card and the channels don't do this yet (A63).
- **The webinar form:** each missing field has its own sentence, and focus goes to the first one.
- **Reading and reaching:** no text at rest fails contrast in either theme, nothing scrolls sideways from 320 to 1920 px, "Pular para o conteúdo" comes first on the site, in the account pages and in the studio, and there were no console errors in normal use.
- **No invented proof on the site:** every demo is labelled as one, and there are no made-up customers or numbers. Some claims about the product are still wrong (A23, A24, A80 to A86).

## How it was tested

| | |
| --- | --- |
| **App** | `main` at 65698cb, run locally. Speed on the production build. |
| **Browser** | Chrome, automated, with a generated camera picture and test sound |
| **Sizes** | 1440, 1024, 768 and 390 px on the site's home, the account pages and the studio. 1440 px, and most also at 390 px, on sign-in, signup and admin. About 1280 and 390 px in the guest room. 320 and 1920 px, 200% zoom and laptop windows as spot checks. Dark at every size, light at 1440 px. |
| **Live** | The local engine sending to a local receiver, with real sound measured on the other side. Tried: a failing channel, the engine stopped, a slow upload, a lost microphone, a second browser, signing out in another tab. |
| **Guests** | Up to two at once, in separate browsers |
| **Review** | Nine read-only reviewers over the captures and the code: six looked for problems, two tried to disprove them, one looked for gaps. Every P0 and P1 was seen in the app, either in the first round or in a second one after the review (A2 to A6, A8, A9 and A17 to A20). The 15 joins behind A3 are from that second round. Five more readers then checked this text against the evidence and the code, one of them only to disprove A3, and it was corrected each time. |
| **Automated checks** | All pass: `verify` (51 tests, 225 contrast pairs), `ds:check`, `test:servidor` (26), `test:motor` (6), `build` |
| **Data** | Only the local test account was changed, and it was restored. Guest links and customer names are masked in the captures. |

## Not tested

**Please try these yourself.** Numbers 1, 2, 3 and 5 need other devices, programs or accounts. Number 4 needs a free computer for an hour.

1. **A guest from another real computer and from a phone on 4G.** Put them on stage and ask what they see and hear (A3). This matters most.
2. **Safari and Firefox**, and an invite opened inside WhatsApp on an iPhone.
3. **Signing in with Google** using a new account, then connecting a real YouTube channel.
4. **A one-hour recording**, then opening the file and jumping to the middle.
5. **A screen reader** (VoiceOver or NVDA) in the guest room.

Also not covered:

- **The first day of a new customer, from start to finish:** new account, first stream key, first live. Worth doing yourself, together with number 3.
- The teleprompter window, real 1080p output and paid plans.
- The published site and engine, which may be older than the version audited here.
- Lives longer than a few minutes, more than two guests, and a password-protected PDF.
