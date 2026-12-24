import { z } from "zod/v4";
import { Flavor, flavorSchema } from "./Vial";

export const MAX_COMMENT = 300;

/** What was thought of a bottle, or of a flavor. */
export const ratingSchema = z.object({
  verdict: z.enum(["liked", "failed"]),
  /** Blank without one. */
  comment: z.string().trim().max(MAX_COMMENT).default(""),
});

export type Rating = z.output<typeof ratingSchema>;

/** Null takes the rating back. */
export const bottleRatingSchema = z.object({ rating: ratingSchema.nullable() });

export const flavorRatingSchema = bottleRatingSchema.extend({
  flavor: flavorSchema,
});

/** For every vial of the flavor. */
export type FlavorRating = Flavor & Rating;
