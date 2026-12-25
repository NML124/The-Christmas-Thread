"use client";

import { useEffect, useRef } from "react";

type Point = { x: number; y: number };
type Flake = Point & { z: number; phase: number };
type Spark = Point & { vx: number; vy: number; life: number; size: number };
export type SparkEvent = { x: number; y: number; variant: "burst" | "spiral" | "paper" };
export type MotionPoint = Point & {
  active: boolean;
  tiltX: number;
  tiltY: number;
  downAt?: number;
  downX?: number;
  downY?: number;
};

interface Props {
  scene: number;
  reduced: boolean;
  low: boolean;
  gold: string;
  pointer: { current: MotionPoint };
  events: { current: SparkEvent[] };
}

function drawAurora(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, low: boolean) {
  ctx.globalCompositeOperation = "screen";
  const mobile = w < 760;
  const columns = low ? 37 : 59;
  for (let band = 0; band < 2; band++) {
    const base = h * (band === 0 ? 0.71 : 0.51);
    for (let column = 0; column <= columns; column++) {
      const fraction = column / columns;
      const x = w * (mobile ? fraction : fraction * 0.86 + 0.19);
      const tide = Math.sin(fraction * 7.8 + time * 0.37 + band * 1.7) * .066 +
        Math.sin(fraction * 13.6 - time * 0.21 + band * 2.6) * .024;
      const y = base + h * (tide - fraction * 0.12);
      const ray = Math.sin(fraction * 35.5 + time * .47) * .13;
      const height = h * ((band === 0 ? .18 : .12) * (1 + ray));
      const width = Math.max(12, w / columns * 5.8);
      const shape = Math.sin(fraction * Math.PI) ** 1.2;
      const flicker = .78 + Math.sin(time * .67 + fraction * 14.8) * .19;
      const fade = ctx.createRadialGradient(x, y - height * .35, 0, x, y - height * .35, width * .5);
      fade.addColorStop(0, band === 0 ? "#84ffce68" : "#a0abff4e");
      fade.addColorStop(.45, band === 0 ? "#58a5cf43" : "#7b99e234");
      fade.addColorStop(1, "#80cbd900");
      ctx.globalAlpha = shape * flicker * (low ? .2 : .14);
      ctx.fillStyle = fade;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-.25 + tide * 2);
      ctx.scale(1, height / width);
      ctx.translate(-x, height * .35 - y);
      ctx.fillRect(x - width / 2, y - height * .35 - width / 2, width, width);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}

export default function StageEffects(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  useEffect(() => { latest.current = props; }, [props]);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!element || !ctx) return;

    let w = 0;
    let h = 0;
    let frame = 0;
    let last = 0;
    let previousScene = 0;
    let windX = 0;
    let windY = 0;
    const flakes: Flake[] = Array.from({ length: 540 }, () => ({
      x: Math.random(), y: Math.random(), z: Math.random(), phase: Math.random() * 7,
    }));
    const sparks: Spark[] = [];
    const aurora = document.createElement("canvas");
    const auroraContext = aurora.getContext("2d");
    let lastAurora = -Infinity;
    function resize() {
      if (!element || !ctx) return;
      const bounds = element.getBoundingClientRect();
      w = bounds.width;
      h = bounds.height;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, latest.current.low ? 1 : 1.55);
      element.width = w * dpr;
      element.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      aurora.width = Math.ceil(w * 0.5);
      aurora.height = Math.ceil(h * 0.5);
      auroraContext?.setTransform(0.5, 0, 0, 0.5, 0, 0);
      lastAurora = -Infinity;
    }

    function burst(event: SparkEvent, low: boolean) {
      const count = event.variant === "spiral" ? (low ? 180 : 700) : low ? 28 : 72;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const strength = 14 + Math.random() * (event.variant === "paper" ? 150 : 85);
        const life = 0.6 + 1.4 * Math.random();
        const spiral = event.variant === "spiral";
        const radius = (1 - i / count) * Math.min(w, h) * 0.23;
        const theta = i / count * Math.PI * 13;
        sparks.push({
          x: event.x + (spiral ? Math.cos(theta) * radius : 0),
          y: event.y + (spiral ? Math.sin(theta) * radius * 0.28 + (1 - i / count) * h * 0.37 - h * 0.16 : 0),
          vx: Math.cos(angle) * strength,
          vy: Math.sin(angle) * strength - (event.variant === "paper" ? 90 : 12),
          size: 0.55 + Math.random() * (event.variant === "paper" ? 2.5 : 1.55),
          life,
        });
      }
    }

    function draw(ms: number) {
      if (!ctx) return;
      if (document.hidden || !w || !h) {
        last = ms;
        frame = requestAnimationFrame(draw);
        return;
      }
      const dt = Math.min(0.034, (ms - (last || ms)) / 1000);
      last = ms;
      const t = ms / 1000;
      const { scene, reduced, low, gold, pointer, events } = latest.current;
      const cursor = pointer.current;
      const follow = 1 - Math.exp(-dt * 4);
      windX += ((reduced ? 0 : cursor.tiltX) - windX) * follow;
      windY += ((reduced ? 0 : cursor.tiltY) - windY) * follow;
      ctx.clearRect(0, 0, w, h);

      if (scene !== previousScene) {
        sparks.length = 0;
        previousScene = scene;
      }

      const village = scene === 2;
      const sky = scene === 3;
      if (sky && auroraContext) {
        const interval = reduced ? Infinity : low ? 83 : 43;
        if (lastAurora === -Infinity || ms - lastAurora > interval) {
          auroraContext.clearRect(0, 0, w, h);
          drawAurora(auroraContext, w, h, reduced ? 5 : t, low || reduced);
          lastAurora = ms;
        }
        ctx.drawImage(aurora, 0, 0, w, h);
      }
      const count = reduced ? 64 : scene === 0 ? (low ? 42 : 88) :
        sky ? (low ? 220 : 540) : village ? (low ? 127 : 295) : (low ? 80 : 180);
      for (let i = 0; i < count; i++) {
        const flake = flakes[i];
        const star = sky && i > 27;
        if (!reduced && !star) {
          const fall = 0.008 + flake.z ** 2 * (village ? 0.14 : 0.057);
          const wind = Math.sin(flake.phase + t * 0.34) * 0.009 + (village ? 0.032 * flake.z : 0);
          flake.y = (flake.y + dt * fall * (1 + windY * .75) + 1) % 1;
          flake.x = (flake.x + dt * (wind + windX * (.06 + flake.z * .24)) + 1) % 1;
        }
        let x = flake.x * w;
        let y = flake.y * h * (star ? 0.79 : 1);
        let wake = 0;
        if (!reduced && cursor.active) {
          const dx = x - cursor.x;
          const dy = y - cursor.y;
          const distance = Math.hypot(dx, dy);
          const force = Math.max(0, 1 - distance / (star ? 157 : 82));
          wake = star ? force : 0;
          x += (dx / (distance || 1)) * force * (star ? 20 : 32);
          y += (dy / (distance || 1)) * force * (star ? 20 : 32);
        }
        const glint = reduced ? 0.66 : 0.6 + Math.sin(t * (0.7 + flake.z * 2.4) + flake.phase) * 0.37;
        const heroStar = star && i % 13 === 0;
        const color = wake > .35 ? "#b1fff4" : star && i % 3 === 0 ? "#a4bcfa" : "#e9f5ff";
        ctx.globalAlpha = Math.min(1, (0.17 + flake.z * (sky ? .71 : .54)) * glint + wake * 0.74);
        if (scene === 0) ctx.globalAlpha *= .47;
        ctx.fillStyle = color;
        const size = star ? 0.45 + flake.z * (heroStar ? 1.55 : .8) : .4 + flake.z ** 3 * (village ? 2.65 : 1.5);
        if (village && flake.z > .89 && !low) {
          ctx.globalAlpha *= .25;
          ctx.beginPath();
          ctx.arc(x, y, size * 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha *= 2;
        }
        ctx.beginPath();
        ctx.arc(x, y, size + wake * .65, 0, Math.PI * 2);
        ctx.fill();
        if (heroStar || wake > .52) {
          ctx.globalAlpha *= 0.42;
          ctx.fillRect(x - size * 3.7, y - .45, size * 7.4, .9);
          ctx.fillRect(x - .45, y - size * 3.7, .9, size * 7.4);
        }
      }

      for (const event of events.current.splice(0)) if (!reduced) burst(event, low);
      ctx.globalCompositeOperation = "lighter";
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.life -= dt;
        if (p.life <= 0 || reduced) {
          sparks.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 14 * dt;
        ctx.globalAlpha = Math.min(0.85, p.life / 0.55);
        ctx.fillStyle = sky ? (i % 3 ? "#d8e8ff" : "#9dffe4") : i % 4 === 0 ? "#f1f2db" : gold;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    }

    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, []);

  return <canvas ref={canvas} className="stage-effects" aria-hidden="true" />;
}
