// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Recipe } from "@/models/Recipe";
import { Bottle } from "./bottle";
import type { Frame } from "./bottle/motion";
import { startRenderer } from "./bottle/renderer";

vi.mock("./bottle/renderer", () => ({ startRenderer: vi.fn() }));

type Callbacks = Parameters<typeof startRenderer>[1];

const draw = vi.fn<(frame: Frame, isDark: boolean) => void>();
const cancelRenderer = vi.fn();
let renderer: Callbacks;
let isMotionReduced: boolean;
let showOnScreen: (isIntersecting: boolean) => void;

const getSteps = (dosages: number[]) => {
  const recipe = Recipe({
    bottle_size: 75,
    boosters: 1,
    base_vg_percentage: 50,
    batch_nicotin_concentration: 3,
    nicotin_concentration: 20,
    nicotin_vg_percentage: 50,
    flavors: dosages.map((dosage, index) => ({
      name: `Arome ${index + 1}`,
      dosage,
      vg_percentage: 50,
    })),
  });
  if (recipe.error) throw new Error(recipe.error);
  return recipe.steps;
};

const renderBottle = (dosages = [14], bottleSize = 75) =>
  render(<Bottle steps={getSteps(dosages)} bottleSize={bottleSize} />);

const makeReady = () => act(() => renderer.onReady({ draw }));
const wait = (milliseconds: number) =>
  act(() => vi.advanceTimersByTime(milliseconds));

const still = () => document.querySelector("[data-still-bottle]");
const layers = () =>
  Array.from(
    document.querySelectorAll<SVGElement>("[data-layer]"),
    ({ dataset }) => Number(dataset.top)
  );
const lastFrame = () => draw.mock.lastCall?.[0];

