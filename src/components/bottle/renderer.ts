import { BODY_HEIGHT } from "./geometry";
import type { Frame } from "./motion";
import { FRAGMENT_SHADER, MAX_LAYERS, VERTEX_SHADER } from "./shader";

export interface Renderer {
  draw: (frame: Frame, isDark: boolean) => void;
}

/** From KHR_parallel_shader_compile. */
const COMPLETION_STATUS = 0x91b1;

/** More pixels would not show, but would slow phones down. */
const MAX_PIXEL_RATIO = 2;

/** The shader works in linear light. */
const toLinear = (color: string) =>
  [1, 3, 5].map(
    (start) => (parseInt(color.slice(start, start + 2), 16) / 255) ** 2.2
  );

const createDraw = (
  gl: WebGL2RenderingContext,
  canvas: HTMLCanvasElement,
  program: WebGLProgram
): Renderer["draw"] => {
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  gl.clearColor(0, 0, 0, 0);

  const locations = new Map<string, WebGLUniformLocation | null>();
  const locate = (name: string) => {
    if (!locations.has(name)) {
      locations.set(name, gl.getUniformLocation(program, name));
    }
    return locations.get(name) ?? null;
  };
  const set = (name: string, value: number) =>
    gl.uniform1f(locate(name), value);

  return (frame, isDark) => {
    const ratio = Math.min(devicePixelRatio || 1, MAX_PIXEL_RATIO);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (width === 0 || height === 0) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.uniform2f(locate("resolution"), width, height);
    set("time", frame.time);
    set("level", frame.level * BODY_HEIGHT);
    set("slope", frame.slope);
    set("waves", frame.waves);
    set("bubbles", frame.bubbles);
    set("cap", frame.cap);
    set("impact", frame.impact);
    set("dark", isDark ? 1 : 0);

    const { stream } = frame;
    set("streamOn", stream ? 1 : 0);
    if (stream) {
      set("streamElapsed", stream.elapsed);
      set("streamDuration", stream.duration);
      // Kept once it stops, for the end of its impact.
      gl.uniform3fv(locate("streamColor"), toLinear(stream.color));
    }

    const layers = frame.layers.slice(0, MAX_LAYERS);
    gl.uniform1i(locate("layerCount"), layers.length);
    if (layers.length > 0) {
      gl.uniform1fv(
        locate("layerTops"),
        layers.map(({ top }) => top * BODY_HEIGHT)
      );
      gl.uniform3fv(
        locate("layerColors"),
        layers.flatMap(({ color }) => toLinear(color))
      );
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
};

/**
 * Prepares the drawing in the background when the browser can, as it may take
 * long. Calls either `onReady` or `onFail`, unless it is cancelled before, and
 * `onFail` also if the drawing stops later on. Returns what cancels it.
 */
export const startRenderer = (
  canvas: HTMLCanvasElement,
  {
    onReady,
    onFail,
  }: { onReady: (renderer: Renderer) => void; onFail: () => void }
) => {
  const gl = canvas.getContext("webgl2", { antialias: false });
  if (!gl) {
    onFail();
    return () => {};
  }

  canvas.addEventListener("webglcontextlost", onFail);
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) continue;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    // Only goes away with the program.
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);

  const isParallel = gl.getExtension("KHR_parallel_shader_compile") !== null;
  let timer: ReturnType<typeof setTimeout>;
  const check = () => {
    if (isParallel && !gl.getProgramParameter(program, COMPLETION_STATUS)) {
      timer = setTimeout(check, 16);
      return;
    }
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
      onReady({ draw: createDraw(gl, canvas, program) });
    } else {
      onFail();
    }
  };
  // Lets the page show up first.
  timer = setTimeout(check, 0);

  return () => {
    clearTimeout(timer);
    canvas.removeEventListener("webglcontextlost", onFail);
    gl.deleteProgram(program);
  };
};
