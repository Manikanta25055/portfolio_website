import React, { useCallback, useEffect, useRef, useState } from 'react';
import ProjectIllustration from './ProjectDiagrams';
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
                </li>
              </React.Fragment>
            );
          })}
        </ul>
        <p className="palette-footer" aria-hidden="true">
          Use the arrow keys to move, Enter to open and Esc to close.
        </p>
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
          Veera Manikanta Gonugondla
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
            Résumé
          </a>
        </nav>

        <div className="header-controls">
          <button className="palette-trigger" type="button" onClick={onOpenPalette} aria-label={`Quick navigation (${PALETTE_SHORTCUT})`}>
            <span aria-hidden="true">Search</span>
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

function Section({ id, title, children }) {
  return (
    <section id={id} className="section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="section-title">{title}</h2>
      <div className="section-body">{children}</div>
    </section>
  );
}

function Hero() {
  return (
    <section id="home" className="hero" aria-labelledby="home-title">
      <h1 id="home-title">{PERSONAL.name}</h1>
      <p className="hero-lede">
        Electrical and electronics engineer working on digital hardware, embedded systems and edge AI, based in {PERSONAL.location.split(',')[0]}.
      </p>
      <div className="hero-text">
        <p>{PERSONAL.summary}</p>
        <p>{PERSONAL.summaryNote}</p>
      </div>
      <div className="hero-actions">
        <a className="button button-primary" href={`mailto:${PERSONAL.email}`}>Email me</a>
        <a className="button" href={asset('/Gonugondla_Veera_Manikanta_Resume.pdf')} target="_blank" rel="noreferrer">Open résumé (PDF)</a>
      </div>
      <ul className="hero-roles" aria-label="Current and recent roles">
        <li className="role role-next">
          <img src={asset(UPCOMING_ROLE.logo)} alt="Goldman Sachs" width="96" height="40" />
          <p>
            Joining {UPCOMING_ROLE.company} in {UPCOMING_ROLE.role} on {UPCOMING_ROLE.start}.
          </p>
        </li>
        <li className="role role-past">
          <img src={asset(PAST_ROLE.logo)} alt="Boeing" width="96" height="22" />
          <p>
            {PAST_ROLE.role} at {PAST_ROLE.company}, {PAST_ROLE.period}. {PAST_ROLE.note}
          </p>
        </li>
      </ul>
    </section>
  );
}

