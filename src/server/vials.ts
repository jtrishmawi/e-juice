import { Vial, VialChange, VialData } from "@/models/Vial";
import { getDatabase, transact } from "./database";
import { copyFlavorRating } from "./ratings";
import { copyTastes, forgetTastes, setTastes } from "./tastes";

export const listVials = (): Vial[] =>
  getDatabase()
    .prepare(
      "SELECT id, name, brand, size, remaining, dosage, vg_percentage FROM vials ORDER BY id"
    )
    .all()
    // Rows have no prototype, unlike the objects the rest of the code uses.
    .map((row) => ({ ...row }) as Vial);

export const addVial = ({ tastes, ...vial }: VialData) =>
  transact(() => {
    getDatabase()
      .prepare(
        `INSERT INTO vials (name, brand, size, remaining, dosage, vg_percentage)
         VALUES (:name, :brand, :size, :remaining, :dosage, :vg_percentage)`
      )
      .run({ ...vial });
    // Left blank: another vial of the flavor can already have some.
    if (tastes) setTastes(vial, tastes);
  });

/** No bottle finished a vial that holds something again. */
export const forgetRefilledVials = () => {
  getDatabase().exec(
    `UPDATE withdrawals SET is_finished = 0
     WHERE is_finished = 1
       AND vial_id IN (SELECT id FROM vials WHERE remaining > 0)`
  );
};

/** These return whether the vial exists. */
export const updateVial = (id: number, { tastes, ...vial }: VialChange) => {
  let isFound = false;
  transact(() => {
    const old = listVials().find((one) => one.id === id);
    isFound =
      getDatabase()
        .prepare(
          `UPDATE vials
           SET name = :name, brand = :brand, size = :size,
               remaining = min(:size, coalesce(:remaining, remaining)),
               dosage = :dosage, vg_percentage = :vg_percentage
           WHERE id = :id`
        )
        .run({ ...vial, remaining: vial.remaining ?? null, id }).changes > 0;
    forgetRefilledVials();
    if (!old || !isFound) return;
    copyFlavorRating(old, vial);
    if (tastes === undefined) copyTastes(old, vial);
    else if (tastes) setTastes(vial, tastes);
    else forgetTastes(vial);
  });
  return isFound;
};

export const deleteVial = (id: number) =>
  getDatabase().prepare("DELETE FROM vials WHERE id = ?").run(id).changes > 0;

/** Adds a full vial like this one, which is left as it is. */
export const buyVialAgain = (id: number) =>
  getDatabase()
    .prepare(
      `INSERT INTO vials (name, brand, size, remaining, dosage, vg_percentage)
       SELECT name, brand, size, size, dosage, vg_percentage
       FROM vials WHERE id = ?`
    )
    .run(id).changes > 0;
