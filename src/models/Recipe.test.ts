import { describe, expect, it } from "vitest";
import { Recipe, RecipeData } from "./Recipe";

const recipe = (data: Partial<RecipeData> = {}) =>
  Recipe({
    bottle_size: 75,
    boosters: 1,
    base_vg_percentage: 50,
    batch_nicotin_concentration: 3,
    nicotin_concentration: 20,
    nicotin_vg_percentage: 50,
    flavors: [{ name: "Fraise", dosage: 14, vg_percentage: 50 }],
    ...data,
  });

const feasible = (data?: Partial<RecipeData>) => {
  const result = recipe(data);
  if (result.error) throw new Error(result.error);
  return result;
};

/** To the tenth, as displayed. */
const round = (value: number) => Math.round(value * 10) / 10;

const table = (data?: Partial<RecipeData>) =>
  feasible(data).steps.map((step) => [
    step.name,
    round(step.volume),
    round(step.weight),
    round(step.pouredWeight),
  ]);

describe("Recipe", () => {
  it("uses the whole booster up", () => {
    expect(round(recipe().volume)).toBe(66.7);
    expect(round(recipe({ boosters: 2 }).volume)).toBe(133.3);
    expect(recipe({ nicotin_concentration: 9 }).volume).toBe(30);
  });

  it("lists the ingredients in pouring order with their weights", () => {
    expect(table()).toEqual([
      ["Fraise", 9.3, 10.7, 10.7],
      ["Booster", 10, 11.4, 22.1],
      ["Base", 47.3, 54.1, 76.2],
    ]);
  });

  it("tells the level reached after each ingredient", () => {
    const levels = feasible().steps.map(({ level }) => round(level));
    expect(levels).toEqual([9.3, 19.3, 66.7]);
  });

  it("numbers the flavors that have no name", () => {
    const flavor = { dosage: 5, vg_percentage: 50 };
    const { steps } = feasible({
      flavors: [
        { ...flavor, name: "Fraise" },
        { ...flavor, name: " " },
      ],
    });
    expect(steps[1].name).toBe("Arôme 2");
  });

  it("scales every ingredient down with the volume", () => {
    expect(table({ batch_volume: 50 })).toEqual([
      ["Fraise", 7, 8, 8],
      ["Booster", 7.5, 8.6, 16.6],
      ["Base", 35.5, 40.6, 57.1],
    ]);
  });

  it("fills the bottle without a booster when there is no nicotine", () => {
    const data = { batch_nicotin_concentration: 0 };

    expect(recipe(data).volume).toBe(75);
    expect(recipe({ ...data, bottle_size: 100 }).volume).toBe(100);
    expect(table(data).map(([name]) => name)).toEqual(["Fraise", "Base"]);
  });

  it("tells when the bottle is too small", () => {
    expect(feasible().isBottleTooSmall).toBe(false);
    expect(feasible({ boosters: 2 }).isBottleTooSmall).toBe(true);
    expect(feasible({ batch_volume: 75 }).isBottleTooSmall).toBe(false);
  });

  it("tells how much booster is missing for a larger volume", () => {
    expect(feasible().missingBooster).toBe(0);
    expect(feasible({ batch_volume: 75 }).missingBooster).toBeCloseTo(1.25);
    // 66.7 is the proposed volume as displayed, slightly over the exact one.
    expect(feasible({ batch_volume: 66.7 }).missingBooster).toBe(0);
  });

  it("refuses a recipe that does not fit", () => {
    const withDosage = (dosage: number) =>
      recipe({ flavors: [{ name: "Fraise", dosage, vg_percentage: 50 }] });

    // The booster takes 15% of the volume.
    expect(withDosage(85).error).toBeUndefined();
    expect(withDosage(86).error).toBe("does-not-fit");
  });

  it("refuses more nicotine than the booster has", () => {
    expect(recipe({ batch_nicotin_concentration: 25 }).error).toBe(
      "nicotine-too-high"
    );
  });

  it("never exceeds the requested nicotine", () => {
    for (let requested = 1; requested <= 20; requested++) {
      for (const batch_volume of [undefined, 10, 33, 50, 120]) {
        const { batch } = feasible({
          batch_nicotin_concentration: requested,
          batch_volume,
          flavors: [],
        });
        const nicotine = batch.volume.boost * 20;
        expect(nicotine / batch.volume.total).toBeLessThanOrEqual(
          requested + 1e-9
        );
        expect(batch.volume.base).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
