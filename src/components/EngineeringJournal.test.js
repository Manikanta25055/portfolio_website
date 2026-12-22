import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import EngineeringJournal from './EngineeringJournal';

class IntersectionObserverStub {
  observe() {}

  unobserve() {}

  disconnect() {}
}

describe('EngineeringJournal interface enhancements', () => {
  let container;
  let root;

  beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true;
    global.IntersectionObserver = IntersectionObserverStub;
    window.IntersectionObserver = IntersectionObserverStub;
    window.matchMedia = jest.fn().mockReturnValue({
      matches: false,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    });
    window.requestAnimationFrame = jest.fn(() => 1);
    window.cancelAnimationFrame = jest.fn();
    Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true });
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    act(() => {
      root.render(<EngineeringJournal />);
    });
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  test('uses one consistent presentation without a theme switch', () => {
    expect(container.querySelector('.theme-toggle')).toBeNull();
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  test('shows the signal path from silicon to operations, each stage linked to its project', () => {
    const stages = Array.from(container.querySelectorAll('.signal-stage strong'))
      .map((element) => element.textContent);

    expect(stages).toEqual([
      'Silicon',
      'Edge AI',
      'Embedded control',
      'Analytics & operations',
    ]);
    expect(container.querySelectorAll('.signal-glyph svg')).toHaveLength(4);
  });

  test('uses the current LinkedIn profile URL', () => {
    const linkedin = container.querySelector('a[href="https://www.linkedin.com/in/veera-manikanta-gonugondla-349bb729a/"]');

    expect(linkedin).not.toBeNull();
  });

  test('filters certifications by issuer without removing the complete source list', () => {
    const input = container.querySelector('[aria-label="Filter certifications"]');

    expect(input).not.toBeNull();
    act(() => {
      const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setValue.call(input, 'Anthropic');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });

    const visibleCertificates = container.querySelectorAll('.certificate');
    expect(visibleCertificates).toHaveLength(2);
    expect(container.textContent).toContain('Claude Code in Action');
    expect(container.textContent).toContain('Introduction to MCP');
  });

  test('gives every project a separate non-text illustration region', () => {
    const illustrations = container.querySelectorAll('.project-illustration[aria-hidden="true"]');

    expect(illustrations).toHaveLength(7);
  });

  test('hides the header while scrolling down and restores it while scrolling up', () => {
    const header = container.querySelector('.site-header');

    expect(header.classList.contains('is-hidden')).toBe(false);
    window.scrollY = 220;
    act(() => window.dispatchEvent(new Event('scroll')));
    expect(header.classList.contains('is-hidden')).toBe(true);

    window.scrollY = 140;
    act(() => window.dispatchEvent(new Event('scroll')));
    expect(header.classList.contains('is-hidden')).toBe(false);
  });

  test('shuffles the Goldman Sachs card under to reveal the Boeing internship and PPO', () => {
    const deck = container.querySelector('.role-deck');
    const goldman = container.querySelector('.deck-card-goldman');
    const boeing = container.querySelector('.deck-card-boeing');
    const dots = container.querySelectorAll('.deck-dots button');

    expect(goldman.classList.contains('is-top')).toBe(true);
    expect(boeing.classList.contains('is-under')).toBe(true);
    expect(boeing.textContent).toContain('PPO secured');

    act(() => {
      deck.click();
    });

    expect(boeing.classList.contains('is-top')).toBe(true);
    expect(goldman.classList.contains('is-under')).toBe(true);
    expect(dots[1].getAttribute('aria-current')).toBe('true');
    expect(boeing.getAttribute('aria-hidden')).toBe('false');

    act(() => {
      dots[0].click();
    });

    expect(goldman.classList.contains('is-top')).toBe(true);
  });

  test('keeps the theme free of the AI-template details removed in December 2026', () => {
    const text = container.textContent;

    expect(container.querySelector('[data-reveal]')).toBeNull();
    expect(container.querySelector('em, i')).toBeNull();
    expect(container.querySelector('.availability, .hero-rotator, .hero-domains, .stat-strip, .scroll-cue')).toBeNull();
    expect(container.querySelector('.section-index, .project-badge, .skill-number, .hand-icon')).toBeNull();
    expect(text).not.toMatch(/[·↗↘↙↖→←↵↓↑✦✨⧉]/);
    expect(text).not.toMatch(/\b(real|quiet)\b/i);
    expect(text).not.toMatch(/(^|[^\d.])0[1-9]\s*\//);
    expect(text).not.toMatch(/P\/0\d|Fig\. ?\d/);
  });

  test('opens a project from a shareable #project link', () => {
    act(() => root.unmount());
    window.history.replaceState(null, '', '#project/mak8u');
    root = createRoot(container);
    act(() => {
      root.render(<EngineeringJournal />);
    });

    expect(container.querySelector('.project-modal')).not.toBeNull();
    expect(container.querySelector('#project-modal-title').textContent).toMatch(/MAK/);

    act(() => {
      container.querySelector('.modal-close').click();
    });

    expect(container.querySelector('.project-modal')).toBeNull();
    expect(window.location.hash).toBe('');
  });

  test('throws the top role card when dragged far enough, and keeps it otherwise', () => {
    const deck = container.querySelector('.role-deck');
    const goldman = container.querySelector('.deck-card-goldman');
    const pointer = (type, clientX, timeStamp) => {
      const event = new MouseEvent(type, { bubbles: true, clientX, clientY: 20 });
      Object.defineProperty(event, 'pointerId', { value: 1 });
      Object.defineProperty(event, 'timeStamp', { value: timeStamp });
      act(() => { deck.dispatchEvent(event); });
    };
    const dragBy = (distance) => {
      pointer('pointerdown', 100, 1000);
      pointer('pointermove', 100 + distance, 1400);
      pointer('pointerup', 100 + distance, 1600);
      act(() => { deck.click(); }); // the click a browser sends after a drag
    };

    dragBy(40);
    expect(goldman.classList.contains('is-top')).toBe(true);
    dragBy(160);
    expect(goldman.classList.contains('is-under')).toBe(true);
  });

  test('links skills to the projects that use them, and only those', () => {
    const linked = Array.from(container.querySelectorAll('.skill-list button')).map((button) => button.textContent);

    expect(linked).toEqual(expect.arrayContaining(['SystemVerilog', 'AMD Vivado', 'ESP32', 'Python']));
    expect(linked).not.toContain('Verilog');
    expect(linked).not.toContain('LabVIEW');
  });

  test('expands an experience entry on phones', () => {
    const more = container.querySelector('.experience-more');

    expect(more.getAttribute('aria-expanded')).toBe('false');
    act(() => more.click());
    expect(more.getAttribute('aria-expanded')).toBe('true');
    expect(container.querySelector('.experience-body ul').classList.contains('is-open')).toBe(true);
  });

  test('opens the command palette with Ctrl+K and filters to a project', () => {
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
    });

    const input = container.querySelector('.palette input');
    expect(input).not.toBeNull();

    act(() => {
      const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setValue.call(input, 'MAK8u');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });

    const options = Array.from(container.querySelectorAll('.palette [role="option"]')).map((option) => option.textContent);
    expect(options).toHaveLength(1);
    expect(options[0]).toContain('MAK8u');

    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });

    expect(container.querySelector('.palette')).toBeNull();
  });
});
