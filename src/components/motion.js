import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

// Shared motion helpers. Everything here reacts to the visitor (pointer, focus,
// scroll or a state change); nothing plays just because a section scrolled into view.

const SETTLE = 'cubic-bezier(0.22, 1, 0.36, 1)';

export const prefersReducedMotion = () => (
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
);

const canAnimate = (node) => Boolean(node?.animate) && !prefersReducedMotion();

// Pauses decorative loops while their container is off screen.
export function useOnScreen() {
  const ref = useRef(null);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (!('IntersectionObserver' in window)) {
      setOnScreen(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { rootMargin: '80px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [ref, onScreen];
}

// One highlight that travels between the items of a list instead of every item
// fading its own hover state. `rest` is where it returns when the pointer leaves.
export function useGlide(selector, rest) {
  const ref = useRef(null);

  const follow = useCallback((target) => {
    const container = ref.current;
    if (!container) return;
    const item = target || (rest ? container.querySelector(rest) : null);
    if (!item) {
      container.removeAttribute('data-glide');
      return;
    }
    let x = 0;
    let y = 0;
    for (let node = item; node && node !== container; node = node.offsetParent) {
      x += node.offsetLeft;
      y += node.offsetTop;
    }
    const arriving = !container.hasAttribute('data-glide');
    if (arriving) container.setAttribute('data-glide', 'placing');
    container.style.setProperty('--glide-x', `${x}px`);
    container.style.setProperty('--glide-y', `${y}px`);
    container.style.setProperty('--glide-w', item.offsetWidth);
    container.style.setProperty('--glide-h', item.offsetHeight);
    if (arriving) container.getBoundingClientRect(); // commit the first position without travelling
    container.setAttribute('data-glide', 'on');
  }, [rest]);

  useEffect(() => {
    const settle = () => follow(null);
    window.addEventListener('resize', settle);
    document.fonts?.ready?.then(settle);
    return () => window.removeEventListener('resize', settle);
  }, [follow]);

  const handlers = {
    onPointerOver: (event) => {
      if (event.pointerType === 'touch') return;
      const item = event.target.closest(selector);
      if (item) follow(item);
    },
    onPointerLeave: () => follow(null),
    onFocus: (event) => {
      const item = event.target.closest(selector);
      if (item && item.matches(':focus-visible')) follow(item);
    },
    onBlur: () => follow(null),
  };

  return { ref, follow, handlers };
}

// Animates a container between heights, and slides the [data-row] children that
// stay to their new places, whenever `key` changes.
export function useReflow(key) {
  const ref = useRef(null);
  const previous = useRef(null);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const rows = Array.from(node.querySelectorAll('[data-row]'));
    const now = {
      height: node.offsetHeight,
      tops: new Map(rows.map((row) => [row.dataset.row, row.offsetTop - node.offsetTop])),
    };
    const before = previous.current;
    previous.current = now;
    if (!before || !canAnimate(node)) return;

    if (Math.abs(before.height - now.height) > 1) {
      node.animate(
        [{ height: `${before.height}px`, overflow: 'clip' }, { height: `${now.height}px`, overflow: 'clip' }],
        { duration: 340, easing: SETTLE },
      );
    }
    rows.forEach((row) => {
      const from = before.tops.get(row.dataset.row);
      const to = now.tops.get(row.dataset.row);
      if (from === undefined) {
        row.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
      } else if (from !== to) {
        row.animate([{ transform: `translateY(${from - to}px)` }, { transform: 'none' }], { duration: 340, easing: SETTLE });
      }
    });
  }, [key]);

  return ref;
}

// A label that rolls to its second state. Both labels share one grid cell, so the
// button never changes width.
export function RollLabel({ on, idle, done }) {
  return (
    <span className={`roll${on ? ' is-on' : ''}`}>
      <span aria-hidden={on}>{idle}</span>
      <span aria-hidden={!on}>{done}</span>
    </span>
  );
}

const REST_WEIGHT = 450;
const PRESSED_WEIGHT = 760;
const REACH = 150;

// A word with a dimension line under it. The figure is the word's rendered width.
// Letters thicken near the pointer, which widens the word, so the figure moves too.
export function MeasuredWord({ children }) {
  const wordRef = useRef(null);
  const readoutRef = useRef(null);

  useEffect(() => {
    const word = wordRef.current;
    const readout = readoutRef.current;
    if (!word || !readout) return undefined;

    const measure = () => {
      const { width } = word.getBoundingClientRect();
      readout.textContent = width ? `${width.toFixed(1)} px` : '';
    };
    measure();
    document.fonts?.ready?.then(measure);
    window.addEventListener('resize', measure);
    const stopMeasuring = () => window.removeEventListener('resize', measure);

    if (prefersReducedMotion() || !window.matchMedia?.('(hover: hover)')?.matches) return stopMeasuring;

    const area = word.closest('h1') || word;
    const letters = Array.from(word.querySelectorAll('[data-letter]'))
      .map((node) => ({ node, weight: REST_WEIGHT, speed: 0 }));
    let pointer = null;
    let frame = 0;

    const step = () => {
      const centres = pointer ? letters.map(({ node }) => {
        const box = node.getBoundingClientRect();
        return [box.left + box.width / 2, box.top + box.height / 2];
      }) : null;
      let moving = false;
      letters.forEach((letter, index) => {
        let target = REST_WEIGHT;
        if (centres) {
          const distance = Math.hypot(centres[index][0] - pointer.x, centres[index][1] - pointer.y);
          const pull = Math.max(0, 1 - distance / REACH);
          target += (PRESSED_WEIGHT - REST_WEIGHT) * pull * pull * (3 - 2 * pull);
        }
        letter.speed = (letter.speed + (target - letter.weight) * 0.09) * 0.72;
        letter.weight += letter.speed;
        if (Math.abs(letter.speed) > 0.2 || Math.abs(target - letter.weight) > 0.5) moving = true;
        else letter.weight = target;
        letter.node.style.fontWeight = letter.weight.toFixed(0);
      });
      measure();
      frame = moving ? window.requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (!frame) frame = window.requestAnimationFrame(step);
    };
    const onMove = (event) => {
      if (event.pointerType === 'touch') return;
      pointer = { x: event.clientX, y: event.clientY };
      wake();
    };
    const onLeave = () => {
      pointer = null;
      wake();
    };

    area.addEventListener('pointermove', onMove);
    area.addEventListener('pointerleave', onLeave);
    return () => {
      stopMeasuring();
      area.removeEventListener('pointermove', onMove);
      area.removeEventListener('pointerleave', onLeave);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <span className="measured">
      <span ref={wordRef} className="measured-word">
        {Array.from(children).map((letter, index) => <span key={index} data-letter="">{letter}</span>)}
      </span>
      <span className="dimension"><span ref={readoutRef} className="dimension-value" /></span>
    </span>
  );
}
