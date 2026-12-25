import type { RefObject } from "react";
import { artwork } from "@/lib/christmas";
import PreludeTree from "./prelude-tree";
import VillageScene from "./village-scene";

export const cameraShots = [
  { x: 0, y: 0, zoom: 1.01 },
  { x: 0, y: 0, zoom: 1.01 },
  { x: 2, y: 0, zoom: 1.025 },
  { x: 2, y: -1, zoom: 1.025 },
  { x: 3, y: 0, zoom: 1.025 },
  { x: 3, y: 0, zoom: 1.025 },
  { x: 4, y: 0, zoom: 1.025 },
  { x: 5, y: 0, zoom: 1.01 },
];

const locations = [
  { x: 0, y: 0, scene: 0 },
  { x: 2, y: 0, scene: 2 },
  { x: 2, y: -1, scene: 3 },
  { x: 3, y: -1, scene: 3 },
  { x: 3, y: 0, scene: 4 },
  { x: 4, y: 0, scene: 6 },
  { x: 5, y: 0, scene: 7 },
];

interface Props {
  track: RefObject<HTMLDivElement | null>;
  lens: RefObject<HTMLDivElement | null>;
  scene: number;
  lit: number[];
  reduced: boolean;
  low: boolean;
}

export default function StoryCamera({ track, lens, scene, lit, reduced, low }: Props) {
  return (
    <div className="camera-viewport" aria-hidden="true">
      <div className="camera-lens" ref={lens}>
        <div className="camera-track" ref={track}>
          {locations.map(({ x, y, scene: location }) => (
            <div className={`camera-location camera-location--${location}${location === 0 && scene === 1 ? " showing-gift" : ""}`} key={`${x}:${y}`}
              data-current={(scene === 1 && location === 0) || (location === scene && !(location === 3 && x === 3)) || (scene === 5 && location === 4)}
              style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>
              {location === 0 || location === 7
                ? <PreludeTree active={scene === location} reduced={reduced} />
                : location === 2 ? <VillageScene lit={lit} low={low} />
                  : <picture>
                      <source media={low ? "all" : "(max-width: 759px)"} srcSet={artwork(location, true)} />
                      <img src={artwork(location)} alt="" draggable={false} loading="lazy" />
                    </picture>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
