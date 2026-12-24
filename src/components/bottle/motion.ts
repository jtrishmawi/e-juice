import { BODY_HEIGHT } from "./geometry";
import { MAX_LEAN } from "./gestures";

export interface LiquidLayer {
  /** Tells the same ingredient from one recipe to the next, in pouring order. */
  id: number;
  color: string;
  /** Part of the bottle it takes, from 0 to 1. */
  share: number;
}

/** What to draw at a given time. Levels go from 0 to 1. */
export interface Frame {
  /** In seconds, for the waves. */
  time: number;
  level: number;
  /** From the bottom, only the ones that hold something. */
  layers: { color: string; top: number }[];
  /** 0 when closed, 1 once taken off. */
  cap: number;
  waves: number;
  bubbles: number;
  /** How much the falling liquid digs the surface, from 0 to 1. */
  impact: number;
  /** Angle of the bottle on the screen, in radians to the right. */
  lean: number;
  /** Of the surface, in the bottle: how much it goes up to the right. */
  slope: number;
  /** The falling liquid, in seconds since it left and since it must stop. */
  stream?: { color: string; elapsed: number; duration: number };
}

/** In seconds. A bit less than the 8 allowed, for the last frame. */
const MAX_POUR = 7.8;
const CAP_OFF = 0.3;
const PAUSE = 0.14;
const SLIDE = 1.1;
/** Longest step of the simulation, which would become unstable. */
const MAX_STEP = 1 / 30;
/** Longest time caught up after a slow frame. */
const MAX_CATCH_UP = 0.25;

/** A bit more than the surface needs at 30 degrees, for the sloshing. */
const MAX_SLOPE = 0.62;

const clamp = (value: number, limit: number) =>
  Math.min(limit, Math.max(-limit, value));

/** Seconds to fall to a level, as the shader draws it. */
const getFallTime = (level: number) =>
  (Math.sqrt(2.5 ** 2 + 60 * (4.5 - level * BODY_HEIGHT)) - 2.5) / 30;

interface Pour {
  layer: LiquidLayer;
  duration: number;
  /** When the liquid reaches the surface, then when its last drop does. */
  hit: number;
  end: number;
}

const planPours = (layers: LiquidLayer[]) => {
  let level = 0;
  return layers.map((layer): Pour => {
    const duration = 0.18 + 1.7 * Math.sqrt(layer.share);
    const hit = getFallTime(level);
    level += layer.share;
    return { layer, duration, hit, end: duration + getFallTime(level) };
  });
};

const isSame = (a: LiquidLayer[], b: LiquidLayer[]) =>
  a.length === b.length &&
  a.every(({ id, share }, index) => {
    const other = b[index];
    return id === other.id && Math.abs(share - other.share) < 1e-9;
  });

/**
 * The movements of the bottle, without any drawing. The first recipe is
 * poured; the liquid then slides from what is shown to each new one.
 */
