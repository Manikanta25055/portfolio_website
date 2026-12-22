# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start                                   # Development server
npm run build                               # Production build (output: /build)
CI=true npx react-scripts test --watchAll=false   # Jest + React DOM test suite, single run
```

Tests live in `src/components/EngineeringJournal.test.js`. They check things like the number of project illustrations, the practice-area labels, the certification filter and the LinkedIn URL. Update them when you change the matching data.

There is no GitHub Actions CI. The only check on PRs is Vercel's preview deployment.

## Architecture

A single-page React 18 portfolio (Create React App, `react-scripts` 5). There is no router, no state library and no animation library. The only dependencies are `react` and `react-dom`.

- `src/index.js` → `src/App.js` → `src/components/EngineeringJournal.js`. App only renders `<EngineeringJournal />`. There is no loading screen.
- **`src/data/portfolio.js` holds all the content.** Edit it to change any text, numbers or links. Exports:
  - `PERSONAL`: name, contact details, `summary` and `summaryNote` (the hero paragraphs)
  - `UPCOMING_ROLE`: role, company, `start`, `duration`, label (top card of the hero deck)
  - `PAST_ROLE`: the Boeing internship and PPO, the lower card of the hero card deck (`RoleDeck`)
  - `EDUCATION`, `EXPERIENCE`, `PROJECTS`, `SKILL_GROUPS`, `RESEARCH`, `CERTIFICATIONS`
- **`EngineeringJournal.js`** contains every section component plus small hooks:
  - `useActiveSection`: IntersectionObserver that drives nav highlighting
  - `useScrollProgress` (moves the header rule through a ref and places one tick per section), `useHeaderVisibility`: the header hides while scrolling down
  - `useCopy` / `copyText`: clipboard with a legacy fallback (copy email, copy project link)
  - `CommandPalette` + `usePaletteShortcut`: ⌘K / Ctrl K quick navigation over sections, projects and actions; opened from the header search pill too
  - `RoleDeck`: the stacked Goldman Sachs / Boeing cards in the hero. Click to shuffle, or drag and throw. The pose lives in CSS variables (`--x`, `--y`, `--tilt`, `--lift`, `--side`)
  - `morphFigure`: view transition that carries a project's drawing between its card and the modal
  - `projectsUsing`: matches a skill to project `stack` entries, so linked skills are derived from the data
  - `SignalPath`: the "From a clock edge to a business decision" panel under the hero. `SIGNAL_STAGES` has four stages shown as rows, each with a live mini SVG (`ClockGlyph`, `VisionGlyph`, `ControlGlyph`, `AnalyticsGlyph`), and each opens a project or section
- **`motion.js`** holds the shared motion helpers: `useGlide` (one highlight that travels between list items), `useReflow` (height and row animation when a list changes), `RollLabel` (two-state button label), `MeasuredWord` (the headline word with a dimension line showing its rendered width), `useOnScreen`, `prefersReducedMotion`.
- Projects open from shareable links `/#project/<id>` (`projectFromHash`); opening a card sets the hash and closing clears it.
- **`ProjectDiagrams.js`** draws an SVG schematic (400×200 viewBox) for each project:
  - Diagrams are built from the `Box`, `Arrow` and `WindowChrome` primitives and `dg-*` CSS classes.
  - The `DIAGRAMS` map is keyed by project `id`. A project with no entry renders no figure.
  - Every diagram is live. Use the motion primitives `Packet` (one dot or frame moving from x1,y1 to x2,y2), `Stream` (evenly spaced packets) and `Led` (a steady light; it does not blink). Use the classes `dg-draw` (with `pathLength="1"`), `dg-playhead`, `dg-meter`, `dg-stage-token` (steps through pipeline cells), `dg-flash` and `dg-eq`. Timing goes through `--dur`, `--delay`, `--dx`, `--steps`.
  - Figures animate only while on screen (`useOnScreen` adds `.is-live`). Reduced motion stops them all.

**Section order (DOM and nav):** Home (Hero + role card deck + SignalPath) → Experience → Projects → Skills → Education → Research → Contact.

### Projects

- Each item in `PROJECTS` has these fields:
  - `id`, `title`, `subtitle`, `period`, `overview`, `link` (or `null`)
  - `highlights[]`, `stack[]`
  - `metrics[]`: up to 4 `{ value, label }` pairs, each a number he measured (no filler words such as Live or Multi)
  - optional `patent: { number, status }`, which renders a `PatentNote` on the card and in the modal
