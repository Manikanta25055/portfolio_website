# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start                                   # Development server
npm run build                               # Production build (output: /build)
CI=true npx react-scripts test --watchAll=false   # Jest + React DOM test suite, single run
```

Tests live in `src/components/EngineeringJournal.test.js`. They check things like the number of project illustrations, the certification filter, the LinkedIn URL and the design rules below. Update them when you change the matching data.

There is no GitHub Actions CI. The only check on PRs is Vercel's preview deployment.

## Architecture

A single-page React 18 portfolio (Create React App, `react-scripts` 5). There is no router, no state library and no animation library. The only dependencies are `react` and `react-dom`.

- `src/index.js` → `src/App.js` → `src/components/EngineeringJournal.js`. App only renders `<EngineeringJournal />`.
- **`src/data/portfolio.js` holds all the content.** Edit it to change any text or links. Exports:
  - `PERSONAL`: name, contact details, `summary` and `summaryNote` (the hero paragraphs)
  - `UPCOMING_ROLE`, `PAST_ROLE`: the Goldman Sachs and Boeing lines under the hero, written as plain sentences
  - `EDUCATION`, `EXPERIENCE`, `PROJECTS`, `SKILL_GROUPS`, `RESEARCH` (patent applications), `CERTIFICATIONS`
- **`EngineeringJournal.js`** holds every section component plus small hooks:
  - `Section`: the shared section layout (heading on the left, content on the right, a rule above)
  - `useActiveSection`: IntersectionObserver that drives nav highlighting
  - `useScrollProgress`, `useHeaderVisibility`: the header hides while scrolling down
  - `useCopy` / `copyText`: clipboard with a legacy fallback (copy email, copy project link)
  - `CommandPalette` + `usePaletteShortcut`: ⌘K / Ctrl K quick navigation over sections, projects and actions; opened from the header Search button too
- Projects open from shareable links `/#project/<id>` (`projectFromHash`); opening a project sets the hash and closing clears it.
- **`ProjectDiagrams.js`** draws an SVG schematic (400×200 viewBox) for each project:
  - Diagrams are built from the `Box`, `Arrow` and `WindowChrome` primitives and `dg-*` CSS classes.
  - The `DIAGRAMS` map is keyed by project `id`. A project with no entry renders no figure.
  - Motion primitives: `Packet`, `Stream` and `Led` (LEDs are steady, they do not blink). Classes `dg-draw` (with `pathLength="1"`), `dg-playhead`, `dg-meter`, `dg-stage-token`, `dg-flash`, `dg-eq` and `dg-alert-ring`. Timing goes through `--dur`, `--delay`, `--dx`, `--steps`.
  - Figures animate only while on screen (`useOnScreen` adds `.is-live`). Reduced motion stops them all.

**Section order (DOM and nav):** Home (hero) → Experience → Projects → Skills → Education → Research → Contact.

### Projects

- Each item in `PROJECTS` has these fields: `id`, `title`, `subtitle`, `period`, `overview`, `link` (or `null`), `highlights[]`, `stack[]`, optional `patent: { number, status }`.
- Projects render as rows (text left, schematic right). The title and "Read the details" open a `ProjectModal` with the figure, highlights, stack and repo link.
- The newest project goes **first** in the array.
- When you add a project, also add a diagram to `DIAGRAMS` and update the illustration count in the test.

## Styling

- All CSS is in `src/App.css`, in labelled blocks: Header, Command palette, Shared, Hero, Sections, Projects, Diagram primitives, Project modal, Skills, Research, Contact, Responsive, accessibility media queries.
- Design tokens are CSS variables at the top of the file: white background `--bg`, `--figure` (light grey behind schematics), ink `--ink` / `--ink-2`, `--muted`, `--subtle`, lines `--line`, accent `--red` `#b62f21` (links on hover, the active nav item, schematic highlights).
- Fonts: `--sans` (IBM Plex Sans) and `--mono` (IBM Plex Mono, for dates, tools and schematics). No serif and no italics.
- Use the variables, not hard-coded colours.
- Every animation must be disabled in the `@media (prefers-reduced-motion: reduce)` block.

## Design rules (Dec 2026)

The owner asked for the site to drop the common signs of an AI-made website. Do not add any of these back:

1. Arrows on buttons or links (↗ ↓ → ↵ and the like)
2. Middle dots between words (·); use commas or plain sentences
3. Eyebrows: small labels above headings or titles
4. Cream or beige backgrounds
5. An italic word or phrase in a headline (no italics at all)
6. Sparkle icons
7. Wrapping everything in cards; use rules and whitespace
8. The word "quiet"
9. Numbered sections or items (01, P/01, Fig. 01)
10. Pulsing or blinking dots, green or otherwise
11. Blurry glows or gradients behind the hero (no glass blur either)
12. Instrument Serif or any display serif
13. Coloured left borders
14. Rows of icon cards
15. Pills or chips above the headline (avoid pills generally)
16. The word "real"
17. Made-up or filler stats; numbers only inside sentences about measured work
18. Two-word sentences and punchy taglines
19. Sections fading or sliding in on scroll
20. Dithering, grain or noise textures

The test `keeps the page free of the AI-template patterns` checks some of these.

## Deployment

- Deployed on Vercel (`vercel.json`: security headers, SPA rewrite, résumé redirects).
- Every PR gets a Vercel preview deployment. Merges to `main` deploy to production at veeramanikanta.in.
- Static files are in `public/`: résumé PDF, `logos/`, `sitemap.xml`, `robots.txt`. Reference them through the `asset()` helper (`process.env.PUBLIC_URL`).
- Page title, social meta tags and the JSON-LD `Person` block are in `public/index.html`. Keep them in step with the role and headline. The link-preview image is `public/og-image.png` (1200×630); regenerate it when the headline or roles change.

## Workflow Rules

- Push to GitHub PR after EVERY task, no exceptions. Even single-file edits must be committed and pushed immediately.
- Do not batch changes across multiple tasks before pushing. Each completed task = one commit + push.
- Do not take screenshots to verify changes. The user will check the output manually. Only take screenshots if explicitly asked.
