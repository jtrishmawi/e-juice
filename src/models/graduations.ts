/** Between two marks of a bottle, in mL. */
const GRADUATION = 10;

/** How far a mark still helps to tell a level by eye, in mL. */
const NEAR = 2;

/** Above this size, in mL, the marks would be too close to tell apart. */
const MAX_GRADUATED_SIZE = 500;

/** The marks of a bottle, in mL, from the bottom. */
export const getGraduations = (bottleSize: number) =>
  bottleSize > MAX_GRADUATED_SIZE
    ? []
    : Array.from(
        { length: Math.floor(bottleSize / GRADUATION) },
        (_, index) => (index + 1) * GRADUATION
      );

/** Tells where a level is on the bottle, from the marks it has. */
export const describeLevel = (level: number, bottleSize: number) => {
  // In tenths of mL, as displayed, which also avoids floating point errors.
  const tenths = Math.round(level * 10);
  if (tenths > Math.round(bottleSize * 10)) return "dépasse la bouteille";

  const lastMark = getGraduations(bottleSize).at(-1);
  if (!lastMark) return "sans repère";

  const step = GRADUATION * 10;
  const nearest = Math.round(tenths / step) * GRADUATION;
  const distance = tenths - nearest * 10;
  if (
    nearest > 0 &&
    nearest <= lastMark &&
    Math.abs(distance) <= NEAR * 10
  ) {
    if (distance === 0) return `à ${nearest}`;
    return `juste ${distance < 0 ? "avant" : "après"} ${nearest}`;
  }

  const below = Math.floor(tenths / step) * GRADUATION;
  // The top of a 75 mL bottle is above its last mark.
  return below >= lastMark
    ? `après ${lastMark}`
    : `entre ${below} et ${below + GRADUATION}`;
};
