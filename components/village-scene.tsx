import type { CSSProperties } from "react";
import { artwork } from "@/lib/christmas";

const areas = [
  { x: 47, y: 79 },
  { x: 67, y: 68 },
  { x: 90, y: 65 },
];

const chimneys = [
  { x: 38.4, y: 64.8, drift: 52, delay: -4 },
  { x: 53, y: 67, drift: 41, delay: -7 },
  { x: 94.6, y: 54.6, drift: -34, delay: -2 },
];

const windows = [
  [[46.9, 78.1], [54.8, 74.7], [45.2, 78.2]],
  [[63.6, 65.2], [68.2, 69.7], [73.2, 54.4], [75.4, 54.5]],
  [[87.8, 64.8], [90.8, 64.3], [92.2, 70.8], [79.5, 70.9]],
];

function VillageImage({ low, unlit = false }: { low: boolean; unlit?: boolean }) {
  const source = (small = false) => unlit ? `/art/village-unlit${small ? "-small" : ""}.webp` : artwork(2, small);
  return <picture>
    <source media={low ? "all" : "(max-width: 759px)"} srcSet={source(true)} />
    <img src={source()} alt="" draggable={false} />
  </picture>;
}

export default function VillageScene({ lit, low }: { lit: number[]; low: boolean }) {
  return (
    <div className="village-world" aria-hidden="true">
      <div className="village-plate">
        <VillageImage low={low} unlit />
        <div className="village-haze village-haze--ridge" />
        <div className="village-haze village-haze--ground" />
        {chimneys.map(({ x, y, drift, delay }) => <div className="chimney" key={x}
          style={{ left: `${x}%`, top: `${y}%`, "--drift": `${drift}px` } as CSSProperties}>
          {[0, 1, 2].map((puff) => <i key={puff} style={{ animationDelay: `${delay - puff * 2.3}s` }} />)}
        </div>)}
        {lit.map((index) => {
          const area = areas[index];
          return <div key={index} className="village-lamp-layer">
            <div className="village-window-wash" style={{ "--window-x": `${area.x}%`, "--window-y": `${area.y}%` } as CSSProperties}>
              <VillageImage low={low} />
            </div>
            {index === 1 && <div className="village-window-wash village-church-wash"
              style={{ "--window-x": "74%", "--window-y": "54%" } as CSSProperties}>
              <VillageImage low={low} />
            </div>}
            {windows[index].map(([x, y], light) => <i key={x} className={`village-window${index === 1 ? " village-window--distant" : ""}`} style={{
              left: `${x}%`, top: `${y}%`, animationDelay: `${-light * 0.47 - index * 0.86}s`,
            }} />)}
          </div>;
        })}
      </div>
    </div>
  );
}
