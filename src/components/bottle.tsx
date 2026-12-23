import { cn } from "@/lib/utils";
import { describeLevel, getGraduations } from "@/models/graduations";
import { PouringStep, VISIBLE_VOLUME } from "@/models/Recipe";

type BottleProps = {
  /** In pouring order. Empty bottle when they are missing. */
  steps?: PouringStep[];
  /** In mL. */
  bottleSize: number;
  className?: string;
};

/** Blue and red are left for the base and the booster. */
const flavorColors = [
  "bg-orange-500",
  "bg-amber-500",
  "bg-yellow-500",
  "bg-lime-500",
  "bg-green-500",
  "bg-emerald-500",
  "bg-teal-500",
  "bg-cyan-500",
  "bg-sky-500",
  "bg-indigo-500",
  "bg-violet-500",
  "bg-purple-500",
  "bg-fuchsia-500",
  "bg-pink-500",
  "bg-rose-500",
];

/** Above this many marks, only the round ones have room for a number. */
const MAX_NUMBERED_MARKS = 15;

/** Flavors come first in the steps, so the index is also the flavor's. */
const getColor = ({ kind }: PouringStep, index: number) => {
  if (kind === "base") return "bg-blue-500";
  if (kind === "booster") return "bg-red-500";
  return flavorColors[index % flavorColors.length];
};

export const Bottle = ({ steps, bottleSize, className }: BottleProps) => {
  const layers = (steps ?? [])
    .map((step, index) => ({ ...step, color: getColor(step, index) }))
    .filter((step) => step.volume >= VISIBLE_VOLUME);
  const graduations = getGraduations(bottleSize);
  const numberedEvery = graduations.length > MAX_NUMBERED_MARKS ? 50 : 10;
  const toHeight = (volume: number) => `${(volume / bottleSize) * 100}%`;

  return (
    <div
      className={cn(
        "flex justify-center items-center gap-4 h-full bg-gray-100 text-gray-800 px-4 py-8 rounded-sm",
        className
      )}
    >
      {/* The list next to it says the same in words. */}
      <div aria-hidden="true" className="w-36 shrink-0 pl-8">
        <div className="h-12 bg-gray-800 rounded-t-full shadow-inner"></div>
        <div className="h-4 bg-gray-600 shadow-inner"></div>
        <div className="relative h-80">
          <div className="absolute inset-0 bg-gray-200 rounded-b-lg shadow-inner overflow-hidden">
            {layers.map((layer, index) => (
              <div
                key={index}
                data-layer={layer.name}
                className={cn("absolute w-full", layer.color)}
                style={{
                  bottom: toHeight(layer.level - layer.volume),
                  height: toHeight(layer.volume),
                }}
              ></div>
            ))}
          </div>
          {graduations.map((graduation) => (
            <div
              key={graduation}
              data-graduation={graduation}
              className="absolute left-0 w-6 translate-y-1/2 border-t-2 border-gray-900"
              style={{ bottom: toHeight(graduation) }}
            >
              {graduation % numberedEvery === 0 && (
                <span className="absolute right-full -translate-y-1/2 pr-1.5 text-xs tabular-nums">
                  {graduation}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
      {layers.length > 0 && (
        <div className="min-w-0 space-y-3">
          <h2 className="font-bold">Où s&apos;arrêter</h2>
          {/* Safari drops the list role of lists without markers. */}
          <ol role="list" className="space-y-3 text-sm">
            {layers.map((layer, index) => (
              <li key={index} className="flex gap-2">
                <span
                  aria-hidden="true"
                  className={cn("mt-1 size-3 shrink-0 rounded-full", layer.color)}
                ></span>
                <span className="min-w-0">
                  <span className="block font-medium wrap-anywhere">
                    {`${index + 1}. ${layer.name}`}
                  </span>{" "}
                  {describeLevel(layer.level, bottleSize)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {!steps && <p className="font-bold">Pas de recette</p>}
    </div>
  );
};
