import { z } from "zod/v4";
import { VISIBLE_VOLUME } from "./Recipe";
import { FlavorStock, listFlavors, withdraw } from "./Stock";
import { Flavor, getFlavorKey, Vial } from "./Vial";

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

/** Without a flavor, the first one is drawn. */
export const mixRequestSchema = z.object({
  flavor: z
    .object({ name: z.string().min(1).max(100), brand: z.string().max(100) })
    .nullable(),
});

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
  first: Flavor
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

    const keys = mixed.map(getFlavorKey);
    const mixKey = JSON.stringify([...keys].sort());
    if (!keys.includes(firstKey) || seen.has(mixKey)) continue;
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

/** To the hundredth, as it fills a field of the recipe. */
const roundDosage = (dosage: number) => Math.round(dosage * 100) / 100;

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
export const doseMixes = (
  mixes: Mix[],
  vials: Vial[],
  recipeVolume: number
): DosedMix[] => {
  const stock = new Map(listFlavors(vials).map((one) => [one.key, one]));
  return mixes
    .flatMap((mix) => doseMix(mix, stock, vials, recipeVolume) ?? [])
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
