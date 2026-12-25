"use client";

import { useId, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { treeGround, treeOutline, treePot } from "@/lib/tree-art";

const ornamentPoints = [
  [305, 143], [275, 181], [323, 197], [245, 221], [302, 238], [375, 245], [259, 273], [340, 283],
  [223, 314], [294, 326], [387, 311], [408, 349], [204, 360], [263, 365], [356, 374], [322, 403],
  [165, 423], [244, 433], [379, 423], [457, 429], [209, 466], [304, 464], [423, 461],
];
const colors = ["#edf6dc", "#bde6c7", "#d7aec1", "#7fae97", "#e6f2df"];

export default function PreludeTree({ active, reduced }: { active: boolean; reduced: boolean }) {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const outline = useRef<SVGPathElement>(null);
  const ground = useRef<SVGPathElement>(null);
  const pot = useRef<SVGPathElement>(null);
  const tip = useRef<SVGGElement>(null);
  const dust = useRef<SVGGElement>(null);

  useLayoutEffect(() => {
    const branch = outline.current;
    const base = ground.current;
    const trunk = pot.current;
    const light = tip.current;
    const pool = Array.from(dust.current?.children ?? []);
    const strokes = {
      outline: Array.from(svg.current?.querySelectorAll<SVGPathElement>(".tree-stroke--outline") ?? []),
      base: Array.from(svg.current?.querySelectorAll<SVGPathElement>(".tree-stroke--base") ?? []),
      pot: Array.from(svg.current?.querySelectorAll<SVGPathElement>(".tree-stroke--pot") ?? []),
    };
    if (!branch || !base || !trunk || !light || !active || reduced) return;

    const context = gsap.context(() => {
      const move = { distance: 0 };
      const branchLength = branch.getTotalLength();
      const floorLength = base.getTotalLength();
      const floorStart = branchLength + floorLength;
      const total = floorStart + trunk.getTotalLength();
      let lastDistance = -30;
      let nextSpark = 0;

      function emit(x: number, y: number) {
        const spark = pool[nextSpark++ % pool.length];
        const angle = Math.random() * Math.PI * 2;
        const spread = 13 + Math.random() * 35;
        gsap.killTweensOf(spark);
        gsap.fromTo(spark, {
          x, y, opacity: .65 + Math.random() * .35, scale: .55 + Math.random() * .8,
        }, {
          x: x + Math.cos(angle) * spread,
          y: y + Math.sin(angle) * spread + 14,
          scale: .1, opacity: 0, duration: .55 + Math.random() * .82, ease: "power2.out", overwrite: true,
        });
      }

      function paint() {
        const distance = move.distance;
        const route = distance < branchLength ? branch! : distance < floorStart ? base! : trunk!;
        const along = distance < branchLength ? distance : distance < floorStart ? distance - branchLength : distance - floorStart;
        const point = route.getPointAtLength(along);
        light!.setAttribute("transform", `translate(${point.x} ${point.y})`);
        strokes.outline.forEach((path) => { path.style.strokeDashoffset = String(Math.max(0, branchLength - distance)); });
        strokes.base.forEach((path) => { path.style.strokeDashoffset = String(floorLength - Math.max(0, Math.min(floorLength, distance - branchLength))); });
        strokes.pot.forEach((path) => { path.style.strokeDashoffset = String(Math.max(0, total - Math.max(distance, floorStart))); });
        if (distance - lastDistance >= 12) {
          emit(point.x, point.y);
          emit(point.x, point.y);
          lastDistance = distance;
        }
      }

      gsap.set(".tree-stroke--outline", { strokeDasharray: branchLength });
      gsap.set(".tree-stroke--base", { strokeDasharray: floorLength });
      gsap.set(".tree-stroke--pot", { strokeDasharray: total - floorStart });
      paint();
      const drawing = gsap.timeline({ repeat: -1, repeatDelay: 1.2 });
      drawing
        .set(move, { distance: 0 })
        .call(() => { lastDistance = -40; paint(); })
        .set(".tree-drawing", { opacity: 1 })
        .set(".tree-crown, .tree-ornament", { opacity: 0, scale: .7, transformOrigin: "center center" })
        .set(light, { opacity: 1 })
        .to(move, { distance: total, ease: "none", duration: 5.35, onUpdate: paint }, 0)
        .to(".tree-crown", { opacity: 1, scale: 1, duration: .78, ease: "back.out(2.6)" }, 1.78)
        .to(".tree-ornament", { opacity: 1, scale: 1, duration: .53, stagger: .061, ease: "power2.out" }, 1.88)
        .to(light, { opacity: 0, duration: .38 }, 5.31)
        .to(".tree-drawing", { opacity: .28, duration: .9, ease: "sine.inOut" }, 10.5);
    }, svg);
    return () => {
      context.revert();
      gsap.killTweensOf(pool);
      pool.forEach((spark) => spark.removeAttribute("style"));
      Object.values(strokes).flat().forEach((path) => path.style.removeProperty("stroke-dashoffset"));
    };
  }, [active, reduced]);

  return <div className={`prelude-art${active ? "" : " prelude-art--dormant"}`} aria-hidden="true">
    <svg ref={svg} className="prelude-tree" width="620" height="630" viewBox="0 0 620 630" fill="none">
      <defs>
        <linearGradient id={id + "-edge"} x1="117" y1="465" x2="496" y2="218" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8bc4a8" />
          <stop offset=".49" stopColor="#f0f5da" />
          <stop offset="1" stopColor="#a8ccba" />
        </linearGradient>
        <radialGradient id={id + "-halo"}>
          <stop stopColor="#bbe7c2" stopOpacity=".74" />
          <stop offset="1" stopColor="#bbe7c2" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className="tree-ground-guide" cx="310" cy="511" rx="243" ry="52" />
      <path className="prelude-skeleton" d={treeOutline} />
      <path className="prelude-skeleton" d={treeGround} />
      <g className="tree-drawing">
        <path ref={outline} className="tree-stroke--outline tree-stroke-glow" d={treeOutline} />
        <path className="tree-stroke--outline tree-stroke-edge" d={treeOutline} stroke={`url(#${id}-edge)`} />
        <path className="tree-stroke--outline tree-stroke-core" d={treeOutline} />
        <path ref={ground} className="tree-stroke--base tree-stroke-glow" d={treeGround} />
        <path className="tree-stroke--base tree-stroke-edge" d={treeGround} stroke={`url(#${id}-edge)`} />
        <path ref={pot} className="tree-stroke--pot tree-stroke-edge" d={treePot} stroke="#b7c9b5" />
        {ornamentPoints.map(([x, y], index) => <g key={x} transform={`translate(${x} ${y})`}>
          <g className="tree-ornament">
            <circle r={index % 4 === 0 ? 3.1 : 1.65} fill={colors[index % colors.length]}
              style={{ animationDelay: `${-index * .44}s` }} />
          </g>
        </g>)}
        <g transform="translate(304 83)">
          <g className="tree-crown">
            <circle r="48" fill={`url(#${id}-halo)`} opacity=".4" />
            <path d="M0-23 5-6 21 0 5 5 0 23-5 5-21 0-5-6Z" fill="#ecf5d6" />
            <path d="M-10-10 10 10m0-20-20 20" stroke="#ecf5d6" strokeOpacity=".7" />
          </g>
        </g>
      </g>
      <g ref={dust}>
        {Array.from({ length: 110 }, (_, i) => i % 3 === 0
          ? <path key={i} d="M0-3 1-1 3 0 1 1 0 3-1 1-3 0-1-1Z" fill={colors[i % colors.length]} opacity="0" />
          : <circle key={i} r={i % 2 + .55} fill={colors[i % colors.length]} opacity="0" />)}
      </g>
      <g ref={tip} opacity="0">
        <circle r="34" fill={`url(#${id}-halo)`} />
        <path d="M-10 0H10M0-10V10" stroke="#e8ffd8" />
        <circle r="3.4" fill="#fbffed" />
      </g>
    </svg>
  </div>;
}
