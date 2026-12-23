import { z } from "zod/v4";

/** Inputs hold text. A blank one is missing, not 0. */
export const toNumber = (value: string | number) =>
  typeof value === "string" && value.trim() === "" ? undefined : Number(value);

export const inputValue = z
  .union([z.string(), z.number()])
  .transform(toNumber);
