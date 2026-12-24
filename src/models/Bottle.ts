import { z } from "zod/v4";
import { Rating } from "./Rating";
import { Flavor } from "./Vial";

const ingredientSchema = z.object({
  kind: z.enum(["flavor", "booster", "base"]),
  name: z.string().min(1).max(100),
  brand: z.string().max(100),
  /** In mL. */
  volume: z.number().positive(),
  /** Picked from the list, so its vials have to go down. */
  is_from_stock: z.boolean(),
});

/** A bottle that was really made, as confirmed on the screen. */
export const bottleSchema = z.object({
  /** The same one when the same confirmation is sent again. */
  key: z.uuid(),
  /** In mL. */
  proposed_volume: z.number().positive(),
  /** In mL. */
  volume: z.number().positive(),
  /** In mg/mL. */
  nicotine: z.number().min(0),
  /** Its flavors and dosages are the ones of a mix the AI proposed. */
  is_proposed: z.boolean().default(false),
  /** In pouring order. */
  ingredients: ingredientSchema.array().min(1).max(100),
});

export type BottleData = z.output<typeof bottleSchema>;

export type Bottle = Omit<BottleData, "ingredients"> & {
  id: number;
  /** In milliseconds since the epoch. */
  confirmed_at: number;
  /** Null until it is given. */
  rating: Rating | null;
  ingredients: (Omit<BottleData["ingredients"][number], "is_from_stock"> & {
    /** How many vials this bottle used up. */
    finished_vials: number;
    /** What its vial is called now, when that changed since. */
    renamed?: Flavor;
  })[];
};

export const getBottleFlavors = <Ingredient extends { kind: string }>({
  ingredients,
}: {
  ingredients: Ingredient[];
}) => ingredients.filter(({ kind }) => kind === "flavor");
