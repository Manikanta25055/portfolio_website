import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import goldmanSachsLogo from '../assets/goldman-sachs.png';
import ProjectIllustration from './ProjectDiagrams';
import { MeasuredWord, RollLabel, prefersReducedMotion, useGlide, useOnScreen, useReflow } from './motion';
import {
  CERTIFICATIONS,
  EDUCATION,
  EXPERIENCE,
  PERSONAL,
  PROJECTS,
  RESEARCH,
  SKILL_GROUPS,
  UPCOMING_ROLE,
  PAST_ROLE,
} from '../data/portfolio';

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'education', label: 'Education' },
  { id: 'research', label: 'Research' },
  { id: 'contact', label: 'Contact' },
];

const asset = (path) => `${process.env.PUBLIC_URL}${path}`;

const SITE_URL = `https://${PERSONAL.website}`;

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (error) {
    // fall through to the legacy path
  }
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.appendChild(field);
  field.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch (error) {
    copied = false;
  }
  field.remove();
  return copied;
}

function useCopy(resetAfter = 1800) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = useCallback(async (text) => {
    const ok = await copyText(text);
    if (!ok) return;
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), resetAfter);
  }, [resetAfter]);

  return [copied, copy];
}

const PROJECT_HASH = /^#project\/(.+)$/;

function projectFromHash() {
  const match = window.location.hash.match(PROJECT_HASH);
  if (!match) return null;
  return PROJECTS.find((project) => project.id === decodeURIComponent(match[1])) || null;
}

