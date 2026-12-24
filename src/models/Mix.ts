import { z } from "zod/v4";
import { Bottle, getBottleFlavors } from "./Bottle";
import { FlavorRating } from "./Rating";
import { VISIBLE_VOLUME } from "./Recipe";
import { FlavorStock, listFlavors, roundDosage, withdraw } from "./Stock";
import { Flavor, flavorSchema, getFlavorKey, Vial } from "./Vial";

export const MAX_MIXES = 3;

/** Rounding, as in three parts of 33 %. */
const SHARE_TOLERANCE = 1;

/** What a flavor tastes like. Blank when it was searched and not found. */
export type FlavorTastes = Flavor & { tastes: string };

/** Flavors that go together, as proposed by the AI. */
export interface Mix {
  /** The shares are percentages, and add up to 100. */
  flavors: (Flavor & { share: number })[];
  reason: string;
}

/** The same for the same flavors, in any order and at any dosage. */
export const getMixKey = (flavors: Flavor[]) =>
  JSON.stringify([...new Set(flavors.map(getFlavorKey))].sort());

/** Kept to be tried later. */
export type KeptMix = Mix & { id: number };

export const keptMixesSchema = z.object({
  mixes: z
    .object({
      flavors: flavorSchema
        .extend({ share: z.number().positive().max(100) })
        .array()
        .min(2)
        .max(3),
      reason: z.string().min(1).max(500),
    })
    .array()
    .min(1)
    .max(MAX_MIXES),
});

/** Without a flavor, the first one is drawn. */
export const mixRequestSchema = z.object({ flavor: flavorSchema.nullable() });

/** What must not be proposed again. */
export const listFailures = (bottles: Bottle[], ratings: FlavorRating[]) => {
  const flavors = new Set(
    ratings.filter(({ verdict }) => verdict === "failed").map(getFlavorKey)
  );
  const mixes = new Set(
    bottles
      .filter(({ rating }) => rating?.verdict === "failed")
      .map(getBottleFlavors)
      .flatMap((mixed) => [
        getMixKey(mixed),
        // The list can call them something else since.
        getMixKey(mixed.map((flavor) => flavor.renamed ?? flavor)),
      ])
  );
  const isFailedFlavor = (flavor: Flavor) => flavors.has(getFlavorKey(flavor));
  return {
    isFailedFlavor,
    isFailedMix: (mixed: Flavor[]) =>
      mixed.some(isFailedFlavor) || mixes.has(getMixKey(mixed)),
  };
};

/** What the proposed mixes brought. A mix made twice counts once. */
export const summarizeMixes = (bottles: Bottle[]) => {
  const proposed = bottles.filter(({ is_proposed }) => is_proposed);
  const count = (verdict: "liked" | "failed") =>
    new Set(
      proposed
        .filter(({ rating }) => rating?.verdict === verdict)
        .map((bottle) => getMixKey(getBottleFlavors(bottle)))
    ).size;
  return {
    liked: count("liked"),
    failed: count("failed"),
    finishedVials: proposed
      .filter(({ rating }) => rating?.verdict !== "failed")
      .flatMap(({ ingredients }) => ingredients)
      .reduce((total, { finished_vials }) => total + finished_vials, 0),
  };
};

/** What the server is doing about the mixes, or did last. */
export type MixSearch =
  | { status: "none" }
  | { status: "tasting" | "mixing" }
  | { status: "done"; first: Flavor; mixes: Mix[] }
  | { status: "failed"; error: string };

export const isRunning = ({ status }: MixSearch) =>
  status === "tasting" || status === "mixing";

export interface TastedFlavor extends FlavorStock {
  tastes: string;
}

/** The flavors that can be mixed, past ones included. */
export const listTastedFlavors = (
  vials: Vial[],
  tastes: FlavorTastes[]
): TastedFlavor[] => {
  const known = new Map(tastes.map((one) => [getFlavorKey(one), one.tastes]));
  return listFlavors(vials)
    .map((flavor) => ({ ...flavor, tastes: known.get(flavor.key) ?? "" }))
    .filter((flavor) => flavor.tastes !== "");
};

/** Draws the first flavor among the ones that can be poured. */
export const drawFlavor = <Drawn extends FlavorStock>(
  flavors: Drawn[],
  random = Math.random
): Drawn | undefined => {
  const available = flavors.filter((flavor) => flavor.available > 0);
  return available[Math.floor(random() * available.length)];
};

