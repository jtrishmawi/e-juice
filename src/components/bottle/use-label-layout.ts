import { RefObject, useEffect, useState } from "react";
import { LABEL_GAP, placeLabels, toViewHeight } from "./geometry";

/** Right side of the bottle, as a part of the width of the drawing. */
const BOTTLE_RIGHT = 0.835;

interface LabelLayout {
  /** Room to leave below each label, in pixels. */
  margins: number[];
  /**
   * From each level to its label. In pixels, from the bottom left of the frame
   * and upwards.
   */
  lines: { startX: number; level: number; endX: number; label: number }[];
}

/**
 * Puts each label next to its level, from what the page measures. Missing
 * until then, when the labels are only one above the other.
 */
export const useLabelLayout = (
  frame: RefObject<HTMLElement | null>,
  /** From 0 for an empty bottle to 1 for a full one. */
  levels: number[]
) => {
  const [layout, setLayout] = useState<LabelLayout>();
  // A new array on every render, for the same levels.
  const key = levels.join(" ");

  useEffect(() => {
    const element = frame.current;
    const stage = element?.querySelector<HTMLElement>("[data-stage]");
    const list = element?.querySelector<HTMLElement>("ol");
    if (!element || !stage || !list) return;

    const items = Array.from(list.children) as HTMLElement[];
    const title = list.previousElementSibling as HTMLElement | null;
    const measure = () => {
      const stageHeight = stage.offsetHeight;
      const targets = key
        .split(" ")
        .map((level) => toViewHeight(Number(level)) * stageHeight);
      const heights = items.map((item) => item.offsetHeight);
      const bottoms = placeLabels(
        targets.map((level, index) => ({ level, height: heights[index] ?? 0 })),
        stageHeight - (title?.offsetHeight ?? 0)
      );
      const frameLeft = element.getBoundingClientRect().left;
      const startX =
        stage.getBoundingClientRect().left -
        frameLeft +
        stage.offsetWidth * BOTTLE_RIGHT;
      const endX = list.getBoundingClientRect().left - frameLeft;

      setLayout({
        margins: bottoms.map((bottom, index) =>
          index === 0
            ? bottom
            : bottom - bottoms[index - 1] - heights[index - 1] - LABEL_GAP
        ),
        lines: targets.map((level, index) => ({
          startX,
          level,
          endX,
          label: bottoms[index] + heights[index] / 2,
        })),
      });
    };

    // Called at once, then whenever a size changes.
    const observer = new ResizeObserver(measure);
    for (const target of [stage, ...items]) observer.observe(target);
    return () => observer.disconnect();
  }, [frame, key]);

  // The labels of another recipe would be at the wrong place.
  return layout?.lines.length === levels.length ? layout : undefined;
};
