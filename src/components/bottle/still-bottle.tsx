import { useId } from "react";

export interface StillLayer {
  name: string;
  color: string;
  /** From 0 for an empty bottle to 1 for a full one. */
  bottom: number;
  top: number;
}

/** 100 units for 1 of `geometry.ts`, from the top. */
const toY = (level: number) => 438 - level * 300;

/** Height of the blend between two layers, 1.5% of the bottle. */
const BLEND = 4.5;

const GLASS =
  "M75 72V96C75 115 34 117 34 138V424Q34 438 48 438H152Q166 438 166 424V138C166 117 125 115 125 96V72Z";
const INSIDE =
  "M80 72V96C80 118 39 120 39 141V422Q39 433 50 433H150Q161 433 161 422V141C161 120 120 118 120 96V72Z";
const CAP =
  "M69 91L72 44Q73 33 84 33H116Q127 33 128 44L131 91Q131 92 130 92H70Q69 92 69 91Z";

/** The same bottle without movement, for when it cannot or must not move. */
export const StillBottle = ({ layers }: { layers: StillLayer[] }) => {
  const id = useId();
  const paint = (name: string) => `url(#${id}${name})`;
  const surface = layers.at(-1);

  return (
    <svg
      viewBox="0 0 200 480"
      className="absolute inset-0 size-full"
      data-still-bottle=""
    >
      <defs>
        <clipPath id={`${id}inside`}>
          <path d={INSIDE} />
        </clipPath>
        <radialGradient id={`${id}shadow`}>
          <stop offset="0.5" stopOpacity="0.35" />
          <stop offset="1" stopOpacity="0" />
        </radialGradient>
        {/* Darker on the right, as the light comes from the left. */}
        <linearGradient id={`${id}shade`}>
          <stop offset="0" stopOpacity="0.12" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="0.14" />
          <stop offset="0.7" stopOpacity="0.06" />
          <stop offset="1" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id={`${id}glass`}>
          <stop offset="0" stopColor="#8b979c" stopOpacity="0.75" />
          <stop offset="0.12" stopColor="#a9b4b8" stopOpacity="0.2" />
          <stop offset="0.5" stopColor="#c4ced2" stopOpacity="0.08" />
          <stop offset="0.88" stopColor="#a9b4b8" stopOpacity="0.2" />
          <stop offset="1" stopColor="#8b979c" stopOpacity="0.75" />
        </linearGradient>
        <linearGradient id={`${id}cap`}>
          <stop offset="0" stopColor="#1c1c1f" />
          <stop offset="0.22" stopColor="#a3a3a8" />
          <stop offset="0.36" stopColor="#3f3f45" />
          <stop offset="0.8" stopColor="#38383d" />
          <stop offset="0.88" stopColor="#5b5b61" />
          <stop offset="1" stopColor="#1c1c1f" />
        </linearGradient>
        <pattern
          id={`${id}ribs`}
          width="4"
          height="8"
          patternUnits="userSpaceOnUse"
        >
          <rect width="1.5" height="8" fillOpacity="0.4" />
        </pattern>
        {layers.slice(1).map(({ color }, index) => (
          <linearGradient
            key={index}
            id={`${id}blend${index + 1}`}
            x2="0"
            y2="1"
          >
            <stop offset="0" stopColor={color} />
            <stop offset="1" stopColor={layers[index].color} />
          </linearGradient>
        ))}
      </defs>

      <ellipse cx="100" cy="440" rx="80" ry="15" fill={paint("shadow")} />
      <g clipPath={paint("inside")}>
        {layers.map(({ name, color, bottom, top }, index) => (
          <rect
            key={index}
            data-layer={name}
            data-bottom={bottom}
            data-top={top}
            x="34"
            width="132"
            y={toY(top)}
            height={toY(bottom) - toY(top)}
            fill={color}
          />
        ))}
        {layers.slice(1).map((layer, index) => {
          const under = layers[index];
          // Leaves something of the thinner layer to see.
          const height = Math.min(
            BLEND,
            toY(layer.bottom) - toY(layer.top),
            toY(under.bottom) - toY(under.top)
          );
          return (
            <rect
              key={index}
              x="34"
              width="132"
              y={toY(layer.bottom) - height / 2}
              height={height}
              fill={paint(`blend${index + 1}`)}
            />
          );
        })}
        {surface && (
          <>
            <rect
              x="34"
              width="132"
              y={toY(surface.top)}
              height={toY(0) - toY(surface.top)}
              fill={paint("shade")}
            />
            <ellipse cx="100" cy={toY(surface.top)} rx="61" ry="4" fill={surface.color} />
            <ellipse
              cx="100"
              cy={toY(surface.top)}
              rx="60"
              ry="3.5"
              fill="#fff"
              fillOpacity="0.4"
            />
          </>
        )}
      </g>

      <path d={GLASS} fill={paint("glass")} stroke="#8b979c" strokeOpacity="0.6" />
      <g fill="#fff">
        <path d="M48 160Q48 154 54 154H63Q66 154 66 158V240H48ZM48 244H66V402Q66 408 62 408H54Q48 408 48 402Z" fillOpacity="0.4" />
        <rect x="154" y="154" width="3" height="254" rx="1.5" fillOpacity="0.5" />
        <path d="M80 104Q74 122 56 130Q70 131 80 122Q86 114 86 104Z" fillOpacity="0.4" />
      </g>
      <path d={CAP} fill={paint("cap")} />
      <path d={CAP} fill={paint("ribs")} />
      <path d="M74 44H126" stroke="#fff" strokeOpacity="0.25" />
    </svg>
  );
};