function Experience() {
  return (
    <Section id="experience" title="Experience">
      <div className="entries">
        {EXPERIENCE.map((experience) => (
          <article className="entry" key={`${experience.company}-${experience.period}`}>
            <p className="entry-date">{experience.period}</p>
            <div className="entry-main">
              <h3>{experience.role}</h3>
              <p className="entry-org">{experience.company}</p>
              <ul className="entry-points">
                {experience.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
              </ul>
              <p className="entry-tools">{experience.skills.join(', ')}</p>
            </div>
          </article>
        ))}
      </div>
    </Section>
  );
}

function PatentLine({ patent }) {
  if (!patent) return null;
  return (
    <p className="patent-line">
      Indian Patent Application No. {patent.number}, {patent.status.charAt(0).toLowerCase()}{patent.status.slice(1)}.
    </p>
  );
}

function ProjectModal({ project, onClose }) {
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
        <button ref={closeRef} className="modal-close" type="button" onClick={onClose} aria-label="Close project details">Close</button>
        <div className="modal-scroll">
          <h2 id="project-modal-title">{project.title}</h2>
          <p className="project-subtitle">{project.subtitle}</p>
          <p className="project-date">{project.period}</p>
          <ProjectIllustration projectId={project.id} />
          <p className="modal-overview">{project.overview}</p>
          <PatentLine patent={project.patent} />

          <h3 className="modal-heading">What I built and measured</h3>
          <ul className="entry-points">
            {project.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
          </ul>

          <p className="entry-tools">{project.stack.join(', ')}</p>
          <div className="modal-actions">
            {project.link && (
              <a className="button button-primary" href={project.link} target="_blank" rel="noreferrer">Source on GitHub</a>
            )}
            <button
              className="button"
              type="button"
              onClick={() => copyLink(`${SITE_URL}/#project/${project.id}`)}
            >
              {linkCopied ? 'Link copied' : 'Copy link to this project'}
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

  // Projects can be opened from a shareable link such as /#project/mak8u.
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
    <Section id="projects" title="Projects">
      <div className="projects">
        {PROJECTS.map((project) => (
          <article className="project" key={project.id}>
            <div className="project-text">
              <h3>
                <button className="project-title" type="button" onClick={() => openProject(project)}>{project.title}</button>
              </h3>
              <p className="project-subtitle">{project.subtitle}</p>
              <p className="project-date">{project.period}</p>
              <p className="project-overview">{project.overview}</p>
              <PatentLine patent={project.patent} />
              <p className="entry-tools">{project.stack.join(', ')}</p>
              <div className="project-actions">
                <button className="text-link" type="button" onClick={() => openProject(project)}>Read the details</button>
                {project.link && <a className="text-link" href={project.link} target="_blank" rel="noreferrer">Source on GitHub</a>}
              </div>
            </div>
            <ProjectIllustration projectId={project.id} />
          </article>
        ))}
      </div>

      {selectedProject && <ProjectModal project={selectedProject} onClose={closeProject} />}
    </Section>
  );
}

function Skills() {
  return (
    <Section id="skills" title="Skills">
      <div className="skill-groups">
        {SKILL_GROUPS.map((group) => (
          <div className="skill-group" key={group.title}>
            <h3>{group.title}</h3>
            <p>{group.items.join(', ')}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

function Education() {
  return (
    <Section id="education" title="Education">
      <div className="entries">
        {EDUCATION.map((education) => (
          <article className="entry entry-school" key={education.shortName}>
            <p className="entry-date">{education.period}</p>
            <div className="entry-main">
              <img className="school-logo" src={asset(education.logo)} alt={`${education.shortName} logo`} />
              <h3>{education.degree}</h3>
              <p className="entry-org">{education.institution}</p>
              <p>CGPA {education.cgpa}, {education.progress.charAt(0).toLowerCase()}{education.progress.slice(1)}.</p>
              <p className="entry-note">{education.detail}.</p>
            </div>
          </article>
        ))}
      </div>
    </Section>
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
    <Section id="research" title="Research and recognition">
      <h3 className="sub-title">Patent applications</h3>
      <ul className="plain-list">
        {RESEARCH.map((item) => (
          <li key={item.title}>
            <strong>{item.title}</strong>, Indian Patent Application No. {item.number}, {item.status}. {item.note}
          </li>
        ))}
      </ul>

      <h3 className="sub-title">Recognition</h3>
      <ul className="plain-list">
        <li><strong>First place at the IITM Gadget Expo</strong> for Project Garuda, in the Best Low-Cost Solution category.</li>
      </ul>

      <div className="certifications">
        <div className="certification-head">
          <h3 className="sub-title">Certifications</h3>
          <label className="certificate-search">
            <span className="visually-hidden">Filter certifications</span>
            <input
              type="search"
              value={certificateQuery}
              aria-label="Filter certifications"
              placeholder="Filter by title, issuer or year"
              onChange={(event) => setCertificateQuery(event.target.value)}
            />
          </label>
        </div>
        <p className="certificate-count">
          {filteredCertificates.length} {filteredCertificates.length === 1 ? 'certification' : 'certifications'}
        </p>
        <ul className="certificate-list">
          {visibleCertificates.map((certificate) => (
            <li className="certificate" key={certificate.title}>
              <span className="certificate-title">
                {certificate.title}
                {certificate.credential && <small>Credential ID {certificate.credential}</small>}
              </span>
              <span className="certificate-issuer">{certificate.issuer}</span>
              <span className="certificate-date">{certificate.date}</span>
            </li>
          ))}
        </ul>
        {!visibleCertificates.length && <p className="certificate-empty">No certifications match this filter.</p>}
        {!normalizedQuery && CERTIFICATIONS.length > 5 && (
          <button className="text-link" type="button" onClick={() => setShowAllCertificates((value) => !value)}>
            {showAllCertificates ? 'Show fewer' : `Show all ${CERTIFICATIONS.length}`}
          </button>
        )}
      </div>
    </Section>
  );
}

function Contact() {
  const [emailCopied, copyEmail] = useCopy();

  return (
    <Section id="contact" title="Contact">
      <p className="contact-intro">I'm open to conversations about engineering, systems, operations and research work.</p>
      <dl className="contact-list">
        <div>
          <dt>Email</dt>
          <dd>
            <a href={`mailto:${PERSONAL.email}`}>{PERSONAL.email}</a>
            <button className="text-link" type="button" onClick={() => copyEmail(PERSONAL.email)}>
              {emailCopied ? 'Copied' : 'Copy address'}
            </button>
            <span className="visually-hidden" role="status">{emailCopied ? 'Email address copied' : ''}</span>
          </dd>
        </div>
        <div>
          <dt>LinkedIn</dt>
          <dd><a href={`https://${PERSONAL.linkedin}`} target="_blank" rel="noreferrer">veera-manikanta-gonugondla</a></dd>
        </div>
        <div>
          <dt>GitHub</dt>
          <dd><a href={`https://${PERSONAL.github}`} target="_blank" rel="noreferrer">Manikanta25055</a></dd>
        </div>
        <div>
          <dt>Phone</dt>
          <dd><a href={`tel:${PERSONAL.phoneHref}`}>{PERSONAL.phone}</a></dd>
        </div>
      </dl>
    </Section>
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
      <footer className="site-footer">
        <span>© {new Date().getFullYear()} {PERSONAL.name}</span>
        <span>{PERSONAL.location}</span>
      </footer>
    </div>
  );
}
