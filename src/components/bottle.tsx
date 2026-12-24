import { useMediaQuery } from "@/hooks/use-media-query";
import { cn, formatDecimal } from "@/lib/utils";
import { describeLevel, getGraduations } from "@/models/graduations";
import { PouringStep, VISIBLE_VOLUME } from "@/models/Recipe";
import { useTheme } from "next-themes";
import { useRef } from "react";
import { LABEL_GAP, toViewHeight } from "./bottle/geometry";
import { MAX_LAYERS } from "./bottle/shader";
import { StillBottle } from "./bottle/still-bottle";
import { GLOW, useBottleAnimation } from "./bottle/use-bottle-animation";
import { useLabelLayout } from "./bottle/use-label-layout";

type BottleProps = {
  /** In pouring order. Empty bottle when they are missing. */
  steps?: PouringStep[];
  /** In mL. */
  bottleSize: number;
  className?: string;
};

/** Blue and red are left for the base and the booster. */
const FLAVOR_COLORS = [
  "#f97316",
  "#f59e0b",
  "#eab308",
  "#84cc16",
  "#22c55e",
  "#10b981",
  "#14b8a6",
  "#06b6d4",
  "#0ea5e9",
  "#6366f1",
  "#8b5cf6",
  "#a855f7",
  "#d946ef",
  "#ec4899",
  "#f43f5e",
];
const BOOSTER_COLOR = "#ef4444";
const BASE_COLOR = "#3b82f6";

/** Above this many marks, only the round ones have room for a number. */
const MAX_NUMBERED_MARKS = 15;

/**
 * Flavors come first in the steps, so the index is also the flavor's. The id
 * keeps the booster and the base above any number of flavors.
 */
const identify = ({ kind }: PouringStep, index: number) => {
  if (kind === "base") return { id: Infinity, color: BASE_COLOR };
  if (kind === "booster") {
    return { id: Number.MAX_SAFE_INTEGER, color: BOOSTER_COLOR };
  }
  return { id: index, color: FLAVOR_COLORS[index % FLAVOR_COLORS.length] };
};

