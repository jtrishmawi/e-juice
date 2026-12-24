import { describe, expect, it } from "vitest";
import {
  doseMixes,
  drawFlavor,
  isSameMix,
  listTastedFlavors,
  Mix,
  MixAnswer,
  readMixes,
  summarizeMixes,
} from "./Mix";
import { Bottle } from "./Bottle";
import { Vial } from "./Vial";

/** One booster at 20 mg/mL, for 3 mg/mL. */
const VOLUME = 200 / 3;

const vial = (id: number, name: string, values: Partial<Vial> = {}): Vial => ({
  id,
  name,
  brand: "",
  size: 30,
  remaining: 30,
  dosage: 10,
  vg_percentage: 50,
  ...values,
});

const A = vial(1, "A", { dosage: 12 });
const B = vial(2, "B", { dosage: 14 });
const C = vial(3, "C");

const mix = (...names: string[]): Mix => ({
  flavors: names.map((name) => ({ name, brand: "", share: 100 / names.length })),
  reason: `${names.join(" et ")} vont ensemble.`,
});

const namesOf = (mixes: { flavors: { name: string }[] }[]) =>
  mixes.map(({ flavors }) => flavors.map(({ name }) => name).join("+"));

describe("doseMixes", () => {
  it("gives each flavor its share of its own dosage", () => {
    const [dosed] = doseMixes([mix("A", "B")], [A, B], VOLUME);
    expect(dosed.reason).toBe("A et B vont ensemble.");
    expect(dosed.isFeasible).toBe(true);
    const [a, b] = dosed.flavors;
    expect(a).toMatchObject({ dosage: 6, missing: 0, isPast: false });
    expect(a.volume).toBeCloseTo(4);
    expect(b).toMatchObject({ dosage: 7, missing: 0 });
    expect(b.volume).toBeCloseTo(4.667);
  });

  it("says how much is missing", () => {
    const [dosed] = doseMixes(
      [mix("A", "B")],
      [A, { ...B, remaining: 4 }],
      VOLUME
    );
    expect(dosed.isFeasible).toBe(false);
    expect(dosed.flavors[0].missing).toBe(0);
    expect(dosed.flavors[1].missing).toBeCloseTo(0.667);
    expect(dosed.flavors[1].isPast).toBe(false);
  });

  it("tells the flavors that ran out", () => {
    const [dosed] = doseMixes(
      [mix("A", "B")],
      [A, { ...B, remaining: 0 }],
      VOLUME
    );
    expect(dosed.flavors.map(({ isPast }) => isPast)).toEqual([false, true]);
    expect(dosed.flavors[1].missing).toBeCloseTo(4.667);
  });

  it("puts first what can be made, and what finishes vials", () => {
    const vials = [
      A,
      { ...B, remaining: 1 },
      C,
      vial(4, "D", { remaining: 3.33 }),
    ];
    const mixes = [mix("A", "B"), mix("A", "C"), mix("A", "D")];
    expect(namesOf(doseMixes(mixes, vials, VOLUME))).toEqual([
      "A+D",
      "A+C",
      "A+B",
    ]);
  });

  it("drops a mix whose flavor left the list", () => {
    expect(doseMixes([mix("A", "B")], [A], VOLUME)).toEqual([]);
  });
});

describe("readMixes", () => {
  const FLAVORS = [A, B, C, vial(4, "D"), vial(5, "E")];
  const answer = (...parts: [number, number][]): MixAnswer => ({
    flavors: parts.map(([id, share]) => ({ id, share })),
    reason: "Accord.",
  });
  const read = (...answers: MixAnswer[]) => readMixes(answers, FLAVORS, A);

  it("keeps the mixes that follow the rules", () => {
    const mixes = read(
      answer([1, 50], [2, 50]),
      answer([2, 50], [3, 50]),
      answer([1, 60], [9, 40]),
      answer([3, 30], [1, 70]),
      answer([1, 40], [4, 30], [5, 30])
    );
    expect(namesOf(mixes)).toEqual(["A+B", "C+A", "A+D+E"]);
  });

  it.each([
    ["shares over 100 %", answer([1, 60], [2, 60])],
    ["shares under 100 %", answer([1, 40], [2, 40])],
    ["a single flavor", answer([1, 100])],
    ["four flavors", answer([1, 25], [2, 25], [3, 25], [4, 25])],
    ["the same flavor twice", answer([1, 50], [1, 50])],
    ["a share of nothing", answer([1, 100], [2, 0])],
    ["a negative share", answer([1, 120], [2, -20])],
  ])("leaves out %s", (_, wrong) => {
    expect(read(wrong)).toEqual([]);
  });

  it("evens out shares that were rounded", () => {
    const [{ flavors }] = read(answer([1, 33], [2, 33], [3, 33]));
    expect(flavors.reduce((sum, { share }) => sum + share, 0)).toBeCloseTo(100);
  });

  it("keeps three mixes, all different", () => {
    const mixes = read(
      answer([1, 50], [2, 50]),
      answer([2, 40], [1, 60]),
      answer([1, 50], [3, 50]),
      answer([1, 50], [4, 50]),
      answer([1, 50], [5, 50])
    );
    expect(namesOf(mixes)).toEqual(["A+B", "A+C", "A+D"]);
  });
});

