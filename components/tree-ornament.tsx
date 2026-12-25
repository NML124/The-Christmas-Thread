"use client";

import { useRef, type CSSProperties, type PointerEvent } from "react";
import gsap from "gsap";

interface Props {
  style: CSSProperties;
  label: string;
  tree: { current: HTMLDivElement | null };
  reduced: boolean;
  onHang: (target: Element) => void;
}

export default function TreeOrnament({ style, label, tree, reduced, onHang }: Props) {
  const gesture = useRef<{ pointer: number; x: number; y: number; moved: boolean } | null>(null);
  const ignoreClick = useRef(false);

  function overTree(event: PointerEvent<HTMLButtonElement>) {
    const target = tree.current;
    if (!target) return false;
    const bounds = target.getBoundingClientRect();
    const y = (event.clientY - bounds.top) / bounds.height;
    const x = Math.abs((event.clientX - bounds.left) / bounds.width - 0.5);
    return y >= -0.045 && y <= 1 && x < .29 + y * .27;
  }

  function cancel(event: PointerEvent<HTMLButtonElement>) {
    gesture.current = null;
    tree.current?.removeAttribute("data-over");
    event.currentTarget.removeAttribute("data-dragging");
    gsap.to(event.currentTarget, { x: 0, y: 0, duration: reduced ? 0 : .28, ease: "power2.out", overwrite: true });
  }

  return (
    <button type="button" className="object-button ornament" style={style} aria-label={label}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0 || gesture.current) return;
        ignoreClick.current = false;
        gesture.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
        gsap.killTweensOf(event.currentTarget);
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const drag = gesture.current;
        if (!drag || drag.pointer !== event.pointerId) return;
        const x = event.clientX - drag.x;
        const y = event.clientY - drag.y;
        if (!drag.moved && Math.hypot(x, y) < 7) return;
        drag.moved = true;
        event.currentTarget.setAttribute("data-dragging", "");
        tree.current?.toggleAttribute("data-over", overTree(event));
        gsap.set(event.currentTarget, { x, y });
      }}
      onPointerUp={(event) => {
        const drag = gesture.current;
        if (!drag || drag.pointer !== event.pointerId) return;
        if (drag.moved) {
          ignoreClick.current = true;
          if (overTree(event) && tree.current) onHang(event.currentTarget);
        }
        cancel(event);
      }}
      onPointerCancel={(event) => {
        if (gesture.current?.pointer !== event.pointerId) return;
        ignoreClick.current = true;
        cancel(event);
      }}
      onLostPointerCapture={(event) => {
        if (gesture.current?.pointer === event.pointerId) cancel(event);
      }}
      onClick={(event) => {
        if (!ignoreClick.current || event.detail === 0) onHang(event.currentTarget);
        ignoreClick.current = false;
      }}>
      <span />
    </button>
  );
}
