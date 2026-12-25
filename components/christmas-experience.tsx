"use client";

import dynamic from "next/dynamic";
import {
  ArrowRight, AudioLines, RotateCcw, VolumeX,
} from "lucide-react";
import gsap from "gsap";
import {
  useEffect, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties, type PointerEvent as ReactPointerEvent,
} from "react";
import { art, artwork, storyCopy, type ChristmasConfig } from "@/lib/christmas";
import { ExperienceAudio, type Cue } from "@/lib/experience-audio";
import StageEffects, { type MotionPoint, type SparkEvent } from "./stage-effects";
import NameConstellation, { type SkyPoint } from "./name-constellation";
import StoryCamera, { cameraShots } from "./story-camera";
import TreeOrnament from "./tree-ornament";
import WritingLetter from "./writing-letter";
import GlobePhotos from "./globe-photos";

const SceneWorld = dynamic(() => import("./scene-world"), { ssr: false });

const center = { x: 0, y: 0, active: false, tiltX: 0, tiltY: 0 };

function NorthStar({ className, size = 22 }: { className?: string; size?: number }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path d="M16 0.8c1.4 10.9 3.7 13.2 14.8 15.2C19.7 18 17.4 20.3 16 31.2 14.5 20.3 12.2 18 1.2 16 12.2 14 14.5 11.7 16 .8Z" fill="currentColor" />
    <path d="m7 7 18 18M25 7 7 25" stroke="currentColor" strokeWidth=".65" opacity=".67" />
  </svg>;
}

function Constellation({ name }: { name: string }) {
  return <div className="constellation" aria-label={name}>
    <svg viewBox="0 0 160 100" aria-hidden="true">
      <path d="M9 55 35 14l35 24L91 9l24 48 34-21-19 52-38-8-31 12-25-32Z" />
      {[[9,55],[35,14],[70,38],[91,9],[115,57],[149,36],[130,88],[92,80],[61,92],[36,60]].map(([x,y], i) =>
        <circle key={i} cx={x} cy={y} r={i % 3 ? 1.6 : 2.5} />)}
    </svg>
    <span>{name}</span>
  </div>;
}

function imageInitials(name: string) {
  return name.trim().split(/[\s-]+/).filter(Boolean).slice(0, 2).map((part) => Array.from(part)[0]?.toLocaleUpperCase()).join("");
}

function ReadingWords({ text }: { text: string }) {
  return <span aria-hidden="true">{text.split(/\s+/).map((word, index) =>
    <span key={index}><span className="reading-word">{word}</span>{" "}</span>
  )}</span>;
}