- Cards open a `ProjectModal` with a figure, metrics, highlights, stack and a repo link.
- The newest project goes **first** in the array. On screens wider than 840px the first card spans the full row (figure left, text right).
- When you add a project, also do these:
  - add a diagram to `DIAGRAMS`
  - update the Projects intro count ("Seven current projects…") in `EngineeringJournal.js`
  - update the illustration count in the test

## Styling

- All CSS is in `src/App.css` (~2,200 lines), in labelled blocks: Navigation, Shared, Hero, Experience, Projects, Diagram primitives, Featured project, Patent note, Project modal, Skills, Education, Research, Contact. Responsive rules and accessibility media queries are at the end.
- Design tokens are CSS variables at the top of the file:
  - Paper background: `--paper` `#f4efe6`. Ink: `--ink` `#151515`, with `--muted` and `--subtle`. Lines: `--line`.
  - **Accent `--red` `#b62f21`**, used for highlights, active states and the hero's accent line (upright, never italic).
  - Fonts: `--sans` (Space Grotesk) and `--serif` (Fraunces, loaded as a variable font, weights 400 to 800).
  - Easing: `--ease-out`, `--settle` (things that travel, no overshoot) and `--spring` (things pressed or let go, small overshoot). The last two are `linear()` springs with a cubic-bezier fallback.
- Use the variables, not hard-coded colours. For translucent accents, use `rgba(182, 47, 33, α)`.
- Animations are plain CSS keyframes and transitions, with no JS animation library:
  - diagram packets, LEDs, drawing traces, pipeline steps (see Projects)
  - signal-path glyphs (`sg-*`), paused off screen
  - modal-in, deck shuffle, view transitions
- New motion should answer something the visitor does. Do not add hover-lift on cards; cards show corner registration marks instead.
- The build sorts CSS declarations, so write `animation-timeline` with animation longhands, never next to the `animation` shorthand.
- Small text is sentence case, 12px or larger. No tracked-out capitals (diagram labels excepted).
- **Phones (≤840px) have their own layout:** the header is a dock at the bottom, projects are a swipeable row with a position rule, and the modal is a bottom sheet with a pull handle (≤600px). Experience entries show one point until expanded (≤600px).
- Every animation must be disabled in the `@media (prefers-reduced-motion: reduce)` block. `prefers-contrast` and `prefers-reduced-transparency` are handled there too.

## Design theme

i want you to design each and every button, page, box,  and everything to modern, apple ui style, minimalistic, theme. (glass theme, faded) so that
with the same color theme everything looks modern.

In practice:
- Glass surfaces use a translucent paper fill (`rgba(255, 252, 246, 0.5–0.6)`), a light white border, `backdrop-filter: blur(12–14px) saturate(140–150%)`, a soft inset highlight and a faint drop shadow.
- Pills use `border-radius: 999px`.

## Design rules (Dec 2026)

Keep the theme above. The owner asked for these signs of an AI-made website to stay off the site:

1. Arrows on buttons or links (↗ ↓ → ↵)
2. Middle dots between words (·); use commas or sentences
3. Eyebrows: small labels above headings (section headings are the plain section name)
4. Cream backgrounds beyond the existing paper theme; no new tinted washes
5. An italic word in a headline (no italics anywhere)
6. Sparkle icons
7. Wrapping everything in cards; add no new nested cards
8. The word "quiet"
9. Numbered sections or items (01, P/01, Fig. 01)
10. Pulsing or blinking dots, green or otherwise
11. Blurry glows behind the hero
12. Instrument Serif
13. Coloured left borders
14. Rows of icon cards
15. Pills or chips above or around the headline
16. The word "real"
17. Made-up or filler stats
18. Two-word sentences and punchy taglines
19. Sections fading or sliding in on scroll
20. Dithering, grain or noise textures

The test `keeps the theme free of the AI-template details` checks several of these.

## Deployment

- Deployed on Vercel (`vercel.json`: security headers, SPA rewrite, résumé redirects).
- Every PR gets a Vercel preview deployment. Merges to `main` deploy to production at veeramanikanta.in.
- Static files are in `public/`: résumé PDF, `logos/`, `sitemap.xml`, `robots.txt`. Reference them through the `asset()` helper (`process.env.PUBLIC_URL`).
- Page title, social meta tags and the JSON-LD `Person` block are in `public/index.html`. Keep them in step with the role and headline. The link-preview image is `public/og-image.png` (1200×630); regenerate it when the headline or roles change.

## Workflow Rules

- Push to GitHub PR after EVERY task, no exceptions. Even single-file edits must be committed and pushed immediately.
- Do not batch changes across multiple tasks before pushing. Each completed task = one commit + push.
- Do not take screenshots to verify changes. The user will check the output manually. Only take screenshots if explicitly asked.
