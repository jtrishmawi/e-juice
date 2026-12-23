import { Batch, BatchType } from "./Batch";

/** In mL. */
export const BOOSTER_VOLUME = 10;

/** Smallest quantity the display shows, in mL. */
export const VISIBLE_VOLUME = 0.05;

export interface RecipeData {
  /** In mL. */
  bottle_size: number;
  boosters: number;
  /** In mL. The proposed volume is used when it is missing. */
  batch_volume?: number;
  base_vg_percentage: number;
  batch_nicotin_concentration: number;
  nicotin_concentration: number;
  nicotin_vg_percentage: number;
  flavors: { name: string; dosage: number; vg_percentage: number }[];
}

export interface PouringStep {
  kind: "flavor" | "booster" | "base";
  name: string;
  /** In mL. */
  volume: number;
  /** Everything poured so far, in mL. */
  level: number;
  /** In grams. */
  weight: number;
  /** Everything poured so far, in grams. */
  pouredWeight: number;
}

/** What cannot be made has an `error` instead of a batch and its steps. */
type RecipeResult =
  | { error: "nicotine-too-high" | "does-not-fit" }
  | {
      error?: undefined;
      batch: BatchType;
      /** In pouring order: flavors, booster, base. */
      steps: PouringStep[];
      /** What the chosen boosters lack for the requested nicotine, in mL. */
      missingBooster: number;
      isBottleTooSmall: boolean;
    };

export type RecipeType = { volume: number } & RecipeResult;

/** The volume that uses the boosters up, or fills the bottle without nicotine. */
export const proposeVolume = ({
  bottle_size,
  boosters,
  batch_nicotin_concentration,
  nicotin_concentration,
}: Pick<
  RecipeData,
  | "bottle_size"
  | "boosters"
  | "batch_nicotin_concentration"
  | "nicotin_concentration"
>) =>
  batch_nicotin_concentration > 0
    ? (boosters * BOOSTER_VOLUME * nicotin_concentration) /
      batch_nicotin_concentration
    : bottle_size;

const getSteps = (batch: BatchType): PouringStep[] => {
  const liquids = [
    ...batch.flavors.map((flavor, index) => ({
      ...flavor,
      kind: "flavor" as const,
      name: flavor.name.trim() || `Arôme ${index + 1}`,
    })),
    ...(batch.boost.volume.total > 0
      ? [{ ...batch.boost, kind: "booster" as const, name: "Booster" }]
      : []),
    { ...batch.base, kind: "base" as const, name: "Base" },
  ];

  let level = 0;
  let pouredWeight = 0;
  return liquids.map(({ kind, name, volume, weight }) => {
    level += volume.total;
    pouredWeight += weight.total;
    return {
      kind,
      name,
      volume: volume.total,
      level,
      weight: weight.total,
      pouredWeight,
    };
  });
};

export const Recipe = (data: RecipeData): RecipeType => {
  const volume = data.batch_volume ?? proposeVolume(data);

  if (data.batch_nicotin_concentration > data.nicotin_concentration) {
    return { volume, error: "nicotine-too-high" };
  }

  const batch = Batch({ ...data, batch_volume: volume });
  if (batch.volume.base < 0) {
    return { volume, error: "does-not-fit" };
  }

  const missing = batch.volume.boost - data.boosters * BOOSTER_VOLUME;
  return {
    volume,
    batch,
    steps: getSteps(batch),
    missingBooster: missing >= VISIBLE_VOLUME ? missing : 0,
    isBottleTooSmall: volume > data.bottle_size,
  };
};
