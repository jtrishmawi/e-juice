// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTiltFilter, getPhoneAngle, listenToGestures } from "./gestures";

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

/**
 * What a phone held upright measures when it leans to the right. As Android
 * says it: 9.8 upwards at rest, so towards its left side once it leans right.
 */
const lean = (degrees: number) => ({
  x: -9.8 * Math.sin(toRadians(degrees)),
  y: 9.8 * Math.cos(toRadians(degrees)),
});

describe("getPhoneAngle", () => {
  it.each([0, 20, -20])("finds that the phone leans by %i degrees", (angle) => {
    expect(toDegrees(getPhoneAngle(lean(angle), 0))).toBeCloseTo(angle);
  });

  it("does not jump when the phone is almost flat", () => {
    // Its real angle would be 90 degrees, one way then the other.
    expect(toDegrees(getPhoneAngle({ x: 0.1, y: 0 }, 0))).toBeCloseTo(-2, 0);
    expect(toDegrees(getPhoneAngle({ x: -0.1, y: 0 }, 0))).toBeCloseTo(2, 0);
  });

  it("follows the page when it turns with the phone", () => {
    // Turned to the left, its right side is up.
    expect(getPhoneAngle({ x: 9.8, y: 0 }, 90)).toBeCloseTo(0);
    // Its top, on the left of the page, is then a bit higher.
    expect(toDegrees(getPhoneAngle({ x: 9.2, y: 3.35 }, 90))).toBeCloseTo(20, 0);
    expect(getPhoneAngle({ x: -9.8, y: 0 }, 270)).toBeCloseTo(0);
  });
});

describe("createTiltFilter", () => {
  /** Sends an angle every 20 ms. */
  const play = (
    filter: ReturnType<typeof createTiltFilter>,
    from: number,
    to: number,
    getAngle: (time: number) => number
  ) => {
    const results: number[] = [];
    for (let time = from; time < to; time += 20) {
      results.push(toDegrees(filter(toRadians(getAngle(time)), time)));
    }
    return results;
  };
  const tremble = (time: number) => Math.sin(time / 30);

  it("ignores a hand that trembles, at any angle", () => {
    expect(
      play(createTiltFilter(), 0, 10_000, (time) => 20 + tremble(time))
    ).toEqual(Array(500).fill(0));
  });

  it("gives the angle while it moves, then 0 after 2 seconds", () => {
    const filter = createTiltFilter();
    play(filter, 0, 3000, tremble);

    const moving = play(filter, 3000, 3500, (time) => (time - 3000) / 25);
    expect(moving.at(-1)).toBeCloseTo(19.2);

    const held = play(filter, 3500, 8000, (time) => 20 + tremble(time));
    // 1.8 s later it still leans, 2.2 s later it does not.
    expect(held[90]).toBeGreaterThan(18);
    expect(held.slice(110).every((angle) => angle === 0)).toBe(true);
  });
});

