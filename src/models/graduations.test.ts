import { describe, expect, it } from "vitest";
import { describeLevel, getGraduations } from "./graduations";

describe("getGraduations", () => {
  it("marks every 10 mL up to the size of the bottle", () => {
    expect(getGraduations(75)).toEqual([10, 20, 30, 40, 50, 60, 70]);
    expect(getGraduations(30)).toEqual([10, 20, 30]);
    expect(getGraduations(9)).toEqual([]);
  });

  it("does not draw an endless scale for a mistyped size", () => {
    expect(getGraduations(500)).toHaveLength(50);
    expect(getGraduations(501)).toEqual([]);
    expect(getGraduations(1e9)).toEqual([]);
  });
});

describe("describeLevel", () => {
  it.each([
    [9.33, "juste avant 10"],
    [19.33, "juste avant 20"],
    [10, "à 10"],
    [10.04, "à 10"],
    [10.1, "juste après 10"],
    // 2 mL is still near, 2.1 is not.
    [8, "juste avant 10"],
    [7.9, "entre 0 et 10"],
    [12, "juste après 10"],
    [12.1, "entre 10 et 20"],
    [66.67, "entre 60 et 70"],
    [1, "entre 0 et 10"],
    [75, "après 70"],
    [71, "juste après 70"],
    [75.1, "dépasse la bouteille"],
  ])("places %d mL in a 75 mL bottle: %s", (level, expected) => {
    expect(describeLevel(level, 75)).toBe(expected);
  });

  it("only names marks the bottle has", () => {
    expect(describeLevel(79, 79)).toBe("après 70");
    expect(describeLevel(79, 80)).toBe("juste avant 80");
    // Displayed as 30 mL, but the last mark is 20.
    expect(describeLevel(29.97, 29.97)).toBe("après 20");
  });

  it("says so when the bottle has no marks", () => {
    expect(describeLevel(5, 9)).toBe("sans repère");
    expect(describeLevel(66.67, 1500)).toBe("sans repère");
    expect(describeLevel(10, 9)).toBe("dépasse la bouteille");
  });
});