export const createMotion = () => {
  /** What the bottle holds now. */
  let shown: LiquidLayer[] = [];
  let target: LiquidLayer[] = [];
  let time = 0;
  let cap = 0;
  let waves = 0;
  let bubbles = 0;
  let impact = 0;
  /** Where the finger holds the bottle. */
  let held: number | undefined;
  /** Angle of the phone, 0 when it is still. */
  let tilt = 0;
  /** The phone is still again: the liquid comes back without sloshing. */
  let isCalming = false;
  let lean = 0;
  let leanSpeed = 0;
  let slope = 0;
  let slopeSpeed = 0;
  let hasPoured = false;
  let pouring:
    | {
        pours: Pour[];
        index: number;
        /** Since the cap started to move. */
        elapsed: number;
        /** Since the current ingredient left. */
        streamed: number;
        speed: number;
      }
    | undefined;
  let slide: { from: LiquidLayer[]; progress: number } | undefined;

  const startPour = () => {
    hasPoured = true;
    const pours = planPours(target);
    const duration = pours.reduce((sum, { end }) => sum + end + PAUSE, CAP_OFF);
    shown = target.map((layer) => ({ ...layer, share: 0 }));
    pouring = {
      pours,
      index: 0,
      elapsed: 0,
      streamed: 0,
      speed: Math.max(1, duration / MAX_POUR),
    };
  };

  const startSlide = () => {
    pouring = undefined;
    const empty = (layer: LiquidLayer) => ({ ...layer, share: 0 });
    const kept = new Map(shown.map((layer) => [layer.id, layer]));
    const wanted = new Set(target.map(({ id }) => id));
    // Those that come grow from nothing, those that go shrink to nothing.
    shown = [
      ...target.map((layer) => kept.get(layer.id) ?? empty(layer)),
      ...shown.filter(({ id }) => !wanted.has(id)),
    ].sort((a, b) => a.id - b.id);
    slide = { from: shown, progress: 0 };
    waves = Math.max(waves, 0.03);
    bubbles = Math.max(bubbles, 0.3);
  };

  const pour = (dt: number) => {
    if (!pouring) return;
    const elapsed = dt * pouring.speed;
    pouring.elapsed += elapsed;
    cap = Math.min(1, pouring.elapsed / 0.4);
    if (pouring.elapsed <= CAP_OFF) return;

    pouring.streamed += elapsed;
    const { pours, index, streamed } = pouring;
    const { layer, hit, end } = pours[index];
    const progress = Math.min(1, Math.max(0, (streamed - hit) / (end - hit)));
    shown = shown.map((other) =>
      other.id === layer.id ? { ...other, share: layer.share * progress } : other
    );
    if (progress > 0 && progress < 1) {
      impact += (1 - impact) * Math.min(1, dt * 14);
      waves = Math.max(waves, 0.011);
    }
    if (streamed > end + PAUSE) {
      // What is left of this step goes to the next one, to end on time.
      pouring.streamed -= end + PAUSE;
      pouring.index++;
      if (pouring.index >= pours.length) pouring = undefined;
    }
  };

  const slideOn = (dt: number) => {
    if (!slide) return;
    slide.progress = Math.min(1, slide.progress + dt / SLIDE);
    const eased = 1 - (1 - slide.progress) ** 3;
    const wanted = new Map(target.map(({ id, share }) => [id, share]));
    shown = slide.from.map((layer) => ({
      ...layer,
      share: layer.share + ((wanted.get(layer.id) ?? 0) - layer.share) * eased,
    }));
    if (slide.progress === 1) {
      shown = target;
      slide = undefined;
    }
  };

  /** Horizontal for the ground, as seen in the bottle. */
  const getWantedSlope = () => Math.tan(clamp(lean + tilt, MAX_LEAN));

  const swing = (dt: number) => {
    const speed = leanSpeed;
    leanSpeed +=
      (((held ?? 0) - lean) * 190 - speed * (held === undefined ? 13 : 22)) *
      dt;
    lean += leanSpeed * dt;
    if (Math.abs(lean) > MAX_LEAN) {
      lean = clamp(lean, MAX_LEAN);
      leanSpeed = 0;
    }

    // The liquid is a pendulum that looks for the horizontal, and that the
    // bottle takes along.
    const push = (leanSpeed - speed) * 0.05;
    slopeSpeed +=
      ((getWantedSlope() - slope) * 95 - slopeSpeed * (isCalming ? 14 : 2.6)) *
        dt -
      push;
    slope = clamp(slope + slopeSpeed * dt, MAX_SLOPE);
    waves = Math.max(waves, Math.min(0.05, Math.abs(slopeSpeed) * 0.012));
    bubbles = Math.max(bubbles, Math.min(0.6, Math.abs(slopeSpeed) * 0.07));

    // Too small to be seen.
    const isSettled =
      Math.abs((held ?? 0) - lean) < 0.001 &&
      Math.abs(leanSpeed) < 0.01 &&
      Math.abs(getWantedSlope() - slope) < 0.003 &&
      Math.abs(slopeSpeed) < 0.03;
    if (isSettled) {
      lean = held ?? 0;
      slope = getWantedSlope();
      leanSpeed = slopeSpeed = 0;
    }
  };

  const isResting = () =>
    !pouring &&
    !slide &&
    lean === (held ?? 0) &&
    slope === getWantedSlope() &&
    leanSpeed === 0 &&
    slopeSpeed === 0 &&
    cap === 0 &&
    waves === 0 &&
    bubbles === 0 &&
    impact === 0;

  const step = (dt: number) => {
    time += dt;
    if (pouring) pour(dt);
    else cap -= cap * Math.min(1, dt * 5);
    slideOn(dt);

    // Calms down between two ingredients, and once all is poured.
    if (!pouring || pouring.streamed < 0.2) impact *= Math.exp(-dt * 7);
    waves *= Math.exp(-dt * 1.5);
    bubbles *= Math.exp(-dt * 0.75);
    swing(dt);
    if (
      !pouring &&
      !slide &&
      cap < 0.01 &&
      waves < 0.0012 &&
      bubbles < 0.06 &&
      impact < 0.01
    ) {
      cap = waves = bubbles = impact = 0;
    }
  };

  return {
    /** Does nothing when the recipe is the one already shown or on its way. */
    setLayers: (layers: LiquidLayer[]) => {
      if (isSame(layers, target)) return;
      target = layers;
      if (hasPoured) startSlide();
      else startPour();
    },
    /** Leans the bottle, in radians to the right, or lets it go. */
    lean: (angle: number | undefined) => {
      held = angle;
      isCalming = false;
    },
    /** Leans the phone, in radians to the right: 0 once it is still. */
    tilt: (angle: number) => {
      if (angle === tilt) return;
      tilt = angle;
      isCalming = angle === 0;
    },
    /** Stirs the liquid, towards the right (1) or the left (-1). */
    shake: (direction: number) => {
      slopeSpeed = direction * 3;
      waves = Math.max(waves, 0.05);
      bubbles = 1;
      isCalming = false;
    },
    /** In seconds since the last call. */
    advance: (elapsed: number) => {
      let left = Math.min(MAX_CATCH_UP, Math.max(0, elapsed));
      while (left > 0 && !isResting()) {
        const dt = Math.min(left, MAX_STEP);
        step(dt);
        left -= dt;
      }
    },
    /** Nothing moves any more, so there is nothing new to draw. */
    isResting,
    getFrame: (): Frame => {
      let level = 0;
      const layers = shown
        .filter(({ share }) => share > 0)
        .map(({ color, share }) => ({ color, top: (level += share) }));
      const current = pouring?.pours[pouring.index];
      return {
        time,
        level,
        layers,
        cap,
        waves,
        bubbles,
        impact,
        lean,
        slope,
        stream:
          pouring && current && pouring.elapsed > CAP_OFF
            ? {
                color: current.layer.color,
                elapsed: pouring.streamed,
                duration: current.duration,
              }
            : undefined,
      };
    },
  };
};
