import React, { useCallback, useEffect, useRef, useState } from 'react';
import goldmanSachsLogo from '../assets/goldman-sachs.png';
import ProjectIllustration from './ProjectDiagrams';
import {
  CERTIFICATIONS,
  EDUCATION,
  EXPERIENCE,
  PERSONAL,
  PROJECTS,
  RESEARCH,
  SKILL_GROUPS,
  STATS,
  UPCOMING_ROLE,
  PAST_ROLE,
  HERO_FOCUS,
  HERO_DOMAINS,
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

function useReveal() {
  useEffect(() => {
    const elements = document.querySelectorAll('[data-reveal]');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion || !('IntersectionObserver' in window)) {
      elements.forEach((element) => element.classList.add('is-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
}

function useScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame;
    const update = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(scrollable > 0 ? Math.min(window.scrollY / scrollable, 1) : 0);
      frame = undefined;
    };
    const requestUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    return () => {
      window.removeEventListener('scroll', requestUpdate);
      window.removeEventListener('resize', requestUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return progress;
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
  const listRef = useRef(null);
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
  }, [activeIndex]);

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
                  <i aria-hidden="true">↵</i>
                </li>
              </React.Fragment>
            );
          })}
        </ul>
        <div className="palette-footer" aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd> move</span>
          <span><kbd>↵</kbd> open</span>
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
  const scrollProgress = useScrollProgress();
  const hidden = useHeaderVisibility(open);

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
            <span>Hardware · Systems · Operations</span>
          </span>
        </button>

        <nav id="primary-navigation" className={`primary-nav ${open ? 'is-open' : ''}`} aria-label="Primary navigation">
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
            Résumé <span aria-hidden="true">↓</span>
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
            <span aria-hidden="true">{open ? 'Close' : 'Menu'}</span>
          </button>
        </div>
      </div>
      <span className="scroll-progress" style={{ transform: `scaleX(${scrollProgress})` }} aria-hidden="true" />
    </header>
  );
}

