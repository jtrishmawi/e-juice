import { Bottle, getBottleFlavors } from "./Bottle";
import { Recipe, RecipeData, VISIBLE_VOLUME } from "./Recipe";
import { DEFAULT_VG_PERCENTAGE, Flavor, getFlavorKey, Vial } from "./Vial";

const roundToHundredth = (value: number) => Math.round(value * 100) / 100;

/** To the hundredth of a mL: the stock is an estimate, not a calculation. */
export const roundStock = roundToHundredth;

/** To the hundredth, as it fills a field of the recipe. */
export const roundDosage = roundToHundredth;

export interface FlavorStock extends Flavor {
  key: string;
  /** In all its vials, in mL. */
  available: number;
  /** The one to pour from first, or the most recent when all are empty. */
  vial: Vial;
}

/** The emptiest vial is used up first. */
const byRemaining = (a: Vial, b: Vial) =>
  a.remaining - b.remaining || a.id - b.id;

/** Every flavor of the list once, even the ones that ran out. */
export const listFlavors = (vials: Vial[]): FlavorStock[] => {
  const byFlavor = new Map<string, Vial[]>();
  for (const vial of vials) {
    const key = getFlavorKey(vial);
    byFlavor.set(key, [...(byFlavor.get(key) ?? []), vial]);
  }

  return [...byFlavor]
    .map(([key, same]) => {
      const [first] = same.filter((vial) => vial.remaining > 0).sort(byRemaining);
      const vial = first ?? same.reduce((a, b) => (b.id > a.id ? b : a));
      return {
        key,
        name: vial.name,
        brand: vial.brand,
        available: roundStock(
          same.reduce((total, { remaining }) => total + remaining, 0)
        ),
        vial,
      };
    })
    .sort(
      (a, b) =>
        a.name.localeCompare(b.name, "fr") || a.brand.localeCompare(b.brand, "fr")
    );
};

export interface Withdrawal {
  vialId: number;
  /** In mL. */
  volume: number;
  isFinished: boolean;
}

/** What to take from each vial of a flavor. Less when they do not hold enough. */
export const withdraw = (vials: Vial[], volume: number): Withdrawal[] => {
  const withdrawals: Withdrawal[] = [];
  let needed = roundStock(volume);
  for (const vial of [...vials].sort(byRemaining)) {
    if (needed <= 0) break;
    if (vial.remaining <= 0) continue;
    // What is too little to be shown is not worth keeping a vial for.
    const isFinished = vial.remaining - needed < VISIBLE_VOLUME;
    const taken = isFinished ? vial.remaining : needed;
    withdrawals.push({ vialId: vial.id, volume: taken, isFinished });
    needed = roundStock(needed - taken);
  }
  return withdrawals;
};

/** `stock` is the flavor picked from the list, if it was. */
export type StockRecipeData = Omit<RecipeData, "flavors"> & {
  flavors: (RecipeData["flavors"][number] & { stock: Flavor | null })[];
};

/** The flavors of a bottle and their dosages, to make it again. */
export const listBottleLines = (
  bottle: Bottle,
  vials: Vial[]
): StockRecipeData["flavors"] => {
  const flavors = listFlavors(vials);
  const findInStock = (wanted: Flavor) =>
    flavors.find(({ key }) => key === getFlavorKey(wanted));
  return getBottleFlavors(bottle).map((flavor) => {
    const inStock =
      findInStock(flavor) ?? (flavor.renamed && findInStock(flavor.renamed));
    const { name, brand } = inStock ?? flavor;
    // Only the flavors of the list have a brand or are in the proposed mixes:
    // this one left it since.
    const isFromList = !!inStock || !!brand || bottle.is_proposed;
    return {
      name,
      dosage: roundDosage((flavor.volume / bottle.volume) * 100),
      vg_percentage: inStock?.vial.vg_percentage ?? DEFAULT_VG_PERCENTAGE,
      stock: isFromList ? { name, brand } : null,
    };
  });
};

export interface Shortage {
  flavor: Flavor;
  /** Lines of the recipe that use it. */
  indexes: number[];
  /** In mL. */
  missing: number;
  /** The vial to buy again. Missing when the flavor left the list. */
  toBuy?: Vial;
  /** Other flavors of the list that are enough for the same volume. */
  alternatives: FlavorStock[];
}

export interface StockCheck {
  shortages: Shortage[];
  /** The largest one the stock allows, in mL. Missing when there is none. */
  feasibleVolume?: number;
}

export const checkStock = (
  data: StockRecipeData,
  vials: Vial[]
): StockCheck => {
  const recipe = Recipe(data);
  if (recipe.error) return { shortages: [] };

  const flavors = listFlavors(vials);
  const lines = new Map<string, { flavor: Flavor; indexes: number[] }>();
  data.flavors.forEach(({ stock }, index) => {
    if (!stock) return;
    const key = getFlavorKey(stock);
    const indexes = lines.get(key)?.indexes ?? [];
    lines.set(key, { flavor: stock, indexes: [...indexes, index] });
  });

  /** With the other flavor, once, in place of the lines of the missing one. */
  const canReplace = (indexes: number[], { vial, available }: FlavorStock) => {
    if (available <= 0) return false;
    if (available + VISIBLE_VOLUME <= (vial.dosage / 100) * recipe.volume) {
      return false;
    }
    const others = data.flavors.filter((_, index) => !indexes.includes(index));
    return !Recipe({ ...data, flavors: [...others, vial] }).error;
  };

  let feasible = Infinity;
  const shortages: Shortage[] = [];
  for (const [key, { flavor, indexes }] of lines) {
    const dosage = indexes.reduce(
      (total, index) => total + data.flavors[index].dosage,
      0
    );
    if (dosage === 0) continue;

    const inStock = flavors.find((other) => other.key === key);
    const available = inStock?.available ?? 0;
    feasible = Math.min(feasible, (available / dosage) * 100);

    const missing = (dosage / 100) * recipe.volume - available;
    if (missing < VISIBLE_VOLUME) continue;
    shortages.push({
      flavor,
      indexes,
      missing,
      toBuy: inStock?.vial,
      alternatives: flavors.filter(
        (other) => !lines.has(other.key) && canReplace(indexes, other)
      ),
    });
  }

  // The margin makes up for divisions that fall just under a tenth.
  const feasibleVolume = Math.floor(feasible * 10 + 1e-6) / 10;
  return {
    shortages,
    feasibleVolume:
      shortages.length > 0 && feasibleVolume > 0 ? feasibleVolume : undefined,
  };
};
