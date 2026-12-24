// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startRenderer } from "./renderer";

const callbacks = { onReady: vi.fn(), onFail: vi.fn() };

/** Accepts every call, and links the program or not. */
const createCanvas = ({ isLinked = true } = {}) => {
  const gl = {
    getExtension: () => null,
    getProgramParameter: () => isLinked,
  };
  const canvas = document.createElement("canvas");
  vi.spyOn(canvas, "getContext").mockReturnValue(
    new Proxy(gl, {
      get: (target, name) => Reflect.get(target, name) ?? (() => ({})),
    }) as unknown as WebGL2RenderingContext
  );
  return canvas;
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("startRenderer", () => {
  it("fails without WebGL 2", () => {
    const canvas = document.createElement("canvas");
    vi.spyOn(canvas, "getContext").mockReturnValue(null);

    startRenderer(canvas, callbacks);

    expect(callbacks.onFail).toHaveBeenCalledOnce();
  });

  it("fails when the graphics card refuses the program", () => {
    startRenderer(createCanvas({ isLinked: false }), callbacks);
    vi.runAllTimers();

    expect(callbacks.onFail).toHaveBeenCalledOnce();
    expect(callbacks.onReady).not.toHaveBeenCalled();
  });

  it("fails when the context is lost once ready", () => {
    const canvas = createCanvas();
    startRenderer(canvas, callbacks);
    vi.runAllTimers();
    expect(callbacks.onReady).toHaveBeenCalledOnce();
    expect(callbacks.onFail).not.toHaveBeenCalled();

    canvas.dispatchEvent(new Event("webglcontextlost"));
    expect(callbacks.onFail).toHaveBeenCalledOnce();
  });

  it("calls nothing once cancelled", () => {
    const canvas = createCanvas();
    startRenderer(canvas, callbacks)();
    vi.runAllTimers();
    canvas.dispatchEvent(new Event("webglcontextlost"));

    expect(callbacks.onReady).not.toHaveBeenCalled();
    expect(callbacks.onFail).not.toHaveBeenCalled();
  });
});
