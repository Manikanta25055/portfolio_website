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

  test('states the Goldman Sachs role and the Boeing internship as plain text', () => {
    const roles = container.querySelector('.hero-roles');

    expect(roles.textContent).toContain('Goldman Sachs');
    expect(roles.textContent).toContain('Boeing India');
    expect(roles.textContent).toContain('pre-placement offer');
  });

  test('keeps the page free of the AI-template patterns removed in December 2026', () => {
    const text = container.textContent;

    expect(container.querySelector('[data-reveal]')).toBeNull();
    expect(container.querySelector('em, i')).toBeNull();
    expect(text).not.toMatch(/[·↗↘↙↖→←↵↓✦✨]/);
    expect(text).not.toMatch(/\b(real|quiet)\b/i);
    expect(text).not.toMatch(/(^|[^\d.])0[1-9]\s*\//);
    expect(container.querySelectorAll('.section-title')).toHaveLength(6);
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