function useActiveSection() {
  const [active, setActive] = useState('home');

  useEffect(() => {
    const sections = NAV_ITEMS
      .map(({ id }) => document.getElementById(id))
      .filter(Boolean);

    if (!('IntersectionObserver' in window)) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-18% 0px -66% 0px', threshold: [0, 0.08, 0.3] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return [active, setActive];
}

// Drives the header rule directly (no re-render per scroll event) and reports
// where each section starts, so the rule can carry a tick per section.
function useScrollProgress() {
  const barRef = useRef(null);
  const [ticks, setTicks] = useState([]);

  useEffect(() => {
    let frame;
    const scrollable = () => document.documentElement.scrollHeight - window.innerHeight;
    const update = () => {
      const range = scrollable();
      const progress = range > 0 ? Math.min(Math.max(window.scrollY / range, 0), 1) : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
      frame = undefined;
    };
    const requestUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const placeTicks = () => {
      const range = scrollable();
      if (range <= 0) return;
      const next = NAV_ITEMS.slice(1).map(({ id }) => {
        const top = (document.getElementById(id)?.getBoundingClientRect().top ?? 0) + window.scrollY - 92;
        return Math.round(Math.min(Math.max(top / range, 0), 1) * 1000) / 10;
      });
      setTicks((current) => (current.join() === next.join() ? current : next));
      requestUpdate();
    };

    update();
    placeTicks();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', placeTicks);
    const observer = 'ResizeObserver' in window ? new ResizeObserver(placeTicks) : null;
    observer?.observe(document.body);
    return () => {
      window.removeEventListener('scroll', requestUpdate);
      window.removeEventListener('resize', placeTicks);
      observer?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return [barRef, ticks];
}

function useHeaderVisibility(menuOpen) {
  const [hidden, setHidden] = useState(false);
  const previousScroll = useRef(0);

  useEffect(() => {
    if (menuOpen) setHidden(false);

    const updateVisibility = () => {
      const currentScroll = Math.max(window.scrollY, 0);
      const movement = currentScroll - previousScroll.current;

      if (menuOpen || currentScroll <= 24) {
        setHidden(false);
      } else if (movement > 1) {
        setHidden(true);
      } else if (movement < -1) {
        setHidden(false);
      }

      previousScroll.current = currentScroll;
    };

    previousScroll.current = Math.max(window.scrollY, 0);
    window.addEventListener('scroll', updateVisibility, { passive: true });
    return () => window.removeEventListener('scroll', updateVisibility);
  }, [menuOpen]);

  return hidden;
}

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
const PALETTE_SHORTCUT = IS_MAC ? '⌘K' : 'Ctrl K';

function buildPaletteItems(copyEmail) {
  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  const openUrl = (url) => window.open(url, '_blank', 'noopener,noreferrer');

  return [
    ...NAV_ITEMS.map((item) => ({
      id: `section-${item.id}`,
      group: 'Sections',
      label: item.label,
      run: () => scrollTo(item.id),
    })),
    ...PROJECTS.map((project) => ({
      id: `project-${project.id}`,
      group: 'Projects',
      label: project.title,
      hint: project.subtitle,
      run: () => {
        window.location.hash = `project/${project.id}`;
      },
    })),
    { id: 'action-email', group: 'Actions', label: 'Copy email address', hint: PERSONAL.email, run: () => copyEmail(PERSONAL.email) },
    { id: 'action-mail', group: 'Actions', label: 'Write an email', hint: 'Opens your mail app', run: () => { window.location.href = `mailto:${PERSONAL.email}`; } },
    { id: 'action-resume', group: 'Actions', label: 'Open résumé (PDF)', run: () => openUrl(asset('/Gonugondla_Veera_Manikanta_Resume.pdf')) },
    { id: 'action-github', group: 'Actions', label: 'GitHub', hint: '@Manikanta25055', run: () => openUrl(`https://${PERSONAL.github}`) },
    { id: 'action-linkedin', group: 'Actions', label: 'LinkedIn', run: () => openUrl(`https://${PERSONAL.linkedin}`) },
  ];
}

function CommandPalette({ open, onClose }) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [, copyEmail] = useCopy();
  const inputRef = useRef(null);
  const { ref: listRef, follow } = useGlide("[role='option']", "[aria-selected='true']");
  const items = useRef(null);
  if (!items.current) items.current = buildPaletteItems(copyEmail);

  const needle = query.trim().toLowerCase();
  const results = needle
    ? items.current.filter((item) => `${item.group} ${item.label} ${item.hint || ''}`.toLowerCase().includes(needle))
    : items.current;

  useEffect(() => {
    if (!open) return undefined;
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setQuery('');
    setActiveIndex(0);
    inputRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex, listRef]);

  useLayoutEffect(() => {
    if (open) follow(null);
  }, [open, activeIndex, query, follow]);

  if (!open) return null;

  const run = (item) => {
    if (!item) return;
    onClose();
    // let the palette close (and restore scrolling) before acting
    window.setTimeout(item.run, 0);
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => (results.length ? (index + 1) % results.length : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => (results.length ? (index - 1 + results.length) % results.length : 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      run(results[activeIndex]);
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      onClose();
    }
  };

  let lastGroup = null;

  return (
    <div className="palette-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label="Quick navigation"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="palette-search">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            placeholder="Jump to a section, project or action…"
            aria-label="Search the site"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={results[activeIndex] ? `palette-${results[activeIndex].id}` : undefined}
            autoComplete="off"
            spellCheck="false"
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={onKeyDown}
          />
          <kbd>Esc</kbd>
        </div>
        <ul id="palette-list" ref={listRef} className="palette-list" role="listbox" aria-label="Results">
          <li className="glide" role="presentation" aria-hidden="true" />
          {results.length === 0 && <li className="palette-empty" role="presentation">No matches</li>}
          {results.map((item, index) => {
            const header = item.group !== lastGroup ? item.group : null;
            lastGroup = item.group;
            return (
              <React.Fragment key={item.id}>
                {header && <li className="palette-group" role="presentation">{header}</li>}
                <li
                  id={`palette-${item.id}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  className={index === activeIndex ? 'is-active' : ''}
                  onMouseMove={() => setActiveIndex(index)}
                  onClick={() => run(item)}
                >
                  <span>{item.label}</span>
                  {item.hint && <small>{item.hint}</small>}
                </li>
              </React.Fragment>
            );
          })}
        </ul>
        <div className="palette-footer" aria-hidden="true">
          <span>Arrow keys to move</span>
          <span><kbd>Enter</kbd> to open</span>
          <span><kbd>{PALETTE_SHORTCUT}</kbd> toggle</span>
        </div>
      </div>
    </div>
  );
}

function usePaletteShortcut(setOpen) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setOpen]);
}

function Header({ active, onNavigate, onOpenPalette }) {
  const [open, setOpen] = useState(false);
  const [progressRef, ticks] = useScrollProgress();
  const hidden = useHeaderVisibility(open);
  const { ref: navRef, follow, handlers } = useGlide('button', '.is-active');

  useLayoutEffect(() => follow(null), [active, follow]);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  const navigate = (id) => {
    setOpen(false);
    onNavigate(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header className={`site-header ${hidden ? 'is-hidden' : ''}`}>
      <div className="nav-shell">
        <button className="brand" type="button" onClick={() => navigate('home')} aria-label="Go to home">
          <span className="brand-mark">{PERSONAL.initials}</span>
          <span className="brand-copy">
            <strong>Veera Manikanta</strong>
            <span className="brand-role">Hardware, systems and operations</span>
            <span key={active} className="brand-where" aria-hidden="true">{NAV_ITEMS.find((item) => item.id === active)?.label}</span>
          </span>
        </button>

        <nav ref={navRef} id="primary-navigation" className={`primary-nav ${open ? 'is-open' : ''}`} aria-label="Primary navigation" {...handlers}>
          <span className="glide" aria-hidden="true" />
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              className={active === item.id ? 'is-active' : ''}
              type="button"
              aria-current={active === item.id ? 'page' : undefined}
              onClick={() => navigate(item.id)}
            >
              {item.label}
            </button>
          ))}
          <a className="nav-resume" href={asset('/Gonugondla_Veera_Manikanta_Resume.pdf')} download>
            Résumé
          </a>
        </nav>

        <div className="header-controls">
          <button className="palette-trigger" type="button" onClick={onOpenPalette} aria-label={`Quick navigation (${PALETTE_SHORTCUT})`}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></svg>
            <kbd aria-hidden="true">{PALETTE_SHORTCUT}</kbd>
          </button>
          <button
            className="menu-toggle"
            type="button"
            aria-label={open ? 'Close navigation' : 'Open navigation'}
            aria-expanded={open}
            aria-controls="primary-navigation"
            onClick={() => setOpen((value) => !value)}
          >
            <RollLabel on={open} idle="Menu" done="Close" />
          </button>
        </div>
      </div>
      <div className="scroll-rule" aria-hidden="true">
        <span ref={progressRef} className="scroll-progress" />
        {ticks.map((left, index) => <span key={NAV_ITEMS[index + 1].id} className="scroll-tick" style={{ left: `${left}%` }} />)}
      </div>
    </header>
  );
}

function SectionHeading({ title, intro }) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
      </div>
      {intro && <p>{intro}</p>}
    </div>
  );
}

const SINE_PATH = (() => {
  let d = 'M-30 24';
  for (let x = -30; x < 170; x += 20) {
    const peak = Math.abs((x + 10) / 20) % 2 === 1 ? 0 : 48;
    d += ` Q${x + 10} ${peak} ${x + 20} 24`;
  }
  return d;
})();

function ClockGlyph() {
  let wave = 'M-24 34';
  for (let x = -24; x < 144; x += 24) wave += ` V14 H${x + 12} V34 H${x + 24}`;
  return (
    <svg viewBox="0 0 120 48" aria-hidden="true" focusable="false">
      <g className="sg-scroll sg-scroll-24"><path className="sg-wave" d={wave} /></g>
      {[0, 1, 2, 3, 4].map((cell) => <rect key={cell} className="sg-cell" x={10 + cell * 21} y="40" width="17" height="5" rx="1" />)}
      <rect className="sg-token" x="10" y="40" width="17" height="5" rx="1" />
    </svg>
  );
}

function VisionGlyph() {
  return (
    <svg viewBox="0 0 120 48" aria-hidden="true" focusable="false">
      <rect className="sg-frame" x="22" y="3" width="76" height="42" rx="3" />
      <circle className="sg-person" cx="62" cy="17" r="5" />
      <path className="sg-person" d="M53 42v-9a9 9 0 0 1 18 0v9Z" />
      <rect className="sg-scan" x="23" y="4" width="74" height="2" />
      <g className="sg-detect">
        <rect x="50" y="9" width="24" height="34" />
        <rect className="sg-detect-tag" x="50" y="4" width="18" height="5" />
      </g>
    </svg>
  );
}

function ControlGlyph() {
  return (
    <svg viewBox="0 0 120 48" aria-hidden="true" focusable="false">
      <path className="sg-axis" d="M4 24H116" />
      <g className="sg-scroll sg-scroll-40"><path className="sg-sine" d={SINE_PATH} /></g>
      <path className="sg-cursor" d="M60 2V46" />
      <circle className="sg-track" cx="60" cy="12" r="3.4" />
    </svg>
  );
}

function AnalyticsGlyph() {
  const bars = [18, 26, 22, 31, 28, 36];
  return (
    <svg viewBox="0 0 120 48" aria-hidden="true" focusable="false">
      {bars.map((h, index) => (
        <rect key={index} className="sg-bar" x={8 + index * 13} y={46 - h} width="8" height={h} rx="1" style={{ '--i': index }} />
      ))}
      <path className="sg-trend" pathLength="1" d="M12 30L25 22L38 26L51 16L64 19L77 9" />
      <path className="sg-forecast" d="M77 9L92 6L112 2" />
      <circle className="sg-forecast-dot" cx="112" cy="2.5" r="2.2" />
    </svg>
  );
}

const SIGNAL_STAGES = [
  {
    label: 'Silicon',
    proof: 'MAK8u dual-core MCU',
    metric: '50 and 100 MHz cores',
    project: 'mak8u',
    Glyph: ClockGlyph,
  },
  {
    label: 'Edge AI',
    proof: 'Garuda on-device vision',
    metric: '13 TOPS at INT8',
    project: 'garuda',
    Glyph: VisionGlyph,
  },
  {
    label: 'Embedded control',
    proof: 'EV energy control on ESP32-S3',
    metric: '0.121 ms policy step',
    project: 'ev-pil',
    Glyph: ControlGlyph,
  },
  {
    label: 'Analytics & operations',
    proof: 'Boeing fleet analytics',
    metric: 'F1 0.964, 40+ hours saved a month',
    section: 'experience',
    Glyph: AnalyticsGlyph,
  },
];

function SignalPath() {
  const [panelRef, onScreen] = useOnScreen();
  const { ref: listRef, handlers } = useGlide('button');

  const open = (stage) => {
    if (stage.project) {
      window.location.hash = `project/${stage.project}`;
    } else {
      document.getElementById(stage.section)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section ref={panelRef} className={`signal-path${onScreen ? ' is-live' : ''}`} aria-labelledby="signal-path-title">
      <header className="signal-head">
        <h2 id="signal-path-title">From a clock edge to a business decision.</h2>
        <p>Four layers I have built and measured. Open one to see the work behind it.</p>
      </header>
      <div ref={listRef} className="signal-list" {...handlers}>
      <span className="glide" aria-hidden="true" />
      <ol className="signal-stages">
        {SIGNAL_STAGES.map((stage) => {
          const { Glyph } = stage;
          return (
            <li key={stage.label} className="signal-stage">
              <button type="button" onClick={() => open(stage)}>
                <span className="signal-glyph"><Glyph /></span>
                <span className="signal-text">
                  <strong>{stage.label}</strong>
                  <span className="signal-proof">{stage.proof}</span>
                </span>
                <span className="signal-metric">{stage.metric}</span>
              </button>
            </li>
          );
        })}
      </ol>
      </div>
    </section>
  );
}

function RoleDeck() {
  const [top, setTop] = useState(0);
  const [touched, setTouched] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [pastLogoFailed, setPastLogoFailed] = useState(false);

  const [shuffling, setShuffling] = useState(false);
  const deckRef = useRef(null);
  const drag = useRef(null);
  const dragged = useRef(false);

  // The deck is posed through CSS variables: where the top card is, how far it is
  // tilted, how far the lower card has risen, and which side it leaves by.
  const pose = (values) => {
    Object.entries(values).forEach(([name, value]) => deckRef.current?.style.setProperty(`--${name}`, value));
  };
  const REST = { x: '0px', y: '0px', tilt: '0deg', lift: 0 };

  const show = (index, thrown = false) => {
    if (index === top) return;
    if (!thrown) pose({ ...REST, side: -1 });
    setTouched(true);
    setTop(index);
    if (prefersReducedMotion()) pose(REST);
    else setShuffling(true);
  };
  const shuffle = () => {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    show(top === 0 ? 1 : 0);
  };

  const onShuffleEnd = (event) => {
    if (event.animationName !== 'deck-out') return;
    pose(REST);
    setShuffling(false);
  };

  const onPointerDown = (event) => {
    dragged.current = false;
    if (shuffling || event.button > 0) return;
    const box = deckRef.current.getBoundingClientRect();
    // held above the middle it tilts one way, below the middle the other
    const grip = event.clientY < box.top + box.height / 2 ? 1 : -1;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, grip, lastX: event.clientX, lastT: event.timeStamp, speed: 0 };
  };

  const onPointerMove = (event) => {
    const held = drag.current;
    if (!held || held.id !== event.pointerId) return;
    const dx = event.clientX - held.x;
    if (!dragged.current) {
      if (Math.abs(dx) < 6) return;
      dragged.current = true;
      deckRef.current.setPointerCapture?.(event.pointerId);
      deckRef.current.classList.add('is-dragging');
    }
    const elapsed = event.timeStamp - held.lastT;
    if (elapsed > 0) held.speed = held.speed * 0.4 + ((event.clientX - held.lastX) / elapsed) * 0.6;
    held.lastX = event.clientX;
    held.lastT = event.timeStamp;
    pose({
      x: `${dx}px`,
      y: `${(event.clientY - held.y) * 0.3}px`,
      tilt: `${(dx * 0.035 * held.grip).toFixed(2)}deg`,
      lift: Math.min(Math.abs(dx) / 180, 1).toFixed(3),
    });
  };

  const onPointerEnd = (event) => {
    const held = drag.current;
    if (!held || held.id !== event.pointerId) return;
    drag.current = null;
    if (!dragged.current) return;
    deckRef.current.classList.remove('is-dragging');
    const dx = event.clientX - held.x;
    const resting = event.timeStamp - held.lastT > 80;
    const flicked = !resting && Math.abs(held.speed) > 0.45 && Math.sign(held.speed) === Math.sign(dx);
    if (event.type !== 'pointercancel' && (Math.abs(dx) > 110 || flicked)) {
      pose({ side: Math.sign(dx) });
      show(top === 0 ? 1 : 0, true);
    } else {
      pose(REST);
    }
  };

  const cardClass = (index) => {
    const isTop = index === top;
    return [
      'upcoming-card deck-card',
      index === 0 ? 'deck-card-goldman' : 'deck-card-boeing',
      isTop ? 'is-top' : 'is-under',
      shuffling ? (isTop ? 'shuffle-in' : 'shuffle-out') : '',
    ].filter(Boolean).join(' ');
  };

  const cards = [
    { label: `Show ${UPCOMING_ROLE.company}` },
    { label: `Show ${PAST_ROLE.company} internship` },
  ];

  return (
    <div className="role-deck-wrap">
      <div
        ref={deckRef}
        className={`role-deck ${touched ? '' : 'is-idle'}`}
        onClick={shuffle}
        onAnimationEnd={onShuffleEnd}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <aside
          className={cardClass(0)}
          aria-hidden={top !== 0}
          aria-label={`${UPCOMING_ROLE.label} ${UPCOMING_ROLE.role} at ${UPCOMING_ROLE.company}`}
        >
          <div className="upcoming-logo-wrap">
            {logoFailed ? (
              <span className="goldman-fallback" aria-label="Goldman Sachs">Goldman<br />Sachs</span>
            ) : (
              <img
                src={goldmanSachsLogo}
                alt="Goldman Sachs"
                width="186"
                height="78"
                draggable="false"
                decoding="sync"
                onError={() => setLogoFailed(true)}
              />
            )}
          </div>
          <div className="upcoming-role">{UPCOMING_ROLE.role}</div>
          <div className="upcoming-company">@ {UPCOMING_ROLE.company}</div>
          <div className="upcoming-dates">
            <span>Starts {UPCOMING_ROLE.start}, for {UPCOMING_ROLE.duration}</span>
          </div>
          <p>Joining Goldman Sachs with systems thinking, data analysis, and disciplined process improvement.</p>
        </aside>

        <aside
          className={cardClass(1)}
          aria-hidden={top !== 1}
          aria-label={`${PAST_ROLE.label}: ${PAST_ROLE.role} at ${PAST_ROLE.company}, ${PAST_ROLE.period}. ${PAST_ROLE.offer}.`}
        >
          <div className="upcoming-logo-wrap">
            {pastLogoFailed ? (
              <span className="boeing-fallback" aria-label="Boeing">BOEING</span>
            ) : (
              <img
                src={asset(PAST_ROLE.logo)}
                alt="Boeing"
                width="186"
                height="43"
                draggable="false"
                decoding="async"
                onError={() => setPastLogoFailed(true)}
              />
            )}
          </div>
          <div className="upcoming-role">{PAST_ROLE.role}</div>
          <div className="upcoming-company">@ {PAST_ROLE.company}, {PAST_ROLE.term}</div>
          <div className="role-back-meta">
            <div className="upcoming-dates"><span>{PAST_ROLE.period}</span></div>
            <div className="ppo-badge">{PAST_ROLE.offer}</div>
          </div>
          <p>{PAST_ROLE.note}</p>
        </aside>
      </div>

      <div className="deck-dots" role="group" aria-label="Role cards">
        {cards.map((card, index) => (
          <button
            key={card.label}
            type="button"
            aria-label={card.label}
            aria-current={index === top}
            onClick={() => show(index)}
          />
        ))}
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section id="home" className="hero-section">
      <div className="hero-copy">
        <h1 className="hero-title" aria-label="Engineering across the stack, proven by measurement.">
          <span className="hero-line" aria-hidden="true"><span>Engineering across</span></span>
          <span className="hero-line" aria-hidden="true"><span>the stack,</span></span>
          <span className="hero-line hero-line-accent" aria-hidden="true"><span>proven by <MeasuredWord>measurement.</MeasuredWord></span></span>
        </h1>
        <p className="hero-summary hero-summary-lead">{PERSONAL.summary}</p>
        <p className="hero-summary hero-summary-note">{PERSONAL.summaryNote}</p>

        <div className="hero-actions">
          <a className="button button-primary" href={`mailto:${PERSONAL.email}`}>Email me</a>
          <a className="button" href={asset('/Gonugondla_Veera_Manikanta_Resume.pdf')} target="_blank" rel="noreferrer">View résumé</a>
        </div>

      </div>

      <RoleDeck />

      <SignalPath />

    </section>
  );
}

function ExperienceItem({ experience }) {
  const [open, setOpen] = useState(false);
  const listRef = useReflow(open);

  return (
    <article className="experience-item">
      <div className="experience-rail">
        <time>{experience.period}</time>
      </div>
      <div className="experience-body">
        <div className="experience-title-row">
          <div>
            <h3>{experience.role}</h3>
            <p className="company-name">{experience.company}</p>
          </div>
          {experience.logo && <img className="company-logo" src={asset(experience.logo)} alt="Boeing" />}
        </div>
        <ul ref={listRef} className={open ? 'is-open' : ''}>
          {experience.bullets.map((bullet, index) => <li key={bullet} data-row={index}>{bullet}</li>)}
        </ul>
        {/* phones only: the list starts with its first point */}
        <button className="text-button experience-more" type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          {open ? 'Show less' : `Show ${experience.bullets.length - 1} more`}
          <span className="visually-hidden">{` about ${experience.company}`}</span>
        </button>
        <div className="tag-list">
          {experience.skills.map((skill) => <span key={skill}>{skill}</span>)}
        </div>
      </div>
    </article>
  );
}

function Experience() {
  return (
    <section id="experience" className="content-section">
      <SectionHeading
        title="Experience"
        intro="Engineering experience across aerospace analytics, digital design, industrial automation, and product development."
      />
      <div className="experience-list">
        {EXPERIENCE.map((experience) => (
          <ExperienceItem key={`${experience.company}-${experience.period}`} experience={experience} />
        ))}
      </div>
    </section>
  );
}

function PatentNote({ patent }) {
  if (!patent) return null;
  return (
    <div className="patent-note">
      <span className="patent-seal" aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false"><circle cx="12" cy="10" r="6" /><path d="M8.5 14.8L7 21l5-2.6 5 2.6-1.5-6.2" /></svg>
      </span>
      <span className="patent-text">
        <strong>Indian Patent Application</strong>
        <span>{`No. ${patent.number}, ${patent.status.charAt(0).toLowerCase()}${patent.status.slice(1)}`}</span>
      </span>
    </div>
  );
}

function ProjectModal({ project, onClose }) {
  const [linkCopied, copyLink] = useCopy();
  const closeRef = useRef(null);
  const modalRef = useRef(null);
  const pull = useRef(null);

  // On phones the case study is a sheet: pull the handle down to put it away.
  const onPullStart = (event) => {
    pull.current = { y: event.clientY, lastY: event.clientY, lastT: event.timeStamp, speed: 0 };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    modalRef.current.classList.add('is-pulled');
  };
  const onPull = (event) => {
    const held = pull.current;
    if (!held) return;
    const elapsed = event.timeStamp - held.lastT;
    if (elapsed > 0) held.speed = held.speed * 0.4 + ((event.clientY - held.lastY) / elapsed) * 0.6;
    held.lastY = event.clientY;
    held.lastT = event.timeStamp;
    const dy = event.clientY - held.y;
    modalRef.current.style.transform = `translateY(${dy > 0 ? dy : dy * 0.12}px)`;
  };
  const onPullEnd = (event) => {
    const held = pull.current;
    if (!held) return;
    pull.current = null;
    const sheet = modalRef.current;
    sheet.classList.remove('is-pulled');
    const dy = event.clientY - held.y;
    const flicked = held.speed > 0.5 && event.timeStamp - held.lastT < 80;
    if (event.type === 'pointercancel' || (dy < 130 && !flicked)) {
      sheet.style.transform = '';
      return;
    }
    if (!sheet.animate || prefersReducedMotion()) {
      onClose({ instant: true });
      return;
    }
    const timing = { duration: 220, easing: 'cubic-bezier(0.3, 0, 0.8, 0.6)', fill: 'forwards' };
    sheet.parentElement.animate([{ opacity: 1 }, { opacity: 0 }], timing);
    sheet.animate([{ transform: `translateY(${dy}px)` }, { transform: 'translateY(100%)' }], timing)
      .finished.then(() => onClose({ instant: true }), () => {});
  };

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;

      const focusable = Array.from(modalRef.current?.querySelectorAll('button, [href]') || []);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        ref={modalRef}
        className="project-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div
          className="sheet-handle"
          aria-hidden="true"
          onPointerDown={onPullStart}
          onPointerMove={onPull}
          onPointerUp={onPullEnd}
          onPointerCancel={onPullEnd}
        />
        <button ref={closeRef} className="modal-close" type="button" onClick={onClose} aria-label="Close project details">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <div className="modal-scroll">
          <header className="modal-header">
            <div className="modal-meta">
              <time>{project.period}</time>
            </div>
            <h2 id="project-modal-title">{project.title}</h2>
            <p className="modal-subtitle">{project.subtitle}</p>
          </header>
          <ProjectIllustration projectId={project.id} />
          <p className="modal-overview">{project.overview}</p>
          <PatentNote patent={project.patent} />

          <div className="metric-grid modal-metrics">
            {project.metrics.map((metric) => (
              <div key={metric.label}><strong>{metric.value}</strong><span>{metric.label}</span></div>
            ))}
          </div>

          <h3 className="modal-heading">Engineering highlights</h3>
          <ul className="modal-highlights">
            {project.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
          </ul>

          <div className="tag-list">
            {project.stack.map((item) => <span key={item}>{item}</span>)}
          </div>
          <div className="modal-actions">
            {project.link && (
              <a className="button button-primary" href={project.link} target="_blank" rel="noreferrer">View repository</a>
            )}
            <button
              className="button copy-button"
              type="button"
              onClick={() => copyLink(`${SITE_URL}/#project/${project.id}`)}
            >
              <RollLabel on={linkCopied} idle="Copy link" done="Link copied" />
            </button>
            <span className="visually-hidden" role="status">{linkCopied ? 'Link to this project copied' : ''}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const figureOf = (root) => {
  const figure = root?.querySelector('.project-illustration');
  if (!figure) return null;
  const box = figure.getBoundingClientRect();
  const visible = box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth;
  return visible ? figure : null;
};
const cardOf = (id) => document.querySelector(`.project-card[data-project="${id}"]`);

// Carries a project's drawing between its card and the case study, where the
// browser supports view transitions; elsewhere the update just happens.
function morphFigure(findFrom, update, findTo) {
  if (!document.startViewTransition || prefersReducedMotion()) {
    update();
    return;
  }
  const from = findFrom();
  let to = null;
  if (from) from.style.viewTransitionName = 'project-figure';
  document.documentElement.classList.add('is-morphing');
  const transition = document.startViewTransition(() => {
    flushSync(update);
    if (!from) return;
    from.style.viewTransitionName = '';
    to = findTo();
    if (to) to.style.viewTransitionName = 'project-figure';
  });
  const done = () => {
    if (to) to.style.viewTransitionName = '';
    document.documentElement.classList.remove('is-morphing');
  };
  transition.ready.catch(() => {});
  transition.finished.then(done, done);
}

function Projects() {
  const [selectedProject, setSelectedProject] = useState(null);
  const selectedId = useRef(null);
  const thumbRef = useRef(null);
  const [nearest, setNearest] = useState(0);
  selectedId.current = selectedProject?.id ?? null;

  // Projects can be opened from a shareable link such as /#project/mak8u.
  useEffect(() => {
    const openFromHash = () => {
      const project = projectFromHash();
      if (project) setSelectedProject(project);
      return project;
    };
    if (openFromHash()) document.getElementById('projects')?.scrollIntoView?.({ block: 'start' });
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, []);

  const openProject = (project) => {
    morphFigure(
      () => figureOf(cardOf(project.id)),
      () => setSelectedProject(project),
      () => figureOf(document.querySelector('.project-modal')),
    );
    window.history.replaceState(null, '', `#project/${project.id}`);
  };

  const closeProject = useCallback((options) => {
    const id = selectedId.current;
    const close = () => setSelectedProject(null);
    if (options?.instant === true) close();
    else morphFigure(() => figureOf(document.querySelector('.project-modal')), close, () => figureOf(cardOf(id)));
    if (PROJECT_HASH.test(window.location.hash)) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
  }, []);

  // On narrow screens the grid is a row you swipe; the rule below it follows.
  const onSwipe = (event) => {
    const { scrollLeft, scrollWidth, clientWidth } = event.currentTarget;
    const range = scrollWidth - clientWidth;
    const progress = range > 0 ? Math.min(Math.max(scrollLeft / range, 0), 1) : 0;
    if (thumbRef.current) thumbRef.current.style.transform = `translateX(${progress * (PROJECTS.length - 1) * 100}%)`;
    setNearest(Math.round(progress * (PROJECTS.length - 1)));
  };

  return (
    <section id="projects" className="content-section">
      <SectionHeading
        title="Projects"
        intro={(
          <>
            Seven current projects, newest first, with the figures I measured and how each one was built.
            <span className="pointer-only"> Hold the pointer over a drawing to slow it down.</span>
          </>
        )}
      />

      <div className="project-grid" onScroll={onSwipe}>
        {PROJECTS.map((project) => (
          <button className="project-card" type="button" data-project={project.id} key={project.id} onClick={() => openProject(project)}>
            <div className="project-card-top">
              <time>{project.period}</time>
            </div>
            <ProjectIllustration projectId={project.id} />
            <h3>{project.title}</h3>
            <p className="project-subtitle">{project.subtitle}</p>
            <p className="project-overview">{project.overview}</p>
            <PatentNote patent={project.patent} />
            <div className="metric-grid">
              {project.metrics.map((metric) => (
                <div key={metric.label}><strong>{metric.value}</strong><span>{metric.label}</span></div>
              ))}
            </div>
            <div className="project-card-footer"><span>Read case study</span></div>
          </button>
        ))}
      </div>
      <div className="project-scrub" aria-hidden="true">
        <span className="scrub-track"><span ref={thumbRef} style={{ width: `${100 / PROJECTS.length}%` }} /></span>
        <span className="scrub-count">{`${nearest + 1} of ${PROJECTS.length}`}</span>
      </div>

      {selectedProject && (
        <ProjectModal
          project={selectedProject}
          onClose={closeProject}
        />
      )}
    </section>
  );
}

// A skill counts as used in a project when it is in that project's stack, allowing
// for a more specific name there ("ESP32" and "ESP32-S3", "AMD Vivado" and "Vivado").
const projectsUsing = (skill) => {
  const name = skill.toLowerCase();
  return PROJECTS.filter((project) => project.stack.some((entry) => {
    const item = entry.toLowerCase();
    return item === name || item.startsWith(`${name}-`) || item.startsWith(`${name} `) || name.endsWith(` ${item}`);
  }));
};

const LINKED_SKILLS = SKILL_GROUPS.map((group) => ({
  ...group,
  items: group.items.map((name) => ({ name, projects: projectsUsing(name) })),
}));

const usedIn = (projects) => {
  const titles = projects.map((project) => project.title);
  return titles.length > 2 ? `${titles.slice(0, 2).join(', ')} and ${titles.length - 2} more` : titles.join(' and ');
};

function SkillGroup({ group }) {
  const [shown, setShown] = useState(null);

  return (
    <article className="skill-card" onPointerLeave={() => setShown(null)}>
      <h3>{group.title}</h3>
      <div className={`skill-list${shown ? ' has-shown' : ''}`}>
        {group.items.map((item) => (item.projects.length ? (
          <button
            key={item.name}
            type="button"
            className={shown === item ? 'is-shown' : ''}
            aria-label={`${item.name}, used in ${item.projects.map((project) => project.title).join(', ')}. Open ${item.projects[0].title}`}
            onPointerEnter={() => setShown(item)}
            onFocus={() => setShown(item)}
            onBlur={() => setShown(null)}
            onClick={() => { window.location.hash = `project/${item.projects[0].id}`; }}
          >
            {item.name}
          </button>
        ) : <span key={item.name}>{item.name}</span>))}
      </div>
      <p className="skill-used" aria-hidden="true">
        {shown && `Used in ${usedIn(shown.projects)}`}
      </p>
    </article>
  );
}

function Skills() {
  return (
    <section id="skills" className="content-section">
      <SectionHeading
        title="Technical skills"
        intro="The underlined ones open a project that uses them."
      />
      <div className="skills-grid">
        {LINKED_SKILLS.map((group) => <SkillGroup key={group.title} group={group} />)}
      </div>
    </section>
  );
}

function Education() {
  return (
    <section id="education" className="content-section">
      <SectionHeading
        title="Education"
        intro="An on-campus engineering degree at Manipal and an online electronic-systems degree at IIT Madras."
      />
      <div className="education-grid">
        {EDUCATION.map((education) => (
          <article className="education-card" key={education.shortName}>
            <div className="education-logo"><img src={asset(education.logo)} alt={`${education.shortName} logo`} /></div>
            <div className="education-copy">
              <div className="education-meta"><span>{education.shortName}</span><time>{education.period}</time></div>
              <h3>{education.degree}</h3>
              <p className="education-institution">{education.institution}</p>
              <div className="education-facts">
                <div><strong>{education.cgpa}</strong><span>CGPA</span></div>
                <div><strong>{education.progress}</strong><span>Progress</span></div>
              </div>
              <p className="education-detail">{education.detail}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

// Marks the part of a title that matches the filter.
function Matched({ text, query }) {
  const at = query ? text.toLowerCase().indexOf(query) : -1;
  if (at < 0) return text;
  return <>{text.slice(0, at)}<mark>{text.slice(at, at + query.length)}</mark>{text.slice(at + query.length)}</>;
}

function Research() {
  const [certificateQuery, setCertificateQuery] = useState('');
  const [showAllCertificates, setShowAllCertificates] = useState(false);
  const normalizedQuery = certificateQuery.trim().toLowerCase();
  const filteredCertificates = CERTIFICATIONS.filter((certificate) => (
    `${certificate.title} ${certificate.issuer} ${certificate.date}`.toLowerCase().includes(normalizedQuery)
  ));
  const visibleCertificates = normalizedQuery || showAllCertificates
    ? filteredCertificates
    : filteredCertificates.slice(0, 5);
  const rowsRef = useReflow(visibleCertificates.map((certificate) => certificate.title).join('|'));

  return (
    <section id="research" className="content-section">
      <SectionHeading
        title="Research and recognition"
        intro="Patent applications, peer-reviewed work in progress, certifications, and recognition."
      />
      <div className="research-layout">
        <div className="research-list">
          {RESEARCH.map((item) => (
            <article className="research-item" key={item.title}>
              <span>{item.type}</span>
              <div><h3>{item.title}</h3><p>{item.detail}</p></div>
              <strong>{item.status}</strong>
            </article>
          ))}
        </div>

        <aside className="recognition-card">
          <h3>First place at the IITM Gadget Expo</h3>
          <p>Project Garuda won in the Best Low-Cost Solution category.</p>
        </aside>
      </div>

      <div className="certification-list">
        <div className="certification-header">
          <div>
            <h3 className="certification-title">Certifications</h3>
            <p>{filteredCertificates.length} credential{filteredCertificates.length === 1 ? '' : 's'}</p>
          </div>
          <label className="certificate-search">
            <span>Filter</span>
            <input
              type="search"
              value={certificateQuery}
              aria-label="Filter certifications"
              placeholder="Title, issuer, or year"
              onChange={(event) => setCertificateQuery(event.target.value)}
            />
          </label>
        </div>
        <div ref={rowsRef} className="certificate-rows">
        {visibleCertificates.map((certificate) => (
          <div className="certificate" data-row={certificate.title} key={certificate.title}>
            <div className="certificate-title">
              <span><Matched text={certificate.title} query={normalizedQuery} /></span>
              {certificate.credential && <small>Credential ID {certificate.credential}</small>}
            </div>
            <span className="certificate-issuer"><Matched text={certificate.issuer} query={normalizedQuery} /></span>
            <time><Matched text={certificate.date} query={normalizedQuery} /></time>
          </div>
        ))}
        {!visibleCertificates.length && <p className="certificate-empty">No certifications match this filter.</p>}
        </div>
        {!normalizedQuery && CERTIFICATIONS.length > 5 && (
          <button className="text-button certificate-disclosure" type="button" onClick={() => setShowAllCertificates((value) => !value)}>
            {showAllCertificates ? 'Show fewer' : `Show all ${CERTIFICATIONS.length}`}
          </button>
        )}
      </div>
    </section>
  );
}

// The time where I am, so nobody has to work out the offset before calling.
function LocalTime() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return <time className="local-time">{now.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata' })} IST</time>;
}

function Contact() {
  const { ref: linksRef, handlers } = useGlide('a');
  const [emailCopied, copyEmail] = useCopy();

  return (
    <section id="contact" className="contact-section">
      <div className="contact-grid">
        <div>
          <h2>Let’s build something<br /><span className="contact-accent">that has to work.</span></h2>
          <p>I’m open to conversations about engineering, systems, operations and research work.</p>
          <button className="copy-pill" type="button" onClick={() => copyEmail(PERSONAL.email)}>
            <RollLabel on={emailCopied} idle="Copy email address" done="Email copied" />
          </button>
          <span className="visually-hidden" role="status">{emailCopied ? 'Email address copied' : ''}</span>
        </div>
        <div ref={linksRef} className="contact-links" {...handlers}>
          <div className="glide" aria-hidden="true" />
          <a href={`mailto:${PERSONAL.email}`}><span>Email</span><strong>{PERSONAL.email}</strong></a>
          <a href={`https://${PERSONAL.linkedin}`} target="_blank" rel="noreferrer"><span>LinkedIn</span><strong>/in/veera-manikanta-gonugondla-349bb729a</strong></a>
          <a href={`https://${PERSONAL.github}`} target="_blank" rel="noreferrer"><span>GitHub</span><strong>@Manikanta25055</strong></a>
          <a href={`tel:${PERSONAL.phoneHref}`}><span>Phone</span><strong>{PERSONAL.phone}</strong></a>
        </div>
      </div>
      <footer>
        <span>© {new Date().getFullYear()} {PERSONAL.name}</span>
        <span>{PERSONAL.location}, <LocalTime /></span>
      </footer>
    </section>
  );
}

export default function EngineeringJournal() {
  const [active, setActive] = useActiveSection();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const closePalette = useCallback(() => setPaletteOpen(false), []);
  usePaletteShortcut(setPaletteOpen);

  useEffect(() => {
    delete document.documentElement.dataset.theme;
    window.localStorage.removeItem('portfolio-theme');
  }, []);

  return (
    <div className="portfolio-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Header active={active} onNavigate={setActive} onOpenPalette={() => setPaletteOpen(true)} />
      <CommandPalette open={paletteOpen} onClose={closePalette} />
      <main id="main-content">
        <Hero />
        <Experience />
        <Projects />
        <Skills />
        <Education />
        <Research />
        <Contact />
      </main>
    </div>
  );
}
