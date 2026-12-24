import { describe, expect, it } from "vitest";
import { createMotion, Frame, LiquidLayer } from "./motion";

const layer = (id: number, share: number): LiquidLayer => ({
  id,
  color: `#00000${id}`,
  share,
});

const RECIPE = [layer(0, 0.12), layer(8, 0.13), layer(9, 0.63)];

const FRAME = 1 / 60;

type Motion = ReturnType<typeof createMotion>;

/** Plays until `until`, or for 30 seconds, and gives every frame. */
const play = (
  motion: Motion,
  until: (frame: Frame, seconds: number) => boolean
) => {
  const frames: (Frame & { seconds: number })[] = [];
  for (let seconds = FRAME; seconds < 30; seconds += FRAME) {
    motion.advance(FRAME);
    const frame = motion.getFrame();
    frames.push({ ...frame, seconds });
    if (until(frame, seconds)) break;
  }
  return frames;
};
const playToRest = (motion: Motion) => play(motion, () => motion.isResting());

const pourAll = (layers = RECIPE) => {
  const motion = createMotion();
  motion.setLayers(layers);
  playToRest(motion);
  return motion;
};

const tops = (motion: Motion) =>
  motion.getFrame().layers.map(({ top }) => Math.round(top * 1000) / 1000);

describe("createMotion", () => {
  it("pours the ingredients one after the other, with the cap off", () => {
    const motion = createMotion();
    motion.setLayers(RECIPE);
    expect(motion.getFrame()).toMatchObject({ level: 0, cap: 0, layers: [] });

    const frames = playToRest(motion);
    const poured = frames.flatMap(({ stream }) => stream?.color ?? []);
    expect(poured.filter((color, i) => color !== poured[i - 1])).toEqual([
      "#000000",
      "#000008",
      "#000009",
    ]);
    const first = frames.find(({ stream }) => stream);
    expect(first?.cap).toBeGreaterThan(0);
    for (const { stream, cap, seconds } of frames) {
      if (stream && seconds > 0.5) expect(cap).toBe(1);
    }
    expect(motion.getFrame()).toMatchObject({ cap: 0, impact: 0, waves: 0 });
    expect(tops(motion)).toEqual([0.12, 0.25, 0.88]);
  });

  it("raises the level only while the liquid reaches the surface", () => {
    const motion = createMotion();
    motion.setLayers(RECIPE);

    let previous = 0;
    for (const { level, impact, stream } of playToRest(motion)) {
      expect(level).toBeGreaterThanOrEqual(previous);
      if (level > previous) expect(impact).toBeGreaterThan(0);
      // Still falling from the neck.
      if (stream && stream.elapsed < 0.2) expect(level).toBe(previous);
      previous = level;
    }
    expect(previous).toBeCloseTo(0.88);
  });

  it.each([1, 3, 5, 10, 24])(
    "pours %i ingredients in 8 seconds, then stops within 5",
    (count) => {
      const motion = createMotion();
      motion.setLayers(
        Array.from({ length: count }, (_, id) => layer(id, 0.9 / count))
      );

      const frames = playToRest(motion);
      const end = frames.findLast(({ stream }) => stream)?.seconds ?? 0;
      expect(end).toBeGreaterThan(0.5);
      expect(end).toBeLessThanOrEqual(8);
      expect(frames[frames.length - 1].seconds - end).toBeLessThan(5);
      expect(motion.getFrame().level).toBeCloseTo(0.9);
    }
  );

  it.each([1 / 30, 1 / 40, 0.2])(
    "keeps the time of the pour with an image every %f s",
    (interval) => {
      const motion = createMotion();
      motion.setLayers(
        Array.from({ length: 24 }, (_, id) => layer(id, 0.9 / 24))
      );
      let seconds = 0;
      do {
        motion.advance(interval);
        seconds += interval;
      } while (
        (seconds < 1 || motion.getFrame().stream) &&
        seconds < 30
      );
      expect(seconds).toBeLessThanOrEqual(8.001);
      expect(motion.getFrame().level).toBeCloseTo(0.9);
    }
  );

  it("slides to a new recipe without pouring it", () => {
    const motion = pourAll();

    motion.setLayers([layer(0, 0.08), layer(8, 0.13), layer(9, 0.67)]);
    const frames = playToRest(motion);

    expect(frames.some(({ stream }) => stream)).toBe(false);
    const heights = frames.map(({ layers }) => layers[0].top);
    expect(heights[0]).toBeGreaterThan(0.11);
    expect(heights.every((top, i) => i === 0 || top <= heights[i - 1])).toBe(
      true
    );
    expect(tops(motion)).toEqual([0.08, 0.21, 0.88]);
    expect(frames[frames.length - 1].seconds).toBeLessThan(5);
  });

  it("slides from what is already poured when the recipe changes", () => {
    const motion = createMotion();
    motion.setLayers(RECIPE);
    play(motion, ({ level }) => level > 0.4);
    const { level } = motion.getFrame();

    motion.setLayers([layer(0, 0.08), layer(8, 0.13), layer(9, 0.67)]);
    const frames = playToRest(motion);

    expect(frames[0].level).toBeGreaterThanOrEqual(level);
    expect(frames[0].level).toBeLessThan(level + 0.05);
    expect(frames.some(({ stream }) => stream)).toBe(false);
    expect(tops(motion)).toEqual([0.08, 0.21, 0.88]);
  });

  it("is not disturbed by the same recipe", () => {
    const motion = createMotion();
    motion.setLayers(RECIPE);
    play(motion, ({ level }) => level > 0.4);

    motion.setLayers(RECIPE.map((same) => ({ ...same })));
    expect(motion.getFrame().stream).toBeDefined();

    playToRest(motion);
    motion.setLayers(RECIPE.map((same) => ({ ...same })));
    expect(motion.isResting()).toBe(true);
  });

  it("grows a new flavor from nothing, in its place", () => {
    const motion = pourAll();

    motion.setLayers([
      layer(0, 0.12),
      layer(1, 0.05),
      layer(8, 0.13),
      layer(9, 0.58),
    ]);
    const [first] = playToRest(motion);

    expect(first.layers.map(({ color }) => color)).toEqual([
      "#000000",
      "#000001",
      "#000008",
      "#000009",
    ]);
    expect(first.layers[1].top - first.layers[0].top).toBeLessThan(0.01);
    expect(tops(motion)).toEqual([0.12, 0.17, 0.3, 0.88]);

    // And back to nothing.
    motion.setLayers(RECIPE);
    playToRest(motion);
    expect(tops(motion)).toEqual([0.12, 0.25, 0.88]);
  });

  it("empties without a recipe, then fills up without pouring", () => {
    const motion = pourAll();

    motion.setLayers([]);
    playToRest(motion);
    expect(motion.getFrame()).toMatchObject({ level: 0, layers: [] });

    motion.setLayers(RECIPE);
    const frames = playToRest(motion);
    expect(frames.some(({ stream }) => stream)).toBe(false);
    expect(tops(motion)).toEqual([0.12, 0.25, 0.88]);
  });

  const DEGREE = Math.PI / 180;

  it.each([30, -30])("leans by %i degrees with a level surface", (degrees) => {
    const motion = pourAll();

    motion.lean(degrees * DEGREE);
    const frames = playToRest(motion);
    // Held there, nothing moves any more.
    expect(frames[frames.length - 1].seconds).toBeLessThan(5);
    const { lean, slope, level } = motion.getFrame();
    expect(lean).toBeCloseTo(degrees * DEGREE);
    // Leaning right lowers the right side: the liquid goes up there.
    expect(slope).toBeCloseTo(degrees > 0 ? 0.577 : -0.577, 2);
    expect(level).toBeCloseTo(0.88);
    for (const frame of frames) {
      expect(Math.abs(frame.lean)).toBeLessThanOrEqual(30 * DEGREE + 1e-9);
    }
  });

  it("stands up again when released, and sloshes for a while", () => {
    const motion = pourAll();
    motion.lean(30 * DEGREE);
    playToRest(motion);

    motion.lean(undefined);
    const frames = playToRest(motion);
    expect(Math.min(...frames.map(({ slope }) => slope))).toBeLessThan(-0.1);
    expect(Math.max(...frames.map(({ waves }) => waves))).toBeGreaterThan(0.02);
    const { seconds } = frames[frames.length - 1];
    expect(seconds).toBeGreaterThan(1);
    expect(seconds).toBeLessThan(5);
    expect(motion.getFrame()).toMatchObject({ lean: 0, slope: 0, waves: 0 });
    expect(tops(motion)).toEqual([0.12, 0.25, 0.88]);
  });

  it("levels the liquid with the phone, without leaning the bottle", () => {
    const motion = pourAll();

    motion.tilt(20 * DEGREE);
    playToRest(motion);
    expect(motion.getFrame().slope).toBeCloseTo(0.364, 2);
    expect(motion.getFrame().lean).toBe(0);

    // Still again: 2 of the 5 seconds went by to know it.
    motion.tilt(0);
    const frames = playToRest(motion);
    expect(frames[frames.length - 1].seconds).toBeLessThan(3);
    expect(motion.getFrame().slope).toBe(0);
  });

  it("adds the angles of the bottle and of the phone, up to 30 degrees", () => {
    const motion = pourAll();
    motion.lean(20 * DEGREE);
    motion.tilt(20 * DEGREE);
    playToRest(motion);
    expect(motion.getFrame().slope).toBeCloseTo(0.577, 2);
  });

  it("stirs when shaken, then calms down within 5 seconds", () => {
    const motion = pourAll();
    const colors = motion.getFrame().layers.map(({ color }) => color);

    motion.shake(1);
    const frames = playToRest(motion);
    expect(frames[0].bubbles).toBeGreaterThan(0.9);
    expect(Math.max(...frames.map(({ slope }) => slope))).toBeGreaterThan(0.1);
    for (const { layers } of frames) {
      expect(layers.map(({ color }) => color)).toEqual(colors);
    }
    expect(frames[frames.length - 1].seconds).toBeLessThan(5);
  });

  it("pours the first recipe, even when it comes late", () => {
    const motion = createMotion();
    motion.setLayers([]);
    expect(motion.isResting()).toBe(true);

    motion.setLayers(RECIPE);
    expect(playToRest(motion).some(({ stream }) => stream)).toBe(true);
  });
});
