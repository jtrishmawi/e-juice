import { FlavorRating, Rating } from "@/models/Rating";
import { Flavor, getFlavorKey } from "@/models/Vial";
import { getDatabase } from "./database";

export const listFlavorRatings = (): FlavorRating[] =>
  getDatabase()
    .prepare(
      "SELECT name, brand, verdict, comment FROM flavor_ratings ORDER BY flavor_key"
    )
    .all()
    .map((row) => ({ ...row }) as FlavorRating);

/** For every vial of the flavor. Replaces the rating that was there. */
export const rateFlavor = (flavor: Flavor, rating: Rating | null) => {
  const key = getFlavorKey(flavor);
  if (!rating) {
    getDatabase()
      .prepare("DELETE FROM flavor_ratings WHERE flavor_key = ?")
      .run(key);
    return;
  }
  getDatabase()
    .prepare(
      `INSERT INTO flavor_ratings (flavor_key, name, brand, verdict, comment)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (flavor_key) DO UPDATE
       SET verdict = excluded.verdict, comment = excluded.comment`
    )
    .run(key, flavor.name, flavor.brand, rating.verdict, rating.comment);
};

/** For a flavor that was renamed. Other vials can still have the old name. */
export const copyFlavorRating = (from: Flavor, to: Flavor) => {
  getDatabase()
    .prepare(
      `INSERT INTO flavor_ratings (flavor_key, name, brand, verdict, comment)
       SELECT ?, ?, ?, verdict, comment FROM flavor_ratings WHERE flavor_key = ?
       ON CONFLICT (flavor_key) DO NOTHING`
    )
    .run(getFlavorKey(to), to.name, to.brand, getFlavorKey(from));
};

/** Returns whether the bottle exists. */
export const rateBottle = (id: number, rating: Rating | null) =>
  getDatabase()
    .prepare("UPDATE bottles SET verdict = ?, comment = ? WHERE id = ?")
    .run(rating?.verdict ?? null, rating?.comment ?? "", id).changes > 0;
