import { describe, expect, it } from "vitest";
import { checkStock, listBottleLines, listFlavors, withdraw } from "./Stock";
import { Vial } from "./Vial";

let nextId = 1;
const vial = (data: Partial<Vial>): Vial => ({
  id: nextId++,
  name: "Fraise",
  brand: "Kung Fruits",
  size: 30,
  remaining: 30,
  dosage: 14,
  vg_percentage: 50,
  ...data,
});

const FRAISE = { name: "Fraise", brand: "Kung Fruits" };
const CITRON = { name: "Citron", brand: "" };

/** 66.7 mL for 1 booster of 20 mg/mL at 3 mg/mL. */
const recipe = (
  flavors: { stock: typeof FRAISE | null; dosage: number }[],
  batch_volume?: number
) => ({
  bottle_size: 75,
  boosters: 1,
  batch_volume,
  base_vg_percentage: 50,
  batch_nicotin_concentration: 3,
  nicotin_concentration: 20,
  nicotin_vg_percentage: 50,
  flavors: flavors.map((flavor) => ({
    ...flavor,
    name: "Fraise",
    vg_percentage: 50,
  })),
});

describe("listFlavors", () => {
  it("adds up the vials of a flavor, the emptiest first", () => {
    const full = vial({ dosage: 10 });
    const started = vial({ name: "fraise", remaining: 6.1 });
    const empty = vial({ remaining: 0 });
    expect(listFlavors([full, started, empty])).toEqual([
      expect.objectContaining({ available: 36.1, vial: started }),
    ]);
  });

  it("stands for a flavor that ran out with its most recent vial", () => {
    const old = vial({ remaining: 0 });
    const recent = vial({ remaining: 0 });
    expect(listFlavors([recent, old])).toEqual([
      expect.objectContaining({ available: 0, vial: recent }),
    ]);
  });
});

describe("listBottleLines", () => {
  const ingredient = { kind: "flavor" as const, finished_vials: 0 };
  const bottle = {
    id: 1,
    key: "",
    confirmed_at: 0,
    proposed_volume: 50,
    volume: 50,
    nicotine: 3,
    is_proposed: false,
    rating: null,
    ingredients: [
      { ...ingredient, ...CITRON, volume: 3 },
      { ...ingredient, name: "Frèze", brand: "", volume: 3.5, renamed: FRAISE },
      { kind: "base" as const, name: "Base", brand: "", volume: 43.5, finished_vials: 0 },
    ],
  };

  it("uses the name and the VG the flavor has now", () => {
    expect(listBottleLines(bottle, [vial({ vg_percentage: 30 })])).toEqual([
      { name: "Citron", dosage: 6, vg_percentage: 50, stock: null },
      { name: "Fraise", dosage: 7, vg_percentage: 30, stock: FRAISE },
    ]);
  });

  it("knows that a proposed flavor came from the list", () => {
    const [citron] = listBottleLines({ ...bottle, is_proposed: true }, []);
    expect(citron.stock).toEqual(CITRON);
  });
});

describe("withdraw", () => {
  it("uses the emptiest vial up first", () => {
    const full = vial({ id: 1 });
    const started = vial({ id: 2, remaining: 6 });
    expect(withdraw([full, started], 9.333)).toEqual([
      { vialId: 2, volume: 6, isFinished: true },
      { vialId: 1, volume: 3.33, isFinished: false },
    ]);
  });

  it("never takes more than there is", () => {
    expect(withdraw([vial({ id: 1, remaining: 6 })], 9.333)).toEqual([
      { vialId: 1, volume: 6, isFinished: true },
    ]);
    expect(withdraw([vial({ remaining: 0 })], 9.333)).toEqual([]);
  });

  it("finishes a vial that would be shown as empty", () => {
    // 42.8 mL at 14 %, the volume proposed for 6 mL.
    expect(withdraw([vial({ id: 1, remaining: 6 })], 5.992)).toEqual([
      { vialId: 1, volume: 6, isFinished: true },
    ]);
  });
});

describe("checkStock", () => {
  it("says what is missing and how much can be made", () => {
    const { shortages, feasibleVolume } = checkStock(
      recipe([{ stock: FRAISE, dosage: 14 }]),
      [vial({ remaining: 4 }), vial({ remaining: 2 })]
    );
    expect(shortages).toHaveLength(1);
    expect(shortages[0].missing).toBeCloseTo(3.333, 3);
    expect(feasibleVolume).toBe(42.8);
  });

  it("finds nothing missing at the volume it proposes", () => {
    for (let remaining = 0.5; remaining < 9; remaining += 0.1) {
      const vials = [vial({ remaining })];
      const flavors = [{ stock: FRAISE, dosage: 14 }];
      const { feasibleVolume } = checkStock(recipe(flavors), vials);
      expect(feasibleVolume).toBeGreaterThan(0);
      expect(
        checkStock(recipe(flavors, feasibleVolume), vials).shortages
      ).toEqual([]);
    }
  });

  it("does not check a typed flavor", () => {
    expect(
      checkStock(recipe([{ stock: null, dosage: 14 }]), [vial({ remaining: 1 })])
        .shortages
    ).toEqual([]);
  });

  it("adds up the lines that use the same flavor", () => {
    const { shortages, feasibleVolume } = checkStock(
      recipe([
        { stock: FRAISE, dosage: 7 },
        { stock: FRAISE, dosage: 7 },
      ]),
      [vial({ remaining: 6 })]
    );
    expect(shortages).toHaveLength(1);
    expect(shortages[0].indexes).toEqual([0, 1]);
    expect(feasibleVolume).toBe(42.8);
  });

  it("keeps the volume that every flavor allows", () => {
    const { feasibleVolume } = checkStock(
      recipe([
        { stock: FRAISE, dosage: 14 },
        { stock: CITRON, dosage: 10 },
      ]),
      [vial({ remaining: 6 }), vial({ ...CITRON, remaining: 3 })]
    );
    expect(feasibleVolume).toBe(30);
  });

  it("offers the other flavors that are enough at their own dosage", () => {
    const vials = [
      vial({ remaining: 6 }),
      vial({ name: "Citron", dosage: 10, remaining: 7 }),
      vial({ name: "Pomme", dosage: 10, remaining: 5 }),
      // Would leave no room for the booster.
      vial({ name: "Concentré", dosage: 95, size: 100, remaining: 100 }),
    ];
    const [{ alternatives }] = checkStock(
      recipe([{ stock: FRAISE, dosage: 14 }]),
      vials
    ).shortages;
    expect(alternatives.map(({ name }) => name)).toEqual(["Citron"]);
  });

  it("does not offer a flavor that the recipe already uses", () => {
    const [{ alternatives }] = checkStock(
      recipe([
        { stock: FRAISE, dosage: 14 },
        { stock: CITRON, dosage: 10 },
      ]),
      [vial({ remaining: 6 }), vial({ ...CITRON, dosage: 10 })]
    ).shortages;
    expect(alternatives).toEqual([]);
  });

  it("copes with a flavor that left the list", () => {
    const { shortages, feasibleVolume } = checkStock(
      recipe([{ stock: FRAISE, dosage: 14 }]),
      []
    );
    expect(shortages[0].missing).toBeCloseTo(9.333, 3);
    expect(shortages[0].toBuy).toBeUndefined();
    expect(feasibleVolume).toBeUndefined();
  });
});
