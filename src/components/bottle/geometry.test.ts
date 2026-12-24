import { describe, expect, it } from "vitest";
import { placeLabels, toViewHeight } from "./geometry";

describe("toViewHeight", () => {
  it("leaves room for the shadow below and the neck above", () => {
    // In a drawing of 480: the body goes from 42 to 342.
    expect(toViewHeight(0) * 480).toBeCloseTo(42);
    expect(toViewHeight(0.5) * 480).toBeCloseTo(192);
    expect(toViewHeight(1) * 480).toBeCloseTo(342);
  });
});

describe("placeLabels", () => {
  const place = (levels: number[], available: number, height = 40) =>
    placeLabels(
      levels.map((level) => ({ level, height })),
      available
    );

  it("centers each label on its level when there is room", () => {
    expect(place([50, 150, 300], 400)).toEqual([30, 130, 280]);
  });

  it("moves up the labels of close levels", () => {
    expect(place([50, 60, 70], 400)).toEqual([30, 78, 126]);
  });

  it("keeps the labels between the bottom and the top", () => {
    expect(place([5, 380, 390], 400)).toEqual([0, 312, 360]);
  });

  it("never puts a label over another when they do not fit", () => {
    // 5 labels of 40 and 4 gaps of 8.
    expect(place([10, 90, 95, 98, 100], 100)).toEqual([0, 48, 96, 144, 192]);
  });
});
