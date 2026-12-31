'use client';

import { useEffect, useRef } from 'react';
import { createMeadow } from './scene';

const SUNSET_SECONDS = 2.4;

export function Meadow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const root = document.documentElement;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const scene = createMeadow(canvas);
    const target = () => (root.classList.contains('dark') ? 1 : 0);

    let night = target();
    let t = 12;
    let last = 0;
    let frame = 0;
    let visible = false;

    const paint = () => scene.draw(t, night * night * (3 - 2 * night));

    function loop(now: number) {
      frame = requestAnimationFrame(loop);
      if (now - last < 31) return; // about 30 frames a second is plenty for grass
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      t += dt;
      const gap = target() - night;
      night += Math.sign(gap) * Math.min(Math.abs(gap), dt / SUNSET_SECONDS);
      paint();
    }

    function update() {
      cancelAnimationFrame(frame);
      if (!visible) {
        night = target(); // nobody is watching, so skip the sunset
        return;
      }
      if (still.matches) {
        night = target();
        paint();
      } else frame = requestAnimationFrame(loop);
    }

    const size = new ResizeObserver(() => {
      scene.resize(canvas.clientWidth, canvas.clientHeight);
      paint();
    });
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    const theme = new MutationObserver(update);
    size.observe(canvas);
    view.observe(canvas);
    theme.observe(root, { attributeFilter: ['class'] });
    still.addEventListener('change', update);

    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      view.disconnect();
      theme.disconnect();
      still.removeEventListener('change', update);
    };
  }, []);

  return <canvas ref={ref} className="meadow" aria-hidden="true" />;
}
