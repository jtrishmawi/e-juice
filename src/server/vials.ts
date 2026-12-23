import { Vial, VialData } from "@/models/Vial";
import { getDatabase } from "./database";

export const listVials = (): Vial[] =>
  getDatabase()
    .prepare(
      "SELECT id, name, brand, size, remaining, dosage, vg_percentage FROM vials ORDER BY id"
    )
    .all()
    // Rows have no prototype, unlike the objects the rest of the code uses.
    .map((row) => ({ ...row }) as Vial);

export const addVial = (vial: VialData) => {
  getDatabase()
    .prepare(
      `INSERT INTO vials (name, brand, size, remaining, dosage, vg_percentage)
       VALUES (:name, :brand, :size, :remaining, :dosage, :vg_percentage)`
    )
    .run({ ...vial });
};

/** These return whether the vial exists. */
export const updateVial = (id: number, vial: VialData) =>
  getDatabase()
    .prepare(
      `UPDATE vials
       SET name = :name, brand = :brand, size = :size, remaining = :remaining,
           dosage = :dosage, vg_percentage = :vg_percentage
       WHERE id = :id`
    )
    .run({ ...vial, id }).changes > 0;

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