export default function ChristmasExperience({ config }: { config: ChristmasConfig }) {
  const copy = useMemo(() => storyCopy(config), [config]);
  const name = config.recipientName;
  const initials = imageInitials(name);
  const signature = copy.signatures[config.relationshipType];
  const theme = {
    "--night": config.theme.night, "--gold": config.theme.gold, "--ivory": config.theme.ivory,
    "--burgundy": config.theme.burgundy, "--fir": config.theme.fir,
  } as CSSProperties;
  const audioAvailable = Boolean(config.backgroundMusic || config.soundEffects || config.finalAudio);
  const [scene, setScene] = useState(0);
  const [traveling, setTraveling] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [low, setLow] = useState(false);
  const [muted, setMuted] = useState(false);
  const [lanterns, setLanterns] = useState<number[]>([]);
  const [placed, setPlaced] = useState<number[]>([]);
  const [crowned, setCrowned] = useState(false);
  const [wish, setWish] = useState("");
  const [caughtAt, setCaughtAt] = useState<SkyPoint | null>(null);
  const [giftRead, setGiftRead] = useState(false);
  const giftReady = giftRead || reduced;
  const [firstGiftOpening, setFirstGiftOpening] = useState(false);
  const [giftOpening, setGiftOpening] = useState(false);
  const [unboxed, setUnboxed] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const photos = useMemo(() => [...new Set(config.recipientPhotos?.length
    ? config.recipientPhotos : config.recipientPhoto ? [config.recipientPhoto] : [])],
  [config.recipientPhotos, config.recipientPhoto]);

  const cameraTrack = useRef<HTMLDivElement>(null);
  const cameraLens = useRef<HTMLDivElement>(null);
  const treeTarget = useRef<HTMLDivElement>(null);
  const arrival = useRef({ x: 0, y: 0, duration: 0 });
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const transition = useRef<gsap.core.Timeline | null>(null);
  const reading = useRef<gsap.core.Timeline | null>(null);
  const pointer = useRef<MotionPoint>({ ...center });
  const events = useRef<SparkEvent[]>([]);
  const audio = useRef<ExperienceAudio | null>(null);
  const noAuto = useRef(false);
  const navigation = useRef(false);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sceneIndex = useRef(scene);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(motion.matches);
    update();
    motion.addEventListener("change", update);
    const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    setLow(Boolean(device.connection?.saveData || (device.deviceMemory && device.deviceMemory <= 4) || navigator.hardwareConcurrency <= 4));
    audio.current = new ExperienceAudio(config.backgroundMusic, config.soundEffects, config.finalAudio);
    if (!noAuto.current) void audio.current.enable(true);
    return () => {
      motion.removeEventListener("change", update);
      audio.current?.dispose();
      transition.current?.kill();
      if (pending.current) clearTimeout(pending.current);
    };
  }, [config.backgroundMusic, config.soundEffects, config.finalAudio]);

  useEffect(() => {
    const upcoming = scene + 1;
    if (upcoming >= 7 || art[upcoming] === art[scene]) return;
    const preload = window.setTimeout(() => {
      const image = new Image();
      image.src = artwork(upcoming, window.innerWidth < 760 || low);
      if (upcoming === 1 || upcoming === 4) void import("./scene-world");
    }, 420);
    return () => window.clearTimeout(preload);
  }, [scene, low]);

  useEffect(() => {
    let neutralBeta: number | null = null;
    let neutralGamma: number | null = null;
    let screenAngle = window.screen.orientation?.angle ?? 0;
    const reset = () => {
      neutralBeta = neutralGamma = null;
      screenAngle = window.screen.orientation?.angle ?? 0;
      pointer.current.tiltX = pointer.current.tiltY = 0;
    };
    const tilt = (event: DeviceOrientationEvent) => {
      if (event.gamma === null || event.beta === null) return;
      neutralBeta ??= event.beta;
      neutralGamma ??= event.gamma;
      const angle = screenAngle * Math.PI / 180;
      const x = event.gamma - neutralGamma;
      const y = ((event.beta - neutralBeta + 540) % 360) - 180;
      pointer.current.tiltX = Math.min(1, Math.max(-1, (x * Math.cos(angle) + y * Math.sin(angle)) / 30));
      pointer.current.tiltY = Math.min(1, Math.max(-1, (y * Math.cos(angle) - x * Math.sin(angle)) / 40));
    };
    if (!reduced) {
      window.addEventListener("deviceorientation", tilt);
      window.addEventListener("orientationchange", reset);
    } else reset();
    return () => {
      window.removeEventListener("deviceorientation", tilt);
      window.removeEventListener("orientationchange", reset);
    };
  }, [reduced]);

  useLayoutEffect(() => {
    const layer = panel.current;
    if (!layer) return;
    const context = gsap.context(() => {
      if (reduced || !scene) return;
      const movement = arrival.current;
      if (movement.duration) gsap.from(layer, {
        xPercent: movement.x * 14, yPercent: movement.y * 13, scale: 1.045, opacity: 0,
        duration: movement.duration, ease: "power2.out", clearProps: "opacity,transform",
      });
    }, layer);
    if (scene > 0) heading.current?.focus({ preventScroll: true });
    return () => context.revert();
  }, [scene, reduced]);

  useEffect(() => {
    if (reduced && navigation.current) transition.current?.progress(1);
  }, [reduced]);

  useLayoutEffect(() => {
    if (scene === 3 && caughtAt) heading.current?.focus({ preventScroll: true });
  }, [scene, caughtAt]);

  useLayoutEffect(() => {
    if (scene !== 1 || giftRead || !panel.current) return;
    if (reduced) {
      setGiftRead(true);
      return;
    }
    const words = Array.from(panel.current.querySelectorAll<HTMLElement>(".reading-word"));
    const context = gsap.context(() => {
      gsap.set(words, { opacity: 0 });
      const sequence = gsap.timeline({ onComplete: () => setGiftRead(true) });
      reading.current = sequence;
      let beat = 0.62;
      for (const word of words) {
        sequence.to(word, { opacity: 1, duration: 0.25, ease: "power1.out" }, beat);
        beat += /[,;]$/.test(word.textContent || "") ? 0.41 :
          /[.!?…]$/.test(word.textContent || "") ? 0.65 : 0.23;
      }
    }, panel);
    return () => { reading.current = null; context.revert(); };
  }, [scene, reduced, giftRead]);

  useLayoutEffect(() => {
    if (scene !== 7 || !panel.current) return;
    if (reduced) {
      audio.current?.finaleReady();
      return;
    }
    const context = gsap.context(() => {
      const words = Array.from(panel.current!.querySelectorAll<HTMLElement>(".finale-reading .reading-word"));
      gsap.set(words, { opacity: 0 });
      const sequence = gsap.timeline({ delay: arrival.current.duration + .3, onComplete: () => audio.current?.finaleReady() });
      let beat = 0;
      for (const word of words) {
        sequence.to(word, { opacity: 1, duration: .65, ease: "power1.out" }, beat);
        beat += /[.!?…]$/.test(word.textContent || "") ? 1 : .34;
      }
      sequence.from(".finale-actions", { opacity: 0, y: 8, duration: .55, clearProps: "opacity,transform" }, beat);
    }, panel);
    return () => context.revert();
  }, [scene, reduced]);

  function addSpark(variant: SparkEvent["variant"], target?: Element) {
    const rect = target?.getBoundingClientRect();
    const mobile = window.innerWidth < 760;
    events.current.push({
      x: rect ? rect.left + rect.width / 2 : window.innerWidth * (mobile ? 0.5 : 0.73),
      y: rect ? rect.top + rect.height / 2 : window.innerHeight * 0.52,
      variant,
    });
  }

  function feedback(cue: Cue) {
    audio.current?.cue(cue);
    if (!reduced && typeof navigator.vibrate === "function") navigator.vibrate(13);
  }

  function after(delay: number, action: () => void) {
    if (pending.current) clearTimeout(pending.current);
    pending.current = setTimeout(() => {
      pending.current = null;
      action();
    }, reduced ? Math.min(delay, 180) : delay);
  }

  function enter(next: number, instant = false) {
    const from = sceneIndex.current;
    if (navigation.current || next === from) return;
    navigation.current = true;
    if (pending.current) {
      clearTimeout(pending.current);
      pending.current = null;
    }
    const target = cameraShots[next];
    const previous = cameraShots[from];
    const xPercent = -target.x * 100;
    const yPercent = -target.y * 100;
    const commit = () => {
      if (next === 0) {
        setLanterns([]); setPlaced([]); setWish(""); setCaughtAt(null); setGiftRead(false);
        setCrowned(false); setFirstGiftOpening(false); setGiftOpening(false); setUnboxed(false); setLetterOpen(false);
      }
      setScene(next);
      sceneIndex.current = next;
      audio.current?.scene(next);
    };
    const finish = () => {
      navigation.current = false;
      setTraveling(false);
    };
    const sameView = target.x === previous.x && target.y === previous.y && target.zoom === previous.zoom;
    if (sameView || instant || reduced || !cameraTrack.current || !cameraLens.current) {
      arrival.current = { x: 0, y: 0, duration: 0 };
      if (cameraTrack.current) gsap.set(cameraTrack.current, { xPercent, yPercent });
      if (cameraLens.current) gsap.set(cameraLens.current, { scale: target.zoom, rotation: 0 });
      commit();
      finish();
      return;
    }

    const x = target.x - previous.x;
    const y = target.y - previous.y;
    const samePlace = Math.hypot(x, y) < .2;
    const duration = samePlace ? .94 : 1.68;
    const direction = { x: Math.sign(x), y: Math.sign(y) };
    arrival.current = { ...direction, duration: duration * .39 };
    setTraveling(true);

    const movement = gsap.timeline({ onComplete: finish });
    transition.current = movement;
    if (panel.current) movement.to(panel.current, {
      xPercent: -direction.x * 25, yPercent: -direction.y * 22,
      scale: samePlace ? 1.1 : 1.035, opacity: 0, duration: duration * .49, ease: "power2.in",
    }, 0);
    movement
      .to(cameraTrack.current, { xPercent, yPercent, duration, ease: "power2.inOut" }, 0)
      .to(cameraLens.current, {
        scale: samePlace ? target.zoom : 1.16, rotation: samePlace ? 0 : direction.y * 1.6 - direction.x * .8,
        duration: duration * .51, ease: "power2.inOut",
      }, 0)
      .call(commit, [], duration * .59)
      .to(cameraLens.current, { scale: target.zoom, rotation: 0, duration: duration * .49, ease: "power2.out" }, duration * .51);
  }

  function toggleSound() {
    const on = muted;
    noAuto.current = true;
    setMuted(!on);
    void audio.current?.enable(on);
  }

  function start() {
    if (audioAvailable && !noAuto.current) {
      setMuted(false);
      void audio.current?.enable(true);
    }
    if (window.matchMedia("(pointer: coarse)").matches && !reduced) {
      const orientation = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };
      void orientation?.requestPermission?.().catch(() => undefined);
    }
    enter(1);
  }

  function openFirstGift(target: Element) {
    if (navigation.current || !giftReady || firstGiftOpening) return;
    setFirstGiftOpening(true);
    addSpark("burst", target);
    after(1050, () => enter(2));
  }

  function light(index: number, target: Element) {
    if (navigation.current || lanterns.includes(index)) return;
    const next = [...lanterns, index];
    setLanterns(next);
    setWish(copy.lanterns[index] + ".");
    feedback("lantern");
    addSpark("burst", target);
  }

  function catchStar(target: Element) {
    if (navigation.current || caughtAt) return;
    const star = target.querySelector("svg") ?? target;
    const bounds = star.getBoundingClientRect();
    setCaughtAt({ x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 });
    feedback("star");
    addSpark("burst", star);
  }

  function decorate(index: number, target: Element) {
    if (navigation.current || placed.includes(index)) return;
    const next = [...placed, index];
    setPlaced(next);
    setWish(config.wishes[index].text[config.language]);
    feedback("ornament");
    addSpark("burst", target);
    if (next.length === config.wishes.length) {
      setCrowned(true);
      addSpark("spiral");
    }
  }

  function giftOpen(target: Element) {
    if (navigation.current || giftOpening || unboxed) return;
    setGiftOpening(true);
    addSpark("burst", target);
    after(960, () => setUnboxed(true));
  }

  function openLetter(target: Element) {
    if (navigation.current || letterOpen) return;
    setLetterOpen(true);
    addSpark("paper", target);
  }

  function endLetter() {
    addSpark("paper");
    enter(7);
  }

  function track(event: ReactPointerEvent<HTMLElement>) {
    pointer.current.x = event.clientX;
    pointer.current.y = event.clientY;
    pointer.current.active = true;
  }

  const stage = scene === 1 ? copy.gift : scene === 2 ? copy.village : scene === 3 ? (caughtAt ? copy.skyAfter : copy.sky) :
    scene === 4 ? copy.tree : scene === 5 ? copy.giftAgain : copy.chapters[scene];
  const message = config.personalMessage ? config.personalMessage.split(/\n\s*\n/) : copy.message;
  const lanternPositions = [{ x: 21, y: 66 }, { x: 52, y: 51 }, { x: 82, y: 57 }];

  return (
    <main className={`experience scene-${scene}${caughtAt && scene === 3 ? " has-constellation" : ""}${reduced ? " motion-reduced" : ""}${traveling ? " traveling" : ""}${letterOpen && scene === 6 ? " reading" : ""}`}
      style={theme} onPointerMove={track} onPointerLeave={() => { pointer.current.active = false; }}
      onPointerDown={(event) => {
        track(event);
        pointer.current.downAt = performance.now();
        pointer.current.downX = event.clientX;
        pointer.current.downY = event.clientY;
      }}
      onPointerUp={(event) => { if (event.pointerType === "touch") pointer.current.active = false; }}>
      <StoryCamera track={cameraTrack} lens={cameraLens} scene={scene} lit={lanterns} reduced={reduced} low={low} />
      <div className="backdrop-shade" aria-hidden="true" />
      <StageEffects scene={scene} reduced={reduced} low={low} gold={config.theme.gold}
        pointer={pointer} events={events} />

      <header className="topbar">
        <div className="top-actions">
          {audioAvailable && <button type="button" className="sound-control" onClick={toggleSound} aria-pressed={!muted} aria-label={muted ? copy.soundOff : copy.soundOn}>
            {muted ? <VolumeX size={15} /> : <AudioLines size={15} />}<span>{muted ? copy.soundOff : copy.soundOn}</span>
          </button>}
        </div>
      </header>

      <div ref={panel} className="scene-panel" key={scene} aria-busy={traveling}>
        {scene === 0 ? <>
          <div className="hero-copy">
            <h1 className="hero-title">{config.language === "fr" ? <>Joyeux<br /> <em>Noël.</em></> : <>Merry<br /> <em>Christmas.</em></>}</h1>
            <button type="button" className="story-button start-button" onClick={start}>
              {copy.start}<ArrowRight size={17} strokeWidth={1.35} />
            </button>
          </div>
        </> : scene === 7 ? <>
          <div className="chapter-copy finale-copy">
            <h1 ref={heading} tabIndex={-1} className="finale-title finale-reading" aria-label={copy.finaleWish}><ReadingWords text={copy.finaleWish} /></h1>
            <p className="finale-message finale-reading"><span className="visually-hidden">{config.finalMessage || copy.final}</span><ReadingWords text={config.finalMessage || copy.final} /></p>
            <p className="finale-signature finale-reading"><span className="visually-hidden">{signature}, {config.senderName}.</span><ReadingWords text={signature + ","} /> <em><ReadingWords text={config.senderName + "."} /></em></p>
            <div className="finale-actions">
              <button className="gold-button" type="button" onClick={() => enter(0)}><RotateCcw size={15} />{copy.replay}</button>
            </div>
          </div>
        </> : <>
          <div className="chapter-copy">
            <h1 ref={heading} tabIndex={-1} aria-label={scene === 1 ? stage : undefined}>
              {scene === 1 ? <ReadingWords text={stage} /> : stage}
            </h1>
            {scene === 1 && <>
              <p className="chapter-accent gift-postscript"><span className="visually-hidden">{copy.yes}</span><ReadingWords text={copy.yes} /></p>
              {!giftReady && !traveling && <button type="button" className="show-text" onClick={() => reading.current?.progress(1)}>{copy.showText}</button>}
            </>}
            {(scene === 2 || scene === 4) && <p className="chapter-accent wish-copy" aria-live="polite">{wish}</p>}
            {scene === 2 && lanterns.length === 3 &&
              <button type="button" className="story-button" onClick={() => { setWish(""); enter(3); }}>{copy.continueSky}<ArrowRight size={16} /></button>}
            {scene === 3 && caughtAt &&
              <button type="button" className="story-button" onClick={() => enter(4)}>{copy.continueTree}<ArrowRight size={16} /></button>}
            {scene === 4 && crowned &&
              <button type="button" className="story-button" onClick={() => { setWish(""); enter(5); }}>{copy.continueGift}<ArrowRight size={16} /></button>}
            {scene === 5 && unboxed && <>
              <p className="chapter-accent" role="status">{copy.portrait}</p>
              <button type="button" className="gold-button" onClick={() => enter(6)}>{copy.discoverLetter}<ArrowRight size={16} /></button>
            </>}
            {scene === 6 && <p className="chapter-accent">{copy.letterHint}</p>}
          </div>

          {scene === 1 && <div className="scene-prop interactive-space gift-space">
            <SceneWorld kind="gift" opened={firstGiftOpening} ornaments={config.wishes} placed={[]} crowned={false} reduced={reduced} low={low} pointer={pointer} tone={config.theme} />
            <span className="prop-shadow" aria-hidden="true" />
            <button type="button" className="gift-hit-area" aria-label={copy.openGift} disabled={!giftReady || firstGiftOpening}
              onClick={(event) => openFirstGift(event.currentTarget)} />
            {giftReady && !firstGiftOpening && <p className="gesture-hint">{copy.giftClick}</p>}
          </div>}

          {scene === 2 && <div className="scene-prop interactive-space village-space">
            {copy.lanterns.map((word, index) => <div key={word} className={`lantern-position lantern-${index}${lanterns.includes(index) ? " is-lit" : ""}`}
              style={{ left: `${lanternPositions[index].x}%`, top: `${lanternPositions[index].y}%` }}>
              <span className="lantern-bloom" aria-hidden="true" />
              <button type="button" className="object-button lantern" aria-label={`${copy.light} · ${word}`} aria-pressed={lanterns.includes(index)}
                onClick={(event) => light(index, event.currentTarget)}>
                <svg viewBox="0 0 54 65" width="41" height="50" fill="none" aria-hidden="true">
                  <path d="M27 2v7m-6 0h12l13 11v5H8v-5Zm-9 16h30l-3 27H15Zm0 27h34v7H10Z" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M27 32c5 6 8 13 0 17-7-4-5-10 0-17Z" fill="currentColor" />
                </svg>
              </button>
              {lanterns.includes(index) && <span className="lantern-word">{word}</span>}
            </div>)}
            {lanterns.length < 3 && <p className="gesture-hint">{copy.lanternHint}<span>{lanterns.length} / 3</span></p>}
          </div>}

          {scene === 3 && <div className="scene-prop interactive-space sky-space">
            {!caughtAt ? <>
              <button type="button" className="object-button catch-star" aria-label={copy.catch} onClick={(event) => catchStar(event.currentTarget)}>
                <span className="star-body" aria-hidden="true"><NorthStar size={10} /></span>
              </button>
              <p className="gesture-hint">{copy.catch}</p>
            </> : <NameConstellation name={name} origin={caughtAt} reduced={reduced} low={low}
              pointer={pointer} label={copy.constellationName} />}
          </div>}

          {scene === 4 && <div className="scene-prop interactive-space tree-space">
            <SceneWorld kind="tree" opened={false} ornaments={config.wishes} placed={placed} crowned={crowned} reduced={reduced} low={low} pointer={pointer} tone={config.theme} />
            <div className="tree-drop-target" ref={treeTarget} aria-hidden="true" />
            <span className="prop-shadow" aria-hidden="true" />
            {config.wishes.map((item, index) => !placed.includes(index) && <TreeOrnament key={item.label.fr}
              tree={treeTarget} reduced={reduced} style={{
                "--ornament": item.color,
                left: `${index % 2 ? 81 : 18}%`,
                top: `${22 + Math.floor(index / 2) * (47 / Math.max(1, Math.ceil(config.wishes.length / 2) - 1)) + (index % 2 ? 8 : 0)}%`,
              } as CSSProperties}
              label={`${copy.hang} · ${item.label[config.language]}`}
              onHang={(target) => decorate(index, target)} />)}
            {!crowned && <p className="gesture-hint">{copy.treeHint}</p>}
          </div>}

          {scene === 5 && <div className={`scene-prop interactive-space portrait-space${unboxed ? " is-unboxed" : ""}`}>
            {!unboxed && <>
              <SceneWorld kind="gift" opened={giftOpening} ornaments={config.wishes} placed={[]} crowned={false} reduced={reduced} low={low} pointer={pointer} tone={config.theme} />
              {!giftOpening && <button className="gift-hit-area" type="button" aria-label={copy.openGift}
                onClick={(event) => giftOpen(event.currentTarget)} />}
              {!giftOpening && <p className="gesture-hint">{copy.giftClick}</p>}
            </>}
            {unboxed && <>
              <div className="memory-globe">
                <GlobePhotos key={JSON.stringify(photos)} photos={photos} alt={copy.photo}
                  reduced={reduced} language={config.language} fallback={<Constellation name={initials} />} />
                <div className="glass-base" />
              </div>
              {!!config.memories.length && <div className="memories">
                {config.memories.map((memory, index) => <img key={memory.src} src={memory.src} alt={memory.alt[config.language]}
                  style={{ "--memory-index": index } as CSSProperties} loading="lazy" />)}
              </div>}
            </>}
          </div>}

          {scene === 6 && (!letterOpen ? <div className="scene-prop interactive-space envelope-space">
            <div className="envelope">
              <div className="envelope-flap" />
              <span className="envelope-corner"><NorthStar size={22} /></span>
              <button type="button" className="object-button wax-seal" aria-label={copy.breakSeal} onClick={(event) => openLetter(event.currentTarget)}>{initials}</button>
            </div>
            <p className="gesture-hint">{copy.breakSeal}</p>
          </div> : <WritingLetter paragraphs={message} signature={signature} sender={config.senderName} reduced={reduced}
            title={copy.chapters[6]} finish={copy.read} showAll={copy.showText} onFinish={endLetter} />)}
        </>}
      </div>
    </main>
  );
}
