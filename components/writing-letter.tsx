"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { Sparkle } from "lucide-react";

function Ink({ text }: { text: string }) {
  return <>
    <span className="visually-hidden">{text}</span>
    <span aria-hidden="true">{text.split(/(\s+)/).map((word, index) =>
      /^\s+$/.test(word) ? word : <span key={index} className="ink-word">
        {Array.from(word).map((letter, position) => <span key={position} className="ink-letter">{letter}</span>)}
      </span>
    )}</span>
  </>;
}

interface Props {
  paragraphs: string[];
  signature: string;
  sender: string;
  reduced: boolean;
  title: string;
  finish: string;
  showAll: string;
  onFinish: () => void;
}

export default function WritingLetter({ paragraphs, signature, sender, reduced, title, finish, showAll, onFinish }: Props) {
  const paper = useRef<HTMLElement>(null);
  const animation = useRef<gsap.core.Timeline | null>(null);
  const [complete, setComplete] = useState(reduced);

  useLayoutEffect(() => {
    const sheet = paper.current;
    if (!sheet) return;
    sheet.focus({ preventScroll: true });
    if (reduced) {
      setComplete(true);
      return;
    }

    const context = gsap.context(() => {
      const glyphs = Array.from(sheet.querySelectorAll<HTMLElement>(".ink-letter"));
      const timeline = gsap.timeline({ onComplete: () => setComplete(true) });
      animation.current = timeline;
      gsap.set(glyphs, { opacity: 0 });
      timeline.from(sheet, { clipPath: "inset(42% 1% 42% 1%)", opacity: 0, y: 25, duration: .64, ease: "power3.out",
        clearProps: "clipPath,opacity,transform" }, 0);
      // Keep even a long personalized letter within a short reveal.
      const step = Math.min(.012, 5 / Math.max(glyphs.length, 1));
      timeline.to(glyphs, { opacity: 1, duration: .12, stagger: step, ease: "none" }, .35);
    }, sheet);
    return () => { animation.current = null; context.revert(); };
  }, [reduced]);

  function glyph(text: string): ReactNode {
    return complete ? text : <Ink text={text} />;
  }

  return <div className="read-overlay">
    <article className="letter-paper" ref={paper} tabIndex={-1} aria-label={title}>
      <div className="letter-tools">
        <Sparkle className="letter-emblem" size={21} aria-hidden="true" />
        {!complete && <button type="button" className="letter-show" onClick={() => animation.current?.progress(1)}>{showAll}</button>}
      </div>
      <div className="letter-message">
        {paragraphs.map((line, index) => <p key={index}>{glyph(line)}</p>)}
        <p>{glyph(signature + ",")}<br /><em>{glyph(sender)}</em></p>
      </div>
      <button type="button" className="letter-finish" onClick={onFinish} disabled={!complete}><Sparkle size={20} aria-hidden="true" />{finish}</button>
    </article>
  </div>;
}
