# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start                                   # Development server
npm run build                               # Production build (output: /build)
CI=true npx react-scripts test --watchAll=false   # Jest + React DOM test suite, single run
```

Tests live in `src/components/EngineeringJournal.test.js`. They check things like the number of project illustrations, the practice-area labels, the certification filter and the LinkedIn URL. Update them when you change the matching data.

`.github/workflows/test.yml` calls Playwright, but the repo has no Playwright config or tests and the workflow has never run. Don't rely on it.

## Architecture

A single-page React 18 portfolio (Create React App, `react-scripts` 5). There is no router, no state library and no animation library. The only dependencies are `react` and `react-dom`.

- `src/index.js` → `src/App.js` → `src/components/EngineeringJournal.js`. App only renders `<EngineeringJournal />`. There is no loading screen.
- **`src/data/portfolio.js` holds all the content.** Edit it to change any text, numbers or links. Exports:
  - `PERSONAL`: name, contact details, `summary` and `summaryNote` (the hero paragraphs)
  - `UPCOMING_ROLE`: role, company, `start`, `duration`, label
  - `HERO_FOCUS`: phrases cycled in the hero's "Building …" pill
  - `HERO_DOMAINS`: area chips under the hero text
  - `STATS`: the four-figure stat strip
  - `EDUCATION`, `EXPERIENCE`, `PROJECTS`, `SKILL_GROUPS`, `RESEARCH`, `CERTIFICATIONS`
- **`EngineeringJournal.js`** contains every section component plus small hooks:
  - `useActiveSection`: IntersectionObserver that drives nav highlighting
  - `useReveal`: adds `.is-visible` to `[data-reveal]` elements
  - `useScrollProgress`, `useHeaderVisibility`: the header hides while scrolling down
  - `useScrollCue`
  - `useRotatingIndex`: the hero pill rotation; it stops under reduced motion
- **`ProjectDiagrams.js`** draws an SVG schematic (400×200 viewBox) for each project:
  - Diagrams are built from the `Box`, `Arrow` and `WindowChrome` primitives and `dg-*` CSS classes.
  - The `DIAGRAMS` map is keyed by project `id`. A project with no entry renders no figure.

**Section order (DOM and nav):** Home (Hero + upcoming-role card + PracticeMap + stat strip) → Experience → Projects → Skills → Education → Research → Contact.

### Projects

- Each item in `PROJECTS` has these fields:
  - `id`, `title`, `subtitle`, `period`, `badge`, `overview`, `link` (or `null`)
  - `highlights[]`, `stack[]`
  - `metrics[]`: exactly 4 `{ value, label }` pairs
  - optional `patent: { number, status }`, which renders a `PatentNote` on the card and in the modal
- Cards open a `ProjectModal` with a figure, metrics, highlights, stack and a repo link.
- The newest project goes **first** in the array. On screens wider than 840px the first card spans the full row (figure left, text right).
- When you add a project, also do these:
  - add a diagram to `DIAGRAMS`
  - update the Projects intro count ("Seven current projects…") in `EngineeringJournal.js`
  - update the `Featured systems` value in `STATS`
  - update the illustration count in the test

### Legacy, unused code

These files come from an earlier game-style version of the site. Nothing reachable from `App.js` imports them:
- `src/components/` `GameCanvas`, `GameMenu`, `HUD`, `NPC`, `Player`, `TileMap`, `TitleScreen`, `TouchControls`, `DialogBox`, `LoadingScreen`
- `src/components/panels/*`
- `src/game/*`
- `src/hooks/useGameInput.js`

Don't edit them to change the live site.

## Styling

- All CSS is in `src/App.css` (~2,200 lines), in labelled blocks: Navigation, Shared, Hero, Experience, Projects, Diagram primitives, Featured project, Patent note, Project modal, Skills, Education, Research, Contact. Responsive rules and accessibility media queries are at the end.
- Design tokens are CSS variables at the top of the file:
  - Paper background: `--paper` `#f4efe6`. Ink: `--ink` `#151515`, with `--muted` and `--subtle`. Lines: `--line`.
  - **Accent `--red` `#b62f21`**, used for highlights, badges, active states and the hero's emphasised words.
  - Fonts: `--sans` (Space Grotesk) and `--serif` (Fraunces).
  - Easing: `--ease-out` `cubic-bezier(0.22, 1, 0.36, 1)`.
- Use the variables, not hard-coded colours. For translucent accents, use `rgba(182, 47, 33, α)`.
- Animations are plain CSS keyframes and transitions, with no JS animation library:
  - scroll reveal via `[data-reveal]` / `.is-visible`
  - hero line-rise, accent sheen and rotating word
  - diagram dash/pulse
  - modal-in
- Every animation must be disabled in the `@media (prefers-reduced-motion: reduce)` block. `prefers-contrast` and `prefers-reduced-transparency` are handled there too.

## Design theme

i want you to design each and every button, page, box,  and everything to modern, apple ui style, minimalistic, theme. (glass theme, faded) so that
with the same color theme everything looks modern.

In practice:
- Glass surfaces use a translucent paper fill (`rgba(255, 252, 246, 0.5–0.6)`), a light white border, `backdrop-filter: blur(12–14px) saturate(140–150%)`, a soft inset highlight and a faint drop shadow.
- Pills use `border-radius: 999px`.

## Deployment

- Deployed on Vercel (`vercel.json`: security headers, SPA rewrite, résumé redirects).
- Every PR gets a Vercel preview deployment. Merges to `main` deploy to production at veeramanikanta.in.
- Static files are in `public/`: résumé PDF, `logos/`, `sitemap.xml`, `robots.txt`. Reference them through the `asset()` helper (`process.env.PUBLIC_URL`).
- Page title and social meta tags are in `public/index.html`. Keep them in step with the role and headline.

## Workflow Rules

- Push to GitHub PR after EVERY task, no exceptions. Even single-file edits must be committed and pushed immediately.
- Do not batch changes across multiple tasks before pushing. Each completed task = one commit + push.
- Do not take screenshots to verify changes. The user will check the output manually. Only take screenshots if explicitly asked.
