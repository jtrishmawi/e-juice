import { describe, expect, it } from "vitest";
import { Batch } from "./Batch";

const flavor = (dosage: number, vg_percentage = 50) => ({
  name: `Arome ${dosage}`,
  dosage,
  vg_percentage,
});

describe("Batch", () => {
  it("computes the default recipe", () => {
    const batch = Batch({});

    // 75 mL at 3 mg/mL from a 20 mg/mL booster, with 14% flavor.
    expect(batch.volume).toEqual({ total: 75, base: 53, boost: 11, flavors: 11 });
    expect(batch.weight).toEqual({ total: 86, base: 60, boost: 13, flavors: 13 });
  });

  it("fills what flavors and booster leave with base", () => {
    const batch = Batch({
      batch_volume: 60,
      batch_nicotin_concentration: 6,
      nicotin_concentration: 20,
      flavors: [flavor(10), flavor(5)],
    });

    expect(batch.flavors.map((f) => f.volume.total)).toEqual([6, 3]);
    expect(batch.volume).toEqual({ total: 60, base: 33, boost: 18, flavors: 9 });
  });

  it("needs no booster without nicotine", () => {
    const batch = Batch({
      batch_volume: 50,
      batch_nicotin_concentration: 0,
      flavors: [flavor(10)],
    });

    expect(batch.boost.volume.total).toBe(0);
    expect(batch.volume.base).toBe(45);
  });

  it("weighs VG and PG with their own density", () => {
    const pure = (base_vg_percentage: number) =>
      Batch({
        batch_volume: 100,
        batch_nicotin_concentration: 0,
        base_vg_percentage,
        flavors: [],
      }).base;

    expect(pure(100).volume).toEqual({ total: 100, VG: 100, PG: 0 });
    expect(pure(100).weight).toEqual({ total: 125, VG: 125, PG: 0 });
    expect(pure(0).volume).toEqual({ total: 100, VG: 0, PG: 100 });
    expect(pure(0).weight).toEqual({ total: 104, VG: 0, PG: 104 });
  });

  it("applies each liquid's own VG percentage", () => {
    const batch = Batch({
      batch_volume: 100,
      base_vg_percentage: 70,
      batch_nicotin_concentration: 4,
      nicotin_concentration: 20,
      nicotin_vg_percentage: 50,
      flavors: [flavor(10, 0)],
    });

    expect(batch.base.volume).toEqual({ total: 70, VG: 49, PG: 21 });
    expect(batch.boost.volume).toEqual({ total: 20, VG: 10, PG: 10 });
    expect(batch.flavors[0].volume).toEqual({ total: 10, VG: 0, PG: 10 });
  });

  it("always splits into parts that add up to the total", () => {
    for (const batch_volume of [10, 33, 75, 100]) {
      for (const vg of [0, 33, 50, 77, 100]) {
        for (const dosage of [1, 7, 14]) {
          const batch = Batch({
            batch_volume,
            base_vg_percentage: vg,
            nicotin_vg_percentage: vg,
            flavors: [flavor(dosage, vg), flavor(dosage + 1, vg)],
          });

          const { total, base, boost, flavors } = batch.volume;
          expect(base + boost + flavors).toBe(total);

          for (const liquid of [batch.base, batch.boost, ...batch.flavors]) {
            const { volume, weight } = liquid;
            expect(volume.PG + volume.VG).toBe(volume.total);
            expect(weight.PG + weight.VG).toBe(weight.total);
          }
        }
      }
    }
  });
});
