import { describe, expect, it } from "vitest";
import { sortVials, Vial } from "./Vial";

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

describe("sortVials", () => {
  it("moves a flavor to the past ones once its last vial is empty", () => {
    const empty = vial({ remaining: 0 });
    const full = vial({ name: "fraise" });

    expect(sortVials([empty, full])).toEqual({ available: [full], past: [] });
    expect(sortVials([empty])).toEqual({ available: [], past: [empty] });
  });

  it("lists a past flavor once, from its most recent vial", () => {
    const old = vial({ remaining: 0, dosage: 10 });
    const recent = vial({ remaining: 0, dosage: 12 });
    expect(sortVials([recent, old]).past).toEqual([recent]);
  });

  it("tells the same name of two brands apart", () => {
    const empty = vial({ remaining: 0 });
    const other = vial({ brand: "Pulp" });
    expect(sortVials([empty, other])).toEqual({
      available: [other],
      past: [empty],
    });
  });

  it("sorts by name, the emptiest vial first", () => {
    const peach = vial({ name: "Pêche" });
    const full = vial({ name: "Épices" });
    const started = vial({ name: "Épices", remaining: 5 });
    expect(sortVials([peach, full, started]).available).toEqual([
      started,
      full,
      peach,
    ]);
  });
});