beforeEach(() => {
  vi.useFakeTimers();
  isMotionReduced = false;
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("reduced-motion") && isMotionReduced,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: () => void) {}
      observe() {
        this.callback();
      }
      disconnect() {}
    }
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(
        private callback: (entries: { isIntersecting: boolean }[]) => void
      ) {}
      observe() {
        showOnScreen = (isIntersecting) => this.callback([{ isIntersecting }]);
        showOnScreen(true);
      }
      disconnect() {}
    }
  );
  vi.mocked(startRenderer).mockImplementation((_, callbacks) => {
    renderer = callbacks;
    return cancelRenderer;
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("Bottle", () => {
  it("shows the recipe and an empty bottle until the animation is ready", () => {
    renderBottle();

    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(still()).toBeTruthy();
    expect(layers()).toEqual([]);

    wait(1000);
    makeReady();
    expect(still()).toBeNull();
    wait(1500);
    expect(lastFrame()?.stream).toBeDefined();
    wait(8000);
    expect(lastFrame()?.level).toBeCloseTo(66.67 / 75);
  });

  it("stays still when the animation takes more than 2 seconds", () => {
    renderBottle();

    wait(2000);
    expect(layers().at(-1)).toBeCloseTo(66.67 / 75);

    // Too late, until the page is opened again.
    makeReady();
    wait(1000);
    expect(still()).toBeTruthy();
    expect(draw).not.toHaveBeenCalled();
  });

  it("shows the still bottle when the animation cannot start or stops", () => {
    const { rerender } = renderBottle();
    makeReady();
    wait(1500);

    act(() => renderer.onFail());
    expect(layers()).toHaveLength(3);
    expect(layers()[0]).toBeCloseTo(9.33 / 75);

    // It still follows the recipe.
    rerender(<Bottle steps={getSteps([3])} bottleSize={75} />);
    expect(layers()[0]).toBeCloseTo(2 / 75);
  });

  it("does not move when the device asks for less motion", () => {
    isMotionReduced = true;
    renderBottle();

    expect(startRenderer).not.toHaveBeenCalled();
    expect(layers()).toHaveLength(3);
  });

  it("stops drawing when it goes away, or once motion is reduced", () => {
    const { rerender, unmount } = renderBottle();
    makeReady();
    wait(1500);

    isMotionReduced = true;
    rerender(<Bottle steps={getSteps([14])} bottleSize={75} />);
    expect(cancelRenderer).toHaveBeenCalledOnce();
    expect(layers()).toHaveLength(3);
    draw.mockClear();
    wait(1000);
    expect(draw).not.toHaveBeenCalled();
    unmount();

    isMotionReduced = false;
    cancelRenderer.mockClear();
    const other = renderBottle();
    makeReady();
    wait(500);
    other.unmount();
    expect(cancelRenderer).toHaveBeenCalledOnce();
    draw.mockClear();
    wait(1000);
    expect(draw).not.toHaveBeenCalled();
  });

  const lean = () =>
    Number(
      document
        .querySelector<HTMLElement>("[data-body]")
        ?.parentElement?.parentElement?.style.getPropertyValue("--lean")
    );
  const drag = () => {
    const body = document.querySelector<HTMLElement>("[data-body]");
    if (!body) throw new Error("No bottle");
    body.setPointerCapture = () => {};
    const init = {
      pointerId: 1,
      isPrimary: true,
      buttons: 1,
      bubbles: true,
    };
    act(() => {
      body.dispatchEvent(new PointerEvent("pointerdown", init));
      body.dispatchEvent(
        new PointerEvent("pointermove", { ...init, clientX: 80 })
      );
    });
  };
  const movePhone = (x: number) =>
    window.dispatchEvent(
      Object.assign(new Event("devicemotion"), {
        accelerationIncludingGravity: { x, y: 9.8, z: 0 },
      })
    );

  it("leans with the finger, and stops if the drawing does", () => {
    renderBottle();
    makeReady();
    wait(13000);

    drag();
    wait(3000);
    expect(lean()).toBeCloseTo(0.4);
    expect(lastFrame()?.slope).toBeGreaterThan(0.4);

    act(() => renderer.onFail());
    expect(lean()).toBe(0);
    drag();
    wait(1000);
    expect(lean()).toBe(0);
  });

  it("draws again only when the phone really moves", () => {
    renderBottle();
    makeReady();
    wait(13000);
    vi.stubGlobal("screen", {});
    movePhone(0);
    draw.mockClear();

    movePhone(0.2);
    wait(1000);
    expect(draw).not.toHaveBeenCalled();

    movePhone(-3);
    wait(1000);
    expect(lastFrame()?.slope).toBeGreaterThan(0.1);
  });

  it("does not follow gestures when the device asks for less motion", () => {
    isMotionReduced = true;
    renderBottle();
    drag();
    movePhone(0);
    movePhone(-3);
    wait(1000);
    expect(lean()).toBe(0);
    expect(draw).not.toHaveBeenCalled();
  });

  it("draws nothing once at rest, or while it is hidden", () => {
    const { rerender } = renderBottle();
    makeReady();
    wait(1500);

    showOnScreen(false);
    const drawn = draw.mock.calls.length;
    const level = lastFrame()?.level;
    wait(5000);
    expect(draw).toHaveBeenCalledTimes(drawn);

    // Goes on from where it was.
    showOnScreen(true);
    wait(50);
    expect(lastFrame()?.level).toBeCloseTo(level ?? NaN, 1);
    expect(lastFrame()?.level).toBeLessThan(0.8);

    const visibility = vi.spyOn(document, "visibilityState", "get");
    visibility.mockReturnValue("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    draw.mockClear();
    wait(5000);
    expect(draw).not.toHaveBeenCalled();
    visibility.mockRestore();
    document.dispatchEvent(new Event("visibilitychange"));

    wait(13000);
    draw.mockClear();
    wait(5000);
    expect(draw).not.toHaveBeenCalled();

    rerender(<Bottle steps={getSteps([10])} bottleSize={75} />);
    wait(3000);
    expect(lastFrame()?.stream).toBeUndefined();
    expect(lastFrame()?.layers[0].top).toBeCloseTo(6.67 / 75);
  });

  it("links each level to its mark, in the color of its layer", () => {
    isMotionReduced = true;
    // jsdom has no layout: the drawing is 480 high and each label 40.
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
      function (this: HTMLElement) {
        if (this.dataset.stage !== undefined) return 480;
        return this.tagName === "LI" ? 40 : 0;
      }
    );
    renderBottle([7.5, 3, 2]);

    const heights = Array.from(
      document.querySelectorAll("[data-line] path"),
      (path) => Number(path.getAttribute("d")?.match(/^M\S+ -([\d.]+)/)?.[1])
    );
    // 5, 7, 8.33, 18.33 and 66.67 mL of 75, between 42 and 342.
    [62, 70, 75.33, 115.33, 308.67].forEach((height, index) =>
      expect(heights[index]).toBeCloseTo(height, 1)
    );

    const colors = (selector: string, attribute: string) =>
      Array.from(document.querySelectorAll(selector), (element) =>
        element.getAttribute(attribute)
      );
    const drawn = colors("[data-layer]", "fill");
    expect(new Set(drawn).size).toBe(5);
    expect(colors("[data-line] path", "stroke")).toEqual(drawn);
    expect(colors("[data-line]", "data-line")).toEqual([
      "Arome 1",
      "Arome 2",
      "Arome 3",
      "Booster",
      "Base",
    ]);
  });

  it("does not draw an ingredient of 0,0 mL", () => {
    isMotionReduced = true;
    renderBottle([14, 0]);

    expect(layers()).toHaveLength(3);
    expect(document.querySelectorAll("[data-line]")).toHaveLength(3);
  });

  it("stops at the top of a bottle that is too small", () => {
    renderBottle([14], 30);
    makeReady();
    wait(12000);

    expect(lastFrame()?.level).toBeCloseTo(1);
    expect(lastFrame()?.layers).toHaveLength(3);
  });
});