describe("drawFlavor", () => {
  it("only draws what is left and has known tastes", () => {
    const vials = [
      { ...A, remaining: 0 },
      B,
      C,
      vial(4, "Pas encore cherché"),
    ];
    const flavors = listTastedFlavors(vials, [
      { name: "A", brand: "", tastes: "fraise" },
      { name: "B", brand: "", tastes: "" },
      { name: "c", brand: "", tastes: "citron" },
    ]);
    expect(flavors.map(({ name }) => name)).toEqual(["A", "C"]);
    for (const random of [0, 0.5, 0.999]) {
      expect(drawFlavor(flavors, () => random)?.name).toBe("C");
    }
  });

  it("can draw each of them, or none", () => {
    const flavors = listTastedFlavors(
      [A, B],
      [
        { name: "A", brand: "", tastes: "fraise" },
        { name: "B", brand: "", tastes: "citron" },
      ]
    );
    expect(drawFlavor(flavors, () => 0)?.name).toBe("A");
    expect(drawFlavor(flavors, () => 0.999)?.name).toBe("B");
    expect(drawFlavor([])).toBeUndefined();
  });
});

describe("summarizeMixes", () => {
  const bottle = (
    verdict: "liked" | "failed" | null,
    finished: number,
    names: string[],
    is_proposed = true
  ): Bottle => ({
    id: 1,
    key: "",
    confirmed_at: 0,
    proposed_volume: 50,
    volume: 50,
    nicotine: 3,
    is_proposed,
    rating: verdict && { verdict, comment: "" },
    ingredients: names.map((name, index) => ({
      kind: "flavor",
      name,
      brand: "",
      volume: 3,
      finished_vials: index === 0 ? finished : 0,
    })),
  });

  it("counts the vials that failed mixes did not waste", () => {
    expect(
      summarizeMixes([
        bottle("liked", 1, ["A", "B"]),
        bottle("failed", 1, ["A", "C"]),
      ])
    ).toEqual({ liked: 1, failed: 1, finishedVials: 1 });
  });

  it("counts a mix once, and only the proposed ones", () => {
    expect(
      summarizeMixes([
        bottle("liked", 0, ["A", "B"]),
        bottle("liked", 2, ["B", "A"]),
        bottle(null, 1, ["A", "D"]),
        bottle("failed", 4, ["A", "C"], false),
      ])
    ).toEqual({ liked: 1, failed: 0, finishedVials: 3 });
  });
});

describe("isSameMix", () => {
  const MIX = [
    { name: "A", brand: "", dosage: 6 },
    { name: "B", brand: "", dosage: 7 },
  ];
  const line = (name: string, dosage: number) => ({
    stock: { name, brand: "" },
    dosage,
  });

  it("compares the flavors and the dosages, in any order", () => {
    expect(isSameMix([line("B", 7), line("A", 6)], MIX)).toBe(true);
    expect(isSameMix([line("A", 6), line("B", 8)], MIX)).toBe(false);
    expect(isSameMix([line("A", 6)], MIX)).toBe(false);
    expect(isSameMix([line("A", 6), line("B", 7), line("C", 1)], MIX)).toBe(
      false
    );
    expect(isSameMix([line("A", 6), { stock: null, dosage: 7 }], MIX)).toBe(
      false
    );
  });
});
