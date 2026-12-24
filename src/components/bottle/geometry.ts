/**
 * The drawing is 2 units wide and 4.8 high, with the bottom of the bottle at 0.
 * Its body, which holds what the bottle is sold for, is 3 high.
 */
export const BODY_HEIGHT = 3;
const VIEW_BOTTOM = -0.42;
const VIEW_HEIGHT = 4.8;

/** From a level (0 for empty, 1 for full) to its height in the drawing, 0 to 1. */
export const toViewHeight = (level: number) =>
  (level * BODY_HEIGHT - VIEW_BOTTOM) / VIEW_HEIGHT;

/** Room between two labels, in pixels. */
export const LABEL_GAP = 8;

/**
 * Distance of each label from the bottom, in pixels. A label is next to its
 * level when there is room, and never over another one. When they need more
 * than `available`, they go past it.
 */
export const placeLabels = (
  labels: { level: number; height: number }[],
  available: number
) => {
  const bottoms: number[] = [];
  let free = 0;
  for (const { level, height } of labels) {
    const bottom = Math.max(free, level - height / 2);
    bottoms.push(bottom);
    free = bottom + height + LABEL_GAP;
  }

  const needed =
    labels.reduce((sum, { height }) => sum + height + LABEL_GAP, 0) - LABEL_GAP;
  let top = Math.max(available, needed);
  for (let index = labels.length - 1; index >= 0; index--) {
    bottoms[index] = Math.min(bottoms[index], top - labels[index].height);
    top = bottoms[index] - LABEL_GAP;
  }
  return bottoms;
};
