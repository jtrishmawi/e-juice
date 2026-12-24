/** 30 degrees, in radians. */
export const MAX_LEAN = Math.PI / 6;

/** Radians for each pixel of the finger. */
const LEAN_PER_PIXEL = 0.005;

/** Pixels before a gesture is known to go sideways. */
const DRAG_START = 5;

/** In m/s², without gravity. */
const SHAKE = 15;

/** A smaller change of angle is only a hand that trembles. 3 degrees. */
const TREMBLE = (3 * Math.PI) / 180;

/** How long the phone must stay still, in milliseconds. */
const STILL_TIME = 2000;

/** In m/s². Below it the phone is almost flat, and its angle unreliable. */
const MIN_UPRIGHT = 3;

const clampLean = (angle: number) =>
  Math.min(MAX_LEAN, Math.max(-MAX_LEAN, angle));

interface Vector {
  x: number;
  y: number;
}

/**
 * The sensor is fixed to the phone, but the page turns: `screenAngle` is in
 * degrees.
 */
const toPage = ({ x, y }: Vector, screenAngle: number) => {
  const turn = (screenAngle * Math.PI) / 180;
  return {
    right: x * Math.cos(turn) - y * Math.sin(turn),
    up: x * Math.sin(turn) + y * Math.cos(turn),
  };
};

/**
 * How much the phone leans to the right, in radians, from what holds it
 * against gravity.
 */
export const getPhoneAngle = (held: Vector, screenAngle: number) => {
  const { right, up } = toPage(held, screenAngle);
  return Math.atan2(-right, Math.max(up, MIN_UPRIGHT));
};

/**
 * Keeps the angles of the last 2 seconds. Gives the current one while it
 * moves, and 0 once the phone is still, even if it is held at an angle.
 */
export const createTiltFilter = () => {
  let samples: { time: number; angle: number }[] = [];
  return (angle: number, time: number) => {
    samples.push({ time, angle });
    samples = samples.filter((sample) => time - sample.time < STILL_TIME);
    const angles = samples.map((sample) => sample.angle);
    return Math.max(...angles) - Math.min(...angles) >= TREMBLE ? angle : 0;
  };
};

export interface GestureHandlers {
  /** In radians to the right, missing once released. */
  onLean: (angle: number | undefined) => void;
  /** In radians to the right, 0 when the phone is still. */
  onTilt: (angle: number) => void;
  /** Towards the right (1) or the left (-1). */
  onShake: (direction: number) => void;
}

/** Without a sensor, only the finger and the mouse do something. */
export const listenToGestures = (
  element: HTMLElement,
  { onLean, onTilt, onShake }: GestureHandlers
) => {
  let press:
    | { id: number; x: number; y: number; isDragging: boolean }
    | undefined;

  const release = () => {
    if (press?.isDragging) onLean(undefined);
    press = undefined;
  };
  const onPointerDown = (event: PointerEvent) => {
    // Not for a second finger.
    if (!event.isPrimary || event.button !== 0) return;
    // The end of the last one is not told when it happens elsewhere.
    release();
    press = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      isDragging: false,
    };
  };
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerId !== press?.id) return;
    // Released out of the bottle, before it could follow.
    if (event.buttons === 0) return release();

    const x = event.clientX - press.x;
    if (!press.isDragging) {
      const y = event.clientY - press.y;
      // From top to bottom, the page scrolls.
      if (Math.abs(x) < DRAG_START || Math.abs(x) <= Math.abs(y)) return;
      press.isDragging = true;
      element.setPointerCapture(event.pointerId);
    }
    onLean(clampLean(x * LEAN_PER_PIXEL));
  };
  const onPointerEnd = (event: PointerEvent) => {
    if (event.pointerId === press?.id) release();
  };

  const filterTilt = createTiltFilter();
  const onDeviceMotion = (event: DeviceMotionEvent) => {
    const held = event.accelerationIncludingGravity;
    if (typeof held?.x !== "number" || typeof held.y !== "number") return;

    // Missing without a gyroscope.
    const { x, y, z } = event.acceleration ?? {};
    const moved = { x: x ?? 0, y: y ?? 0, z: z ?? 0 };
    const screenAngle = screen.orientation?.angle ?? 0;
    if (Math.hypot(moved.x, moved.y, moved.z) > SHAKE) {
      onShake(Math.sign(toPage(moved, screenAngle).right) || 1);
    }
    const angle = getPhoneAngle(
      { x: held.x - moved.x, y: held.y - moved.y },
      screenAngle
    );
    onTilt(filterTilt(angle, performance.now()));
  };

  element.addEventListener("pointerdown", onPointerDown);
  element.addEventListener("pointermove", onPointerMove);
  element.addEventListener("pointerup", onPointerEnd);
  // Also when the page starts to scroll.
  element.addEventListener("pointercancel", onPointerEnd);
  window.addEventListener("devicemotion", onDeviceMotion);

  return () => {
    element.removeEventListener("pointerdown", onPointerDown);
    element.removeEventListener("pointermove", onPointerMove);
    element.removeEventListener("pointerup", onPointerEnd);
    element.removeEventListener("pointercancel", onPointerEnd);
    window.removeEventListener("devicemotion", onDeviceMotion);
  };
};
