"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

// Fixed positions keep the snow stable across renders and server hydration.
const flakes = Array.from({ length: 54 }, (_, index) => ({
  x: (index * 37 + 7) % 100,
  y: (index * 61 + 13) % 100,
  size: 2 + index % 4,
  duration: 6 + index % 7,
}));

type SensorAccess = { requestPermission?: () => Promise<string> };

export default function GlobePhotos({ photos, alt, fallback, reduced = false, language = "fr" }: {
  photos: string[];
  alt: string;
  fallback: ReactNode;
  reduced?: boolean;
  language?: "fr" | "en";
}) {
  const [loaded, setLoaded] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [burst, setBurst] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [snowLevel, setSnowLevel] = useState(0);
  const lastShake = useRef(-Infinity);
  const gesture = useRef({ id: -1, x: 0, y: 0, distance: 0, shook: false });
  const permissionRequested = useRef(false);
  const snowPhysics = useRef<HTMLSpanElement>(null);
  const available = photos.filter((photo) => loaded.includes(photo));
  const active = available.length ? available[index % available.length] : undefined;
  const hasPhoto = Boolean(active);
  const covered = snowLevel >= 1;
  const french = language === "fr";

  const shake = useCallback(() => {
    const now = performance.now();
    if (now - lastShake.current < 1000) return;
    lastShake.current = now;
    setSnowLevel(0);
    setIndex((current) => current + 1);
    setBurst((current) => current + 1);
    setShaking(true);
  }, []);

  useEffect(() => {
    if (!hasPhoto || shaking || covered) return;
    // Snow settles over 60 visible seconds, then waits for the next shake.
    const timer = window.setInterval(() => {
      if (!document.hidden) setSnowLevel((level) => Math.min(1, level + 1 / 240));
    }, 250);
    return () => window.clearInterval(timer);
  }, [hasPhoto, shaking, covered, burst]);

  useEffect(() => {
    if (!shaking) return;
    const timer = window.setTimeout(() => setShaking(false), 850);
    return () => window.clearTimeout(timer);
  }, [shaking, burst]);

  useEffect(() => {
    const layer = snowPhysics.current;
    if (!layer) return;
    let beta: number | null = null;
    let gamma: number | null = null;
    let screenAngle = window.screen.orientation?.angle ?? window.orientation ?? 0;
    let target = 0;
    let angle = 0;
    let frame = 0;
    let lastTime = 0;

    function animate(time: number) {
      const dt = Math.min(64, time - (lastTime || time - 16));
      lastTime = time;
      const difference = ((target - angle + 540) % 360 + 360) % 360 - 180;
      angle += reduced ? difference : difference * (1 - Math.exp(-dt / 180));
      layer!.style.setProperty("--snow-angle", `${angle}deg`);
      if (Math.abs(difference) > .05) frame = requestAnimationFrame(animate);
      else { frame = 0; lastTime = 0; }
    }

    function followGravity() {
      if (beta === null || gamma === null) return;
      const b = beta * Math.PI / 180;
      const g = gamma * Math.PI / 180;
      const a = screenAngle * Math.PI / 180;
      const x = -Math.cos(b) * Math.sin(g);
      const y = Math.sin(b);
      // A nearly flat phone has no reliable downward direction on its screen.
      if (Math.hypot(x, y) < .12) return;
      const screenX = x * Math.cos(a) + y * Math.sin(a);
      const screenY = y * Math.cos(a) - x * Math.sin(a);
      target = Math.atan2(-screenX, screenY) * 180 / Math.PI;
      if (!frame) frame = requestAnimationFrame(animate);
    }

    const orientation = (event: DeviceOrientationEvent) => {
      if (document.hidden || event.beta === null || event.gamma === null) return;
      beta = event.beta;
      gamma = event.gamma;
      followGravity();
    };
    const rotateScreen = () => {
      const next = window.screen.orientation?.angle ?? window.orientation ?? 0;
      target -= next - screenAngle;
      screenAngle = next;
      followGravity();
      if (!frame) frame = requestAnimationFrame(animate);
    };
    window.addEventListener("deviceorientation", orientation);
    window.addEventListener("orientationchange", rotateScreen);
    window.screen.orientation?.addEventListener("change", rotateScreen);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("deviceorientation", orientation);
      window.removeEventListener("orientationchange", rotateScreen);
      window.screen.orientation?.removeEventListener("change", rotateScreen);
    };
  }, [reduced]);

  useEffect(() => {
    let previous: { x: number; y: number; z: number; time: number } | null = null;
    let impulses = 0;
    const motion = (event: DeviceMotionEvent) => {
      if (document.hidden) { previous = null; impulses = 0; return; }
      const acceleration = event.acceleration ?? event.accelerationIncludingGravity;
      if (acceleration?.x == null || acceleration.y == null || acceleration.z == null) return;
      const current = { x: acceleration.x, y: acceleration.y, z: acceleration.z, time: performance.now() };
      if (previous && current.time - previous.time < 250) {
        const force = Math.hypot(current.x - previous.x, current.y - previous.y, current.z - previous.z);
        impulses = force > 13 ? impulses + 1 : Math.max(0, impulses - 1);
        if (impulses >= 2) { shake(); impulses = 0; }
      } else impulses = 0;
      previous = current;
    };
    window.addEventListener("devicemotion", motion);
    return () => window.removeEventListener("devicemotion", motion);
  }, [shake]);

  function enableMotion() {
    if (permissionRequested.current) return;
    permissionRequested.current = true;
    const sensors = [
      typeof DeviceMotionEvent !== "undefined" ? DeviceMotionEvent : null,
      typeof DeviceOrientationEvent !== "undefined" ? DeviceOrientationEvent : null,
    ];
    for (const sensor of sensors) {
      const request = (sensor as SensorAccess | null)?.requestPermission;
      if (request) void request.call(sensor).catch(() => { /* Pointer and keyboard controls remain available. */ });
    }
  }

  return <>
    <button type="button" className={`glass-ball globe-control${shaking ? " is-shaking" : ""}${reduced ? " is-reduced" : ""}`}
      aria-label={french ? "Secouer la boule pour dégager la neige et changer de photo" : "Shake the globe to clear the snow and change the photo"}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        enableMotion();
        gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0, shook: false };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const drag = gesture.current;
        if (drag.id !== event.pointerId) return;
        drag.distance += Math.hypot(event.clientX - drag.x, event.clientY - drag.y);
        drag.x = event.clientX;
        drag.y = event.clientY;
        if (drag.distance > 75 && !drag.shook) { drag.shook = true; shake(); }
      }}
      onPointerUp={(event) => {
        if (gesture.current.id === event.pointerId) gesture.current.id = -1;
      }}
      onPointerCancel={() => { gesture.current.id = -1; gesture.current.shook = false; }}
      onClick={(event) => {
        enableMotion();
        if (event.detail === 0 || !gesture.current.shook) shake();
        gesture.current.shook = false;
      }}>
      {!active && fallback}
      {photos.map((photo) => <img key={photo} src={photo} alt={photo === active ? alt : ""}
        className={`globe-photo${photo === active ? " is-active" : ""}`}
        aria-hidden={photo !== active} referrerPolicy="no-referrer" draggable={false}
        onLoad={() => setLoaded((current) => current.includes(photo) ? current : [...current, photo])}
        onError={() => setLoaded((current) => current.filter((loadedPhoto) => loadedPhoto !== photo))} />)}
      <span ref={snowPhysics} className="globe-snow-physics" aria-hidden="true">
        <span className="globe-snow-bank" style={{ height: `${snowLevel * 140}%` }}>
          <svg className="globe-snow-crest" viewBox="0 0 400 60" preserveAspectRatio="none">
            <path d="M0 31 C18 31 21 12 45 17 S76 42 101 28 S131 6 151 17 S178 35 203 23 S233 8 254 18 S281 39 308 25 S339 12 358 22 S383 35 400 20 V60 H0Z" />
          </svg>
        </span>
        <span key={burst} className={`globe-snow${burst ? " is-stirred" : ""}`} aria-hidden="true">
          {flakes.map((flake, i) => <span key={i} className="globe-flake"
            style={{
              "--flake-x": `${flake.x}%`, "--flake-y": `${flake.y}%`, "--flake-size": `${flake.size}px`,
              "--flake-duration": `${flake.duration}s`, "--flake-delay": `${-i * .73}s`,
              "--flake-drift": `${(i % 2 ? 1 : -1) * (18 + i % 30)}px`,
            } as CSSProperties}>
            {i % 4 === 0 ? "❄" : null}
          </span>)}
        </span>
      </span>
    </button>
    <span className="visually-hidden" role="status">{covered
      ? (french ? "La neige cache la photo. Secoue la boule pour la découvrir." : "Snow is hiding the photo. Shake the globe to reveal it.")
      : active && (french
      ? `Photo ${index % available.length + 1} sur ${available.length}`
      : `Photo ${index % available.length + 1} of ${available.length}`)}</span>
    <p className="globe-hint">{covered
      ? (french ? "Tout est enneigé… Secoue la boule !" : "Snowed in… Shake the globe!")
      : (french ? "La neige s’accumule… Secoue pour découvrir la suite" : "Snow is settling… Shake to reveal the next photo")}</p>
  </>;
}