/** What the AI answers: flavors by their number in the list it was given. */
export interface MixAnswer {
  flavors: { id: number; share: number }[];
  reason: string;
}

/** Leaves out what does not follow the rules. */
export const readMixes = (
  answers: MixAnswer[],
  flavors: Flavor[],
  first: Flavor,
  isFailedMix: (mixed: Flavor[]) => boolean = () => false
): Mix[] => {
  const firstKey = getFlavorKey(first);
  const seen = new Set<string>();
  const mixes: Mix[] = [];

  for (const { flavors: parts, reason } of answers) {
    const ids = new Set(parts.map(({ id }) => id));
    if (parts.length < 2 || parts.length > 3 || ids.size < parts.length) continue;
    if (parts.some(({ share }) => !(share > 0))) continue;
    const total = parts.reduce((sum, { share }) => sum + share, 0);
    if (Math.abs(total - 100) > SHARE_TOLERANCE) continue;

    const mixed = parts.flatMap(({ id, share }) => {
      const flavor = flavors[id - 1];
      if (!flavor) return [];
      const { name, brand } = flavor;
      return [{ name, brand, share: (share / total) * 100 }];
    });
    if (mixed.length < parts.length) continue;

    const mixKey = getMixKey(mixed);
    if (!mixed.some((flavor) => getFlavorKey(flavor) === firstKey)) continue;
    if (seen.has(mixKey) || isFailedMix(mixed)) continue;
    seen.add(mixKey);
    mixes.push({ flavors: mixed, reason });
  }
  return mixes.slice(0, MAX_MIXES);
};

export interface DosedFlavor extends Flavor {
  /** In %, of the whole bottle. */
  dosage: number;
  vg_percentage: number;
  /** In mL. */
  volume: number;
  /** What the vials lack, in mL. */
  missing: number;
  /** Nothing is left of it. */
  isPast: boolean;
}

export interface DosedMix {
  flavors: DosedFlavor[];
  reason: string;
  isFeasible: boolean;
  /** How many vials it would use up. */
  finishedVials: number;
}

const doseMix = (
  { flavors, reason }: Mix,
  stock: Map<string, FlavorStock>,
  vials: Vial[],
  recipeVolume: number
): DosedMix | undefined => {
  let finishedVials = 0;
  const dosed: DosedFlavor[] = [];
  for (const flavor of flavors) {
    const key = getFlavorKey(flavor);
    const inStock = stock.get(key);
    // It left the list since.
    if (!inStock) return undefined;

    const { name, brand, available, vial } = inStock;
    const dosage = roundDosage((flavor.share / 100) * vial.dosage);
    const volume = (dosage / 100) * recipeVolume;
    const missing = volume - available;
    const same = vials.filter((one) => getFlavorKey(one) === key);
    finishedVials += withdraw(same, volume).filter(
      ({ isFinished }) => isFinished
    ).length;
    dosed.push({
      name,
      brand,
      dosage,
      vg_percentage: vial.vg_percentage,
      volume,
      missing: missing >= VISIBLE_VOLUME ? missing : 0,
      isPast: available <= 0,
    });
  }

  const isFeasible = dosed.every(({ missing }) => missing === 0);
  return {
    flavors: dosed,
    reason,
    isFeasible,
    finishedVials: isFeasible ? finishedVials : 0,
  };
};

/** The ones that can be made first, and among them those that finish vials. */
export const doseMixes = <Dosed extends Mix>(
  mixes: Dosed[],
  vials: Vial[],
  recipeVolume: number
): (DosedMix & { mix: Dosed })[] => {
  const stock = new Map(listFlavors(vials).map((one) => [one.key, one]));
  return mixes
    .flatMap((mix) => {
      const dosed = doseMix(mix, stock, vials, recipeVolume);
      return dosed ? [{ ...dosed, mix }] : [];
    })
    .sort(
      (a, b) =>
        Number(b.isFeasible) - Number(a.isFeasible) ||
        b.finishedVials - a.finishedVials
    );
};

type RecipeFlavor = { stock: Flavor | null; dosage: number };

/** Whether the recipe still has the flavors and dosages of the mix. */
export const isSameMix = (
  recipe: RecipeFlavor[],
  mix: (Flavor & { dosage: number })[]
) =>
  recipe.length === mix.length &&
  mix.every((flavor) =>
    recipe.some(
      ({ stock, dosage }) =>
        !!stock &&
        getFlavorKey(stock) === getFlavorKey(flavor) &&
        dosage === flavor.dosage
    )
  );