export const Bottle = ({ steps, bottleSize, className }: BottleProps) => {
  const frame = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const isDark = useTheme().resolvedTheme === "dark";
  const isMotionReduced = useMediaQuery("(prefers-reduced-motion: reduce)");

  /** What does not fit stops at the top of the bottle. */
  const toLevel = (volume: number) => Math.min(1, volume / bottleSize);
  const layers = (steps ?? [])
    .map((step, index) => ({
      ...step,
      ...identify(step, index),
      bottom: toLevel(step.level - step.volume),
      top: toLevel(step.level),
    }))
    .filter((step) => step.volume >= VISIBLE_VOLUME);
  const drawn = layers.filter(({ bottom, top }) => top > bottom);

  const canMove = !isMotionReduced && drawn.length <= MAX_LAYERS;
  const status = useBottleAnimation({
    frame,
    body,
    canvas,
    glow,
    layers: drawn.map(({ id, color, bottom, top }) => ({
      id,
      color,
      share: top - bottom,
    })),
    isDark,
    isEnabled: canMove,
  });
  const isStill = !canMove || status === "failed";
  const layout = useLabelLayout(
    frame,
    layers.map(({ top }) => top)
  );

  const graduations = getGraduations(bottleSize);
  const numberedEvery = graduations.length > MAX_NUMBERED_MARKS ? 50 : 10;
  const glowColor = drawn.at(-1)?.color;

  return (
    <div
      ref={frame}
      className={cn(
        "relative grid grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] items-end overflow-hidden rounded-2xl",
        "bg-[#f1efec] bg-[radial-gradient(circle_at_28%_40%,#fffdf9,transparent_62%)] text-[#171717]",
        "dark:bg-[#171513] dark:bg-[radial-gradient(circle_at_28%_40%,#3a332d,transparent_62%)] dark:text-[#fafafa]",
        className
      )}
    >
      {/* The list next to it says the same in words. */}
      <div
        aria-hidden="true"
        data-stage=""
        className="relative mx-auto aspect-[200/480] w-full max-w-[275px]"
      >
        <div
          // The animation sets the opacity of its own.
          key={isStill ? "still" : "moving"}
          ref={glow}
          className="absolute inset-x-[-10%] bottom-[2%] h-[14%] opacity-0 mask-[radial-gradient(closest-side,#000_25%,transparent)]"
          style={{
            backgroundColor: glowColor,
            ...(isStill && { opacity: GLOW * (drawn.at(-1)?.top ?? 0) }),
          }}
        ></div>
        <div
          ref={body}
          data-body=""
          className={cn(
            "absolute inset-0 origin-[50%_88%]",
            // Only a pleasure for the finger: nothing depends on it. The page
            // still scrolls from there.
            status === "live" &&
              !isStill &&
              "cursor-grab touch-pan-y touch-pinch-zoom select-none active:cursor-grabbing"
          )}
          style={{ transform: "rotate(calc(var(--lean, 0) * 1rad))" }}
        >
          {status !== "live" || isStill ? (
            // Empty while the animation gets ready to fill it.
            <StillBottle layers={isStill ? drawn : []} />
          ) : null}
          {!isStill && (
            <canvas
              ref={canvas}
              className="absolute inset-0 size-full"
            ></canvas>
          )}
          {graduations.map((graduation) => (
            <div
              key={graduation}
              data-graduation={graduation}
              className="absolute left-[20.5%] h-0.5 w-[9%] translate-y-1/2 bg-white shadow-[0_0_0_0.5px_#0009]"
              style={{ bottom: `${toViewHeight(toLevel(graduation)) * 100}%` }}
            >
              {graduation % numberedEvery === 0 && (
                <span className="absolute top-1/2 right-full -translate-y-1/2 pr-1.5 text-[13px] leading-none font-semibold tabular-nums">
                  {graduation}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
      {/* Hides the bottle behind the texts when it leans over them. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 left-[calc(51.2%-16px)] bg-[linear-gradient(to_right,transparent,#f1efeceb_40px)] dark:bg-[linear-gradient(to_right,transparent,#171513eb_40px)]"
        style={{ opacity: "calc(var(--lean, 0) * 6)" }}
      ></div>
      {layers.length > 0 && (
        <>
          <div className="relative flex min-w-0 flex-col justify-between self-stretch pr-2.5 pl-7">
            <h2 className="pt-4 pb-3 font-bold">Où s&apos;arrêter</h2>
            {/*
              From the bottom up, like the bottle, but read in pouring order.
              Safari drops the list role of lists without markers.
            */}
            <ol
              role="list"
              className="flex flex-col-reverse text-sm"
              style={{ gap: LABEL_GAP }}
            >
              {layers.map((layer, index) => (
                <li
                  key={layer.id}
                  className="leading-tight text-[#5c5c5c] dark:text-[#a8a8a8]"
                  style={{ marginBottom: layout?.margins[index] }}
                >
                  <span className="block text-[15px] font-semibold wrap-anywhere text-[#171717] dark:text-[#fafafa]">
                    {`${index + 1}. ${layer.name}`}
                  </span>{" "}
                  {`${formatDecimal(layer.volume)} mL, ${describeLevel(layer.level, bottleSize)}`}
                </li>
              ))}
            </ol>
          </div>
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 size-px overflow-visible"
            // They point at the bottle only when it is upright.
            style={{
              opacity:
                "calc(1 - max(var(--lean, 0), -1 * var(--lean, 0)) * 6)",
            }}
          >
            {layout?.lines.map(({ startX, level, endX, label }, index) => (
              <g key={index} data-line={layers[index].name}>
                <path
                  d={`M${startX} ${-level}H${endX - 22}L${endX - 8} ${-label}`}
                  fill="none"
                  stroke={layers[index].color}
                  strokeWidth="2"
                />
                <circle
                  cx={endX - 8}
                  cy={-label}
                  r="4"
                  fill={layers[index].color}
                />
              </g>
            ))}
          </svg>
        </>
      )}
      {!steps && (
        <p className="relative self-center px-4 text-center font-bold">Pas de recette</p>
      )}
    </div>
  );
};