describe("listenToGestures", () => {
  const handlers = { onLean: vi.fn(), onTilt: vi.fn(), onShake: vi.fn() };
  let element: HTMLElement;
  let stop: () => void;

  const point = (type: string, x: number, y = 0, init: PointerEventInit = {}) =>
    element.dispatchEvent(
      new PointerEvent(type, {
        clientX: x,
        clientY: y,
        pointerId: 1,
        isPrimary: true,
        buttons: type === "pointerup" ? 0 : 1,
        ...init,
      })
    );
  /** jsdom has no DeviceMotionEvent. */
  const move = (data: object) =>
    window.dispatchEvent(Object.assign(new Event("devicemotion"), data));

  beforeEach(() => {
    element = document.createElement("div");
    // Nor pointer capture.
    element.setPointerCapture = vi.fn();
    vi.stubGlobal("screen", {});
    stop = listenToGestures(element, handlers);
  });

  afterEach(() => {
    stop();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("leans with the finger, by 30 degrees at most, then lets go", () => {
    point("pointerdown", 100);
    point("pointermove", 140);
    expect(handlers.onLean.mock.lastCall?.[0]).toBeGreaterThan(0.1);
    point("pointermove", 900);
    expect(toDegrees(handlers.onLean.mock.lastCall?.[0])).toBeCloseTo(30);
    point("pointermove", -900);
    expect(toDegrees(handlers.onLean.mock.lastCall?.[0])).toBeCloseTo(-30);

    point("pointerup", -900);
    expect(handlers.onLean).toHaveBeenLastCalledWith(undefined);
    handlers.onLean.mockClear();
    point("pointermove", 100);
    expect(handlers.onLean).not.toHaveBeenCalled();
  });

  it("leaves the page scroll from top to bottom", () => {
    point("pointerdown", 100, 100);
    point("pointermove", 104, 112);
    point("pointermove", 110, 130);
    point("pointercancel", 110, 130);
    expect(handlers.onLean).not.toHaveBeenCalled();
  });

  it("does not follow a mouse released elsewhere, nor another button", () => {
    point("pointerdown", 100);
    point("pointermove", 200, 0, { buttons: 0 });
    point("pointermove", 300);
    point("pointerdown", 100, 0, { button: 2 });
    point("pointermove", 200);
    expect(handlers.onLean).not.toHaveBeenCalled();
  });

  it("follows a new finger when the end of the last one was missed", () => {
    point("pointerdown", 100);

    point("pointerdown", 100, 0, { pointerId: 2 });
    // Not the second finger of the same hand.
    point("pointerdown", 100, 0, { pointerId: 3, isPrimary: false });
    point("pointermove", 200, 0, { pointerId: 3, isPrimary: false });
    expect(handlers.onLean).not.toHaveBeenCalled();
    point("pointermove", 200, 0, { pointerId: 2 });
    expect(handlers.onLean).toHaveBeenCalledOnce();
  });

  it("tells a shake above 15 m/s², without gravity", () => {
    const still = { ...lean(0), z: 0 };
    move({
      accelerationIncludingGravity: still,
      acceleration: { x: 0, y: 0, z: 0 },
    });
    move({
      accelerationIncludingGravity: { ...still, x: 14 },
      acceleration: { x: 14, y: 0, z: 0 },
    });
    expect(handlers.onShake).not.toHaveBeenCalled();
    move({
      accelerationIncludingGravity: { ...still, x: -16 },
      acceleration: { x: -16, y: 0, z: 0 },
    });
    expect(handlers.onShake).toHaveBeenCalledExactlyOnceWith(-1);
    // Shaken upright, it never leaned.
    expect(handlers.onTilt.mock.calls.flat()).toEqual([0, 0, 0]);
  });

  it("shakes in the direction of the page when it turns", () => {
    vi.stubGlobal("screen", { orientation: { angle: 90 } });
    move({
      accelerationIncludingGravity: { x: 9.8, y: 16, z: 0 },
      acceleration: { x: 0.1, y: 16, z: 0 },
    });
    expect(handlers.onShake).toHaveBeenCalledExactlyOnceWith(-1);
  });

  it("does nothing without a sensor", () => {
    move({ accelerationIncludingGravity: null, acceleration: null });
    move({
      accelerationIncludingGravity: { x: null, y: null, z: null },
      acceleration: { x: null, y: null, z: null },
    });
    expect(handlers.onTilt).not.toHaveBeenCalled();
    expect(handlers.onShake).not.toHaveBeenCalled();

    // A phone without a gyroscope only gives the first one.
    move({ accelerationIncludingGravity: { ...lean(0), z: 0 } });
    move({ accelerationIncludingGravity: { ...lean(20), z: 0 } });
    expect(toDegrees(handlers.onTilt.mock.lastCall?.[0])).toBeCloseTo(20);
  });

  it("stops listening", () => {
    stop();
    point("pointerdown", 100);
    point("pointermove", 200);
    move({ accelerationIncludingGravity: { ...lean(0), z: 0 } });
    expect(handlers.onLean).not.toHaveBeenCalled();
    expect(handlers.onTilt).not.toHaveBeenCalled();
  });
});