function SectionHeading({ number, eyebrow, title, intro }) {
  return (
    <div className="section-heading" data-reveal>
      <div>
        <span className="section-index">{number} / {eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {intro && <p>{intro}</p>}
    </div>
  );
}

// Hand-drawn icon set: doubled pencil strokes, roughened by the #hand-drawn SVG filter.
const HAND_ICONS = {
  chip: (
    <>
      <path d="M7.2 6.8c3.4-.4 6.6-.3 9.9.1.4 3.4.3 6.8-.1 10.2-3.3.3-6.6.4-9.9-.1-.3-3.4-.3-6.8.1-10.2z" />
      <path d="M9.8 9.6c1.5-.2 3-.1 4.5 0 .1 1.6.1 3.2-.1 4.8-1.5.1-3 .1-4.4-.1-.1-1.5-.1-3.1 0-4.7z" />
      <path d="M9.5 6.6V3.8M12.1 6.5V3.6M14.6 6.7V3.9M9.4 17.3v2.9M12 17.4v2.8M14.7 17.2v3M6.9 9.6H4.1M7 12.2H3.9M6.9 14.6H4.2M17.2 9.5h2.7M17.1 12.1H20M17.2 14.7h2.8" />
    </>
  ),
  eye: (
    <>
      <path d="M2.8 12.3c2.6-4.4 5.6-6.4 9.3-6.4 3.6 0 6.6 2.1 9.1 6.2-2.5 4.1-5.6 6.1-9.2 6.1-3.7 0-6.7-2-9.2-5.9z" />
      <path d="M12.1 8.9c1.9 0 3.3 1.4 3.3 3.2 0 1.9-1.5 3.3-3.3 3.3-1.9 0-3.2-1.5-3.2-3.3.1-1.8 1.4-3.2 3.2-3.2z" />
      <path d="M11.4 11.6c.4-.5 1-.5 1.3-.1" />
    </>
  ),
  loop: (
    <>
      <path d="M18.6 9.1c-1.1-2.8-3.6-4.5-6.6-4.4-4 .1-7.1 3.3-7 7.3" />
      <path d="M18.9 4.9l-.2 4.3-4.1-.6" />
      <path d="M5.3 15c1.1 2.8 3.7 4.5 6.7 4.4 4-.2 7-3.4 6.9-7.4" />
      <path d="M5 19.2l.2-4.3 4.2.6" />
      <path d="M10.4 12.1c.5-1 1.3-1 1.7 0 .4 1 1.2 1 1.7 0" />
    </>
  ),
  chart: (
    <>
      <path d="M3.9 3.8c-.1 5.4 0 10.8.2 16.2 5.3.2 10.6.2 15.9 0" />
      <path d="M6.8 15.6l3.6-4.4 3 2.4 4.9-6.3" />
      <path d="M15.6 7.1l2.8.2-.1 2.9" />
    </>
  ),
  arrow: (
    <>
      <path d="M3 6.5c4.6-1.8 10.7-1.1 14.2 2.6 1.4 1.5 2.2 3.4 2.4 5.5" />
      <path d="M16.6 12.4l3.1 3.2 2.3-3.9" />
    </>
  ),
};

function HandIcon({ name, className = '' }) {
  return (
    <svg className={`hand-icon ${className}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <g filter="url(#hand-drawn)">{HAND_ICONS[name]}</g>
    </svg>
  );
}

function HandDrawnFilter() {
  return (
    <svg className="hand-filter-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <filter id="hand-drawn" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="0.9" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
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
    metric: '50 / 100 MHz cores',
    project: 'mak8u',
    icon: 'chip',
    Glyph: ClockGlyph,
  },
  {
    label: 'Edge AI',
    proof: 'Garuda on-device vision',
    metric: '13 TOPS · INT8',
    project: 'garuda',
    icon: 'eye',
    Glyph: VisionGlyph,
  },
  {
    label: 'Embedded control',
    proof: 'EV energy control on ESP32-S3',
    metric: '0.121 ms policy step',
    project: 'ev-pil',
    icon: 'loop',
    Glyph: ControlGlyph,
  },
  {
    label: 'Analytics & operations',
    proof: 'Boeing fleet analytics',
    metric: 'F1 0.964 · 40+ h saved / month',
    section: 'experience',
    icon: 'chart',
    Glyph: AnalyticsGlyph,
  },
];

function SignalPath() {
  const open = (stage) => {
    if (stage.project) {
      window.location.hash = `project/${stage.project}`;
    } else {
      document.getElementById(stage.section)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="signal-path" data-reveal aria-labelledby="signal-path-title">
      <header className="signal-head">
        <span className="signal-eyebrow">Signal path</span>
        <h2 id="signal-path-title">From a clock edge to a business decision.</h2>
        <p>Four layers I have built and measured, each running live below. Open one to see the work behind it.</p>
        <span className="hand-note" aria-hidden="true">they're running live <HandIcon name="arrow" /></span>
      </header>
      <ol className="signal-stages">
        {SIGNAL_STAGES.map((stage, index) => {
          const { Glyph } = stage;
          return (
            <li key={stage.label} className="signal-stage" style={{ '--i': index }}>
              <button type="button" onClick={() => open(stage)}>
                <span className="signal-glyph"><Glyph /></span>
                <span className="signal-index"><HandIcon name={stage.icon} />{String(index + 1).padStart(2, '0')}</span>
                <strong>{stage.label}</strong>
                <span className="signal-proof">{stage.proof}</span>
                <span className="signal-metric">{stage.metric}</span>
                <span className="signal-open" aria-hidden="true">{stage.project ? 'Open project ↗' : 'See experience ↓'}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function useScrollCue() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const update = () => setVisible(window.scrollY < 40);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return visible;
}

function useRotatingIndex(length, interval = 2800) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || length < 2) return undefined;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % length), interval);
    return () => window.clearInterval(timer);
  }, [length, interval]);

  return index;
}

function RoleDeck() {
  const [top, setTop] = useState(0);
  const [touched, setTouched] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [pastLogoFailed, setPastLogoFailed] = useState(false);

  const show = (index) => {
    if (index === top) return;
    setTouched(true);
    setTop(index);
  };
  const shuffle = () => show(top === 0 ? 1 : 0);

  const cardClass = (index) => {
    const isTop = index === top;
    return [
      'upcoming-card deck-card',
      index === 0 ? 'deck-card-goldman' : 'deck-card-boeing',
      isTop ? 'is-top' : 'is-under',
      touched ? (isTop ? 'shuffle-in' : 'shuffle-out') : '',
    ].filter(Boolean).join(' ');
  };

  const cards = [
    { label: `Show ${UPCOMING_ROLE.company}` },
    { label: `Show ${PAST_ROLE.company} internship` },
  ];

  return (
    <div className="role-deck-wrap" data-reveal>
      <div className={`role-deck ${touched ? '' : 'is-idle'}`} onClick={shuffle}>
        <aside
          className={cardClass(0)}
          aria-hidden={top !== 0}
          aria-label={`${UPCOMING_ROLE.label} ${UPCOMING_ROLE.role} at ${UPCOMING_ROLE.company}`}
        >
          <div className="upcoming-label"><span /> {UPCOMING_ROLE.label}</div>
          <div className="upcoming-logo-wrap">
            {logoFailed ? (
              <span className="goldman-fallback" aria-label="Goldman Sachs">Goldman<br />Sachs</span>
            ) : (
              <img
                src={goldmanSachsLogo}
                alt="Goldman Sachs"
                width="186"
                height="78"
                decoding="sync"
                onError={() => setLogoFailed(true)}
              />
            )}
          </div>
          <div className="upcoming-role">{UPCOMING_ROLE.role}</div>
          <div className="upcoming-company">@ {UPCOMING_ROLE.company}</div>
          <div className="upcoming-dates">
            <span>Starts {UPCOMING_ROLE.start}</span>
            <span aria-hidden="true">·</span>
            <span>{UPCOMING_ROLE.duration}</span>
          </div>
          <p>Joining Goldman Sachs with systems thinking, data analysis, and disciplined process improvement.</p>
        </aside>

        <aside
          className={cardClass(1)}
          aria-hidden={top !== 1}
          aria-label={`${PAST_ROLE.label}: ${PAST_ROLE.role} at ${PAST_ROLE.company}, ${PAST_ROLE.period}. ${PAST_ROLE.offer}.`}
        >
          <div className="upcoming-label upcoming-label-past"><span /> {PAST_ROLE.label}</div>
          <div className="upcoming-logo-wrap">
            {pastLogoFailed ? (
              <span className="boeing-fallback" aria-label="Boeing">BOEING</span>
            ) : (
              <img
                src={asset(PAST_ROLE.logo)}
                alt="Boeing"
                width="186"
                height="43"
                decoding="async"
                onError={() => setPastLogoFailed(true)}
              />
            )}
          </div>
          <div className="upcoming-role">{PAST_ROLE.role}</div>
          <div className="upcoming-company">@ {PAST_ROLE.company} · {PAST_ROLE.term}</div>
          <div className="role-back-meta">
            <div className="upcoming-dates"><span>{PAST_ROLE.period}</span></div>
            <div className="ppo-badge"><span aria-hidden="true">✓</span> {PAST_ROLE.offer}</div>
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
  const showScrollCue = useScrollCue();
  const focusIndex = useRotatingIndex(HERO_FOCUS.length);

  return (
    <section id="home" className="hero-section">
      <div className="hero-copy" data-reveal>
        <div className="availability"><span /> Hyderabad, India</div>
        <p className="hero-kicker">{PERSONAL.name}</p>
        <h1 className="hero-title" aria-label="Engineering across the stack, proven by measurement.">
          <span className="hero-line" aria-hidden="true"><span>Engineering across</span></span>
          <span className="hero-line" aria-hidden="true"><span>the stack,</span></span>
          <span className="hero-line" aria-hidden="true"><span><em>proven by measurement.</em></span></span>
        </h1>
        <p className="hero-rotator">
          <span className="hero-rotator-label">Building</span>
          <span className="hero-rotator-window" aria-live="off">
            <span key={focusIndex} className="hero-rotator-word">{HERO_FOCUS[focusIndex]}</span>
          </span>
        </p>
        <p className="hero-summary">{PERSONAL.summary}</p>
        <p className="hero-summary hero-summary-note">{PERSONAL.summaryNote}</p>
        <ul className="hero-domains" aria-label="Areas of work">
          {HERO_DOMAINS.map((domain, index) => (
            <li key={domain} style={{ '--i': index }}>{domain}</li>
          ))}
        </ul>

        <div className="hero-actions">
          <a className="button button-primary" href={`mailto:${PERSONAL.email}`}>Start a conversation <span aria-hidden="true">↗</span></a>
          <a className="button" href={asset('/Gonugondla_Veera_Manikanta_Resume.pdf')} target="_blank" rel="noreferrer">View résumé</a>
        </div>

        <a
          className={`scroll-cue ${showScrollCue ? '' : 'is-hidden'}`}
          href="#experience"
          aria-label="Scroll to experience"
          tabIndex={showScrollCue ? 0 : -1}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M6 9.5l6 6 6-6" />
          </svg>
        </a>
      </div>

      <RoleDeck />

      <SignalPath />

      <div className="stat-strip" data-reveal>
        {STATS.map((stat) => (
          <div className="stat-item" key={stat.label}>
            <strong>{stat.value}</strong>
            <span>{stat.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Experience() {
  return (
    <section id="experience" className="content-section">
      <SectionHeading
        number="01"
        eyebrow="Experience"
        title="Work measured in outcomes."
        intro="Engineering experience across aerospace analytics, digital design, industrial automation, and product development."
      />
      <div className="experience-list">
        {EXPERIENCE.map((experience, index) => (
          <article className="experience-item" key={`${experience.company}-${experience.period}`} data-reveal>
            <div className="experience-rail">
              <span>{String(index + 1).padStart(2, '0')}</span>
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
              <ul>
                {experience.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
              </ul>
              <div className="tag-list">
                {experience.skills.map((skill) => <span key={skill}>{skill}</span>)}
              </div>
            </div>
          </article>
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
        <span>{`No. ${patent.number} · ${patent.status}`}</span>
      </span>
    </div>
  );
}

function ProjectModal({ project, figure, onClose }) {
  const [linkCopied, copyLink] = useCopy();
  const closeRef = useRef(null);
  const modalRef = useRef(null);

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
        <button ref={closeRef} className="modal-close" type="button" onClick={onClose} aria-label="Close project details">×</button>
        <div className="modal-scroll">
          <header className="modal-header">
            <div className="modal-meta">
              <span className="project-badge">{project.badge}</span>
              <time>{project.period}</time>
            </div>
            <h2 id="project-modal-title">{project.title}</h2>
            <p className="modal-subtitle">{project.subtitle}</p>
          </header>
          <ProjectIllustration projectId={project.id} figure={figure} />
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
              <a className="button button-primary" href={project.link} target="_blank" rel="noreferrer">View repository <span aria-hidden="true">↗</span></a>
            )}
            <button
              className="button copy-button"
              type="button"
              onClick={() => copyLink(`${SITE_URL}/#project/${project.id}`)}
            >
              {linkCopied ? 'Link copied' : 'Copy link'} <span aria-hidden="true">{linkCopied ? '✓' : '⧉'}</span>
            </button>
            <span className="visually-hidden" role="status">{linkCopied ? 'Link to this project copied' : ''}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Projects() {
  const [selectedProject, setSelectedProject] = useState(null);

  // Projects can be opened from a shareable link such as /#project/mak-8.
  useEffect(() => {
    const openFromHash = () => {
      const project = projectFromHash();
      if (!project) return;
      setSelectedProject(project);
      document.getElementById('projects')?.scrollIntoView?.({ block: 'start' });
    };
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, []);

  const openProject = (project) => {
    setSelectedProject(project);
    window.history.replaceState(null, '', `#project/${project.id}`);
  };

  const closeProject = useCallback(() => {
    setSelectedProject(null);
    if (PROJECT_HASH.test(window.location.hash)) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
  }, []);

  return (
    <section id="projects" className="content-section">
      <SectionHeading
        number="02"
        eyebrow="Selected systems"
        title="Built, tested, and measured."
        intro="Seven current projects, newest first, from the résumé and LinkedIn, with the performance figures and implementation details that matter."
      />

      <div className="project-grid">
        {PROJECTS.map((project, index) => (
          <button className="project-card" type="button" key={project.id} onClick={() => openProject(project)} data-reveal>
            <div className="project-card-top">
              <span>P/{String(index + 1).padStart(2, '0')}</span>
              <time>{project.period}</time>
            </div>
            <ProjectIllustration projectId={project.id} figure={index + 1} />
            <span className="project-badge">{project.badge}</span>
            <h3>{project.title}</h3>
            <p className="project-subtitle">{project.subtitle}</p>
            <p className="project-overview">{project.overview}</p>
            <PatentNote patent={project.patent} />
            <div className="metric-grid">
              {project.metrics.map((metric) => (
                <div key={metric.label}><strong>{metric.value}</strong><span>{metric.label}</span></div>
              ))}
            </div>
            <div className="project-card-footer"><span>Read case study</span><span aria-hidden="true">↗</span></div>
          </button>
        ))}
      </div>

      {selectedProject && (
        <ProjectModal
          project={selectedProject}
          figure={PROJECTS.indexOf(selectedProject) + 1}
          onClose={closeProject}
        />
      )}
    </section>
  );
}

function Skills() {
  return (
    <section id="skills" className="content-section">
      <SectionHeading
        number="03"
        eyebrow="Technical skills"
        title="Across the full hardware stack."
        intro="Architecture, RTL, verification, implementation, embedded software, interfaces, and lab instrumentation."
      />
      <div className="skills-grid">
        {SKILL_GROUPS.map((group, index) => (
          <article className="skill-card" key={group.title} data-reveal>
            <span className="skill-number">0{index + 1}</span>
            <h3>{group.title}</h3>
            <div className="skill-list">
              {group.items.map((item) => <span key={item}>{item}</span>)}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Education() {
  return (
    <section id="education" className="content-section">
      <SectionHeading
        number="04"
        eyebrow="Education"
        title="Two programmes, pursued together."
        intro="An on-campus engineering degree at Manipal and an online electronic-systems degree at IIT Madras."
      />
      <div className="education-grid">
        {EDUCATION.map((education) => (
          <article className="education-card" key={education.shortName} data-reveal>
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

  return (
    <section id="research" className="content-section">
      <SectionHeading
        number="05"
        eyebrow="Research & recognition"
        title="Ideas carried beyond the prototype."
        intro="Patent applications, peer-reviewed work in progress, certifications, and recognition."
      />
      <div className="research-layout">
        <div className="research-list">
          {RESEARCH.map((item) => (
            <article className="research-item" key={item.title} data-reveal>
              <span>{item.type}</span>
              <div><h3>{item.title}</h3><p>{item.detail}</p></div>
              <strong>{item.status}</strong>
            </article>
          ))}
        </div>

        <aside className="recognition-card" data-reveal>
          <span className="section-index">Recognition</span>
          <strong>1st Place</strong>
          <h3>IITM Gadget Expo</h3>
          <p>Best Low-Cost Solution for Project Garuda.</p>
        </aside>
      </div>

      <div className="certification-list" data-reveal>
        <div className="certification-header">
          <div>
            <span className="section-index">Certifications</span>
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
        {visibleCertificates.map((certificate) => (
          <div className="certificate" key={certificate.title}>
            <div className="certificate-title">
              <span>{certificate.title}</span>
              {certificate.credential && <small>Credential ID {certificate.credential}</small>}
            </div>
            <span>{certificate.issuer}</span>
            <time>{certificate.date}</time>
          </div>
        ))}
        {!visibleCertificates.length && <p className="certificate-empty">No certifications match this filter.</p>}
        {!normalizedQuery && CERTIFICATIONS.length > 5 && (
          <button className="certificate-disclosure" type="button" onClick={() => setShowAllCertificates((value) => !value)}>
            {showAllCertificates ? 'Show fewer' : `Show all ${CERTIFICATIONS.length}`}
          </button>
        )}
      </div>
    </section>
  );
}

function Contact() {
  const [emailCopied, copyEmail] = useCopy();

  return (
    <section id="contact" className="contact-section" data-reveal>
      <span className="section-index">06 / Contact</span>
      <div className="contact-grid">
        <div>
          <h2>Let’s build something<br /><em>that has to work.</em></h2>
          <p>For engineering, systems, operations, and research conversations.</p>
          <button className="copy-pill" type="button" onClick={() => copyEmail(PERSONAL.email)}>
            <span aria-hidden="true">{emailCopied ? '✓' : '⧉'}</span>
            {emailCopied ? 'Email copied' : 'Copy email address'}
          </button>
          <span className="visually-hidden" role="status">{emailCopied ? 'Email address copied' : ''}</span>
        </div>
        <div className="contact-links">
          <a href={`mailto:${PERSONAL.email}`}><span>Email</span><strong>{PERSONAL.email}</strong><i>↗</i></a>
          <a href={`https://${PERSONAL.linkedin}`} target="_blank" rel="noreferrer"><span>LinkedIn</span><strong>/in/veera-manikanta-gonugondla-349bb729a</strong><i>↗</i></a>
          <a href={`https://${PERSONAL.github}`} target="_blank" rel="noreferrer"><span>GitHub</span><strong>@Manikanta25055</strong><i>↗</i></a>
          <a href={`tel:${PERSONAL.phoneHref}`}><span>Phone</span><strong>{PERSONAL.phone}</strong><i>↗</i></a>
        </div>
      </div>
      <footer>
        <span>© {new Date().getFullYear()} {PERSONAL.name}</span>
        <span>{PERSONAL.location}</span>
      </footer>
    </section>
  );
}

export default function EngineeringJournal() {
  const [active, setActive] = useActiveSection();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const closePalette = useCallback(() => setPaletteOpen(false), []);
  useReveal();
  usePaletteShortcut(setPaletteOpen);

  useEffect(() => {
    delete document.documentElement.dataset.theme;
    window.localStorage.removeItem('portfolio-theme');
  }, []);

  return (
    <div className="portfolio-shell">
      <HandDrawnFilter />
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
