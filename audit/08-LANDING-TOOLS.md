# Landing page: interactive showcase tools

**16 December 2026 · for step 6 of the [redesign brief](05-PRODUCT-REDESIGN-BRIEF.md), in direction D ([07-VISUAL-DIRECTIONS.md](07-VISUAL-DIRECTIONS.md))**

The owner asked for a landing page with dynamic, interactive screens that show the app and its features, built with the best library and skill available. This records what was compared, what was chosen and why, and the prototype on the design canvas.

## Recommendation

| Need | Use | Not |
| --- | --- | --- |
| Interactive app screens, state changes, scene layouts | **Motion** (`motion`, already a dependency at ^12.23) | GSAP |
| Scroll reveals and progress | **CSS scroll-driven animations** (`animation-timeline: view()`), Motion's `useScroll` where JS is needed | GSAP ScrollTrigger, Lenis |
| Ready-made showcase pieces (marquee, beams, bento, device frames) | **Magic UI**, copied component by component into `src/components/ui/` | Aceternity UI, React Bits, Motion+ |
| Building it | the **`animate`** skill for each motion decision, with **`impeccable`** keeping D in `DESIGN.md` | |

## Why

- **One animation system.** The brief asks for a single styling system and no wholesale dependency installs. Motion is already in the app, and it is the React-native option: `AnimatePresence` for screens that enter and leave, `layout` for scene changes, gestures for drag. GSAP is now free, including SplitText and the former members-only plugins, and its ScrollTrigger is the stronger tool for pinned, scrubbed scroll storytelling. But it is imperative and would be a second system. The brief also rules out ornamental motion, which is GSAP's main advantage here.
- **Size.** Motion's `m` component with `LazyMotion` starts at about 6 kB instead of about 34 kB for the full `motion` component. Load the animation features only on the public page, which the brief already wants split from the studio. Published size figures for both libraries vary from source to source; measure in the real build.
- **Scroll without JavaScript.** CSS scroll-driven animations are now Baseline in every major engine: Chrome and Edge 115, Safari 26 and Firefox 159 (27 October 2026). Section reveals can run on the compositor with no library. Firefox needs a non-zero `animation-duration` for them to run.
- **No smooth-scroll library.** Lenis now honours `prefers-reduced-motion` by default (from 1.3.26). One integration guide still warns that it breaks overscroll, CSS scroll-snap and programmatic scrolling by assistive technology. Native scrolling stays.
- **Magic UI over the alternatives.** Magic UI is MIT for its free components, supports Tailwind 4 and React 19, and is built on Motion, so its parts add no new dependency. Aceternity UI keeps much of its catalogue behind a paid licence and leans toward showy sections. React Bits is listed under MIT plus Commons Clause, which restricts commercial use, so it needs a licence check first. Motion+ (AnimateNumber, Ticker, Typewriter, Cursor) is a paid one-time purchase that nothing here needs.
- **Skill.** `animate` works through the right questions in order: whether to animate at all, then purpose, properties, curve, interruption and exit. That suits a page where every motion has to earn its place. `impeccable` is already wired into this repository and its `DESIGN.md` sidecar, so D's rules stay recorded as they ship.

## The interactive showcase, section by section

Every screen is the real interface rebuilt in React with sample data: no video, no screenshots, no backend. Each one says on screen that it is a demonstration.

1. **Hero.** The live studio demo (prototype below): scenes, guest, offer and going live.
2. **Canais.** The channel list animates through connecting, on air and no key. Each row says what it means.
3. **Estúdio.** A tab per task group (Preparar, Pessoas, Apresentar, Personalizar, Conversa) swaps the side panel with a `layout` transition.
4. **Webinars.** Agendar, Preparar and Apresentar as a short sequence. The schedule card becomes the dashboard's readiness list.
5. **Ofertas.** The visitor types a title and price, and the QR card on the program updates as they type.
6. **Ferramentas.** A bento grid of small live pieces: teleprompter scroll, PDF page turn, recording timer.
7. **Planos and FAQ.** Static. Motion here would only slow the reading.

Rules for all of them:
- A reveal plays once.
- Nothing loops forever except the on-air clock.
- `prefers-reduced-motion` turns every transition into a cut.
- Every control is a real button that works from the keyboard and by touch.

## Prototype

"D · Demonstração interativa" on the [design canvas](https://claude.ai/artifact/PrSqLxiHs5VjgG1E1ZeQCD) (Play menu → Prototypes) is the hero demo, built with CSS transitions because the canvas cannot load libraries. In the app it would use Motion's `layout`.

What it does:
- **Scenes:** four scene buttons move the slide, both cameras and the offer to new places.
- **Guest and offer:** "Pôr Rafael no palco" and "Mostrar oferta" fade those elements in and out.
- **Going live:** "Entrar ao vivo" goes through connecting to on air. The red glow comes on, the clock runs, and the channel line updates.

Checked by clicking through it in Chromium. Keyboard use and reduced motion were not checked.

## Sources

- [Motion vs GSAP in React (Syncfusion)](https://www.syncfusion.com/blogs/post/motion-vs-gsap-react)
- [GSAP vs Motion, 2026 comparison (annnimate)](https://annnimate.com/compare/gsap-vs-motion)
- [Webflow makes GSAP 100% free](https://webflow.com/blog/gsap-becomes-free)
- [GSAP standard licence](https://gsap.com/community/standard-license/)
- [Motion: reduce bundle size](https://motion.dev/docs/react-reduce-bundle-size)
- [Motion+ pricing](https://motion.dev/pricing)
- [Magic UI: Tailwind v4](https://v3.magicui.design/docs/tailwind-v4)
- [react-bits vs Aceternity UI vs Magic UI (PkgPulse)](https://www.pkgpulse.com/guides/react-bits-animated-components-2026)
- [Magic UI alternatives (DesignRevision)](https://designrevision.com/alternatives/magic-ui)
- [Firefox 159 scroll animations (InfoQ)](https://infoq.com/news/2026/12/firefox-159-scroll-animations)
- [A guide to scroll-driven animations with just CSS (WebKit)](https://www.webkit.org/blog/17101/a-guide-to-scroll-driven-animations-with-just-css/)
- [Lenis README](https://raw.githubusercontent.com/darkroomengineering/lenis/main/README.md)
- [Lenis smooth scroll template (skill-wiki)](https://skill-wiki.github.io/atom/frontend-design/template-lenis-smooth-scroll)
