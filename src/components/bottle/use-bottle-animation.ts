import { RefObject, useEffect, useRef, useState } from "react";
import { createMotion, LiquidLayer } from "./motion";
import { Renderer, startRenderer } from "./renderer";

/** Past this time, in milliseconds, the still drawing is there to stay. */
const MAX_WAIT = 2000;

/** How strong the light of a full bottle is behind it. */
export const GLOW = 0.55;

type BottleAnimation = {
  canvas: RefObject<HTMLCanvasElement | null>;
  /** The light of the liquid behind the bottle. */
  glow: RefObject<HTMLElement | null>;
  layers: LiquidLayer[];
  isDark: boolean;
  isEnabled: boolean;
};

/**
 * Draws the bottle on the canvas, only while something moves and can be seen.
 * "failed" lasts until the page is opened again.
 */
export const useBottleAnimation = ({
  canvas,
  glow,
  layers,
  isDark,
  isEnabled,
}: BottleAnimation) => {
  const [status, setStatus] = useState<"waiting" | "live" | "failed">(
    "waiting"
  );
  const latest = useRef({ layers, isDark });
  const update = useRef<() => void>(undefined);

  // Runs before the next one, which needs it.
  useEffect(() => {
    latest.current = { layers, isDark };
    update.current?.();
  }, [layers, isDark]);

  useEffect(() => {
    const target = canvas.current;
    if (!isEnabled || !target) return;

    const motion = createMotion();
    let renderer: Renderer | undefined;
    let request = 0;
    let last = 0;
    // Told by the observer as soon as it starts.
    let isOnScreen = false;

    const tick = (now: number) => {
      motion.advance((now - last) / 1000);
      last = now;
      const frame = motion.getFrame();
      renderer?.draw(frame, latest.current.isDark);
      if (glow.current) {
        glow.current.style.opacity = String(GLOW * frame.level);
      }
      request = motion.isResting() ? 0 : requestAnimationFrame(tick);
    };
    const suspend = () => {
      cancelAnimationFrame(request);
      request = 0;
    };
    /** Draws at least once. */
    const resume = () => {
      if (!renderer || request) return;
      if (!isOnScreen || document.visibilityState === "hidden") return;
      last = performance.now();
      request = requestAnimationFrame(tick);
    };
    const onVisibilityChange = () =>
      document.visibilityState === "hidden" ? suspend() : resume();

    // Also tells when the other tab hides the bottle.
    const screenObserver = new IntersectionObserver((entries) => {
      isOnScreen = entries.at(-1)?.isIntersecting ?? false;
      if (isOnScreen) resume();
      else suspend();
    });
    const sizeObserver = new ResizeObserver(resume);

    const stop = () => {
      clearTimeout(deadline);
      cancelRenderer();
      suspend();
      renderer = undefined;
      update.current = undefined;
      screenObserver.disconnect();
      sizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
    const fail = () => {
      setStatus("failed");
      stop();
    };

    let cancelRenderer = () => {};
    const startedAt = performance.now();
    const deadline = setTimeout(fail, MAX_WAIT);
    cancelRenderer = startRenderer(target, {
      onReady: (ready) => {
        // The page may have been blocked meanwhile, and the timer with it.
        if (performance.now() - startedAt >= MAX_WAIT) return fail();
        clearTimeout(deadline);
        renderer = ready;
        update.current = () => {
          motion.setLayers(latest.current.layers);
          resume();
        };
        update.current();
        // Takes over from the empty bottle that was shown until now.
        ready.draw(motion.getFrame(), latest.current.isDark);
        screenObserver.observe(target);
        sizeObserver.observe(target);
        document.addEventListener("visibilitychange", onVisibilityChange);
        setStatus("live");
      },
      onFail: fail,
    });

    return () => {
      stop();
      setStatus((current) => (current === "failed" ? current : "waiting"));
    };
  }, [canvas, glow, isEnabled]);

  return status;
};
