"use client";

import { useEffect, useRef } from "react";
import type { MotionPoint } from "./stage-effects";

export type SkyPoint = { x: number; y: number };
type Star = SkyPoint & { radius: number; phase: number; travel: number; delay: number; offset: SkyPoint };

interface Props {
  name: string;
  origin: SkyPoint;
  reduced: boolean;
  low: boolean;
  pointer: { current: MotionPoint };
  label: string;
}

function makeStars(name: string, width: number, height: number, low: boolean) {
  const shape = document.createElement("canvas");
  shape.width = Math.ceil(width);
  shape.height = Math.ceil(height);
  const ink = shape.getContext("2d", { willReadFrequently: true });
  if (!ink) return [];

  const letters = name.trim().toLocaleUpperCase();
  const maxWidth = width * 0.96;
  let size = Math.min(width * 0.25, height * 0.51 + 32, 154);
  const font = (em: number) => `650 ${em}px "Cormorant Garamond Variable", Georgia, serif`;
  ink.font = font(size);
  size *= Math.min(1, maxWidth / Math.max(1, ink.measureText(letters).width));
  ink.font = font(size);
  ink.textAlign = "center";
  ink.textBaseline = "alphabetic";
  const measure = ink.measureText(letters);
  const baseline = (height + measure.actualBoundingBoxAscent - measure.actualBoundingBoxDescent) / 2;
  ink.fillText(letters, width / 2, baseline);
  const pixels = ink.getImageData(0, 0, shape.width, shape.height).data;

  const stars: Star[] = [];
  const step = Math.max(2, Math.min(low ? 4 : 3.15, size / 34));
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (pixels[(Math.floor(y) * shape.width + Math.floor(x)) * 4 + 3] < 116) continue;
      const phase = Math.random() * Math.PI * 2;
      stars.push({
        x: x + (Math.random() - 0.5) * step * 0.6, y: y + (Math.random() - 0.5) * step * 0.6,
        phase, radius: 0.65 + Math.random() ** 2 * 1.1,
        travel: 19 + Math.random() * 110,
        delay: (x / width) * 0.24 + Math.random() * 0.32,
        offset: { x: 0, y: 0 },
      });
    }
  }
  return stars;
}

export default function NameConstellation({ name, origin, reduced, low, pointer, label }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const playhead = useRef<number | null>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const bounds = element.getBoundingClientRect();
    const startInPanel = {
      x: (origin.x - bounds.left) / Math.max(1, bounds.width),
      y: (origin.y - bounds.top) / Math.max(1, bounds.height),
    };
    let rect = bounds;
    let stars: Star[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let stopped = false;

    function prepare() {
      if (!element || !context || stopped) return;
      rect = element.getBoundingClientRect();
      width = Math.round(rect.width);
      height = Math.round(rect.height);
      if (width < 1 || height < 1) return;
      const dpr = Math.min(window.devicePixelRatio || 1, low ? 1.25 : 2);
      element.width = width * dpr;
      element.height = height * dpr;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = makeStars(name, width, height, low);
      if (reduced) draw(performance.now());
    }

    function draw(ms: number) {
      if (!context || stopped) return;
      playhead.current ??= ms;
      const time = ms / 1000;
      const age = (ms - playhead.current) / 1000;
      const mouse = pointer.current;
      const touchAge = (performance.now() - (mouse.downAt ?? -10000)) / 1000;
      const touched = touchAge < 1.25;
      const cursor = touched && !mouse.active ? { x: mouse.downX ?? mouse.x, y: mouse.downY ?? mouse.y } : mouse;
      rect = element?.getBoundingClientRect() ?? rect;
      const cursorX = cursor.x - rect.left;
      const cursorY = cursor.y - rect.top;
      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = "lighter";

      for (const star of stars) {
        const fraction = reduced ? 1 : Math.max(0, Math.min(1, (age - star.delay) / 1.78));
        const gather = 1 - (1 - fraction) ** 3;
        const fan = Math.sin(Math.PI * fraction) * star.travel;
        const dx = star.x - cursorX;
        const dy = star.y - cursorY;
        const distance = Math.hypot(dx, dy);
        const ripple = touched ? Math.max(0, 1 - Math.abs(distance - touchAge * 150) / 36) * (1 - touchAge / 1.25) : 0;
        const nearby = mouse.active ? Math.max(0, 1 - distance / 94) ** 2 : 0;
        const force = reduced ? 0 : nearby * 16 + ripple * 15;
        const follow = 0.1;
        star.offset.x += ((dx / (distance || 1)) * force - star.offset.x) * follow;
        star.offset.y += ((dy / (distance || 1)) * force - star.offset.y) * follow;
        const x = startInPanel.x * width * (1 - gather) + star.x * gather + Math.cos(star.phase) * fan + star.offset.x;
        const y = startInPanel.y * height * (1 - gather) + star.y * gather + Math.sin(star.phase) * fan + star.offset.y;
        const shine = reduced ? 0.82 : 0.68 + Math.sin(time * 2.3 + star.phase) * 0.23;
        context.fillStyle = nearby > .24 || ripple > .49 ? "#a0fbe7" : star.phase < 1.4 ? "#a9c7ff" : "#f2faff";
        context.globalAlpha = (0.45 + 0.55 * Math.min(1, fraction * 4)) * Math.min(1, shine + nearby * .36 + ripple * .25);
        context.beginPath();
        context.arc(x, y, star.radius + (nearby + ripple) * 0.3, 0, Math.PI * 2);
        context.fill();

        if (!low && star.radius > 1.48) {
          context.globalAlpha *= 0.24;
          context.fillRect(x - 4, y - .45, 8, .9);
          context.fillRect(x - .45, y - 4, .9, 8);
        }
      }
      context.globalAlpha = 1;
      context.globalCompositeOperation = "source-over";
      if (!reduced) frame = requestAnimationFrame(draw);
    }

    const observer = new ResizeObserver(prepare);
    observer.observe(element);
    prepare();
    void document.fonts.ready.then(prepare);
    if (!reduced) frame = requestAnimationFrame(draw);
    return () => { stopped = true; cancelAnimationFrame(frame); observer.disconnect(); };
  }, [name, origin, reduced, low, pointer]);

  return <canvas className="name-constellation" ref={canvas} role="img" aria-label={label} />;
}
