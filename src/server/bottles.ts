import { Bottle, BottleData } from "@/models/Bottle";
import { roundStock, withdraw } from "@/models/Stock";
import { getFlavorKey } from "@/models/Vial";
import { getDatabase, transact } from "./database";
import { forgetRefilledVials, listVials } from "./vials";

/** The most recent first. */
export const listBottles = (): Bottle[] => {
  const database = getDatabase();
  const ingredients = database
    .prepare(
      `SELECT bottle_id, kind, name, brand, volume,
         (SELECT count(*) FROM withdrawals
          WHERE withdrawals.bottle_id = ingredients.bottle_id
            AND withdrawals.position = ingredients.position
            AND is_finished = 1) AS finished_vials
       FROM ingredients ORDER BY bottle_id, position`
    )
    .all();

  return database
    .prepare(
      `SELECT id, key, confirmed_at, proposed_volume, volume, nicotine,
         is_proposed
       FROM bottles ORDER BY confirmed_at DESC, id DESC`
    )
    .all()
    .map(
      (bottle) =>
        ({
          ...bottle,
          is_proposed: bottle.is_proposed === 1,
          ingredients: ingredients
            .filter(({ bottle_id }) => bottle_id === bottle.id)
            .map(({ bottle_id: _, ...ingredient }) => ingredient),
        }) as unknown as Bottle
    );
};

/** Keeps the bottle and takes its flavors from the stock, only once per key. */
export const confirmBottle = ({ ingredients, ...bottle }: BottleData) =>
  transact(() => {
    const database = getDatabase();
    const { changes, lastInsertRowid } = database
      .prepare(
        `INSERT INTO bottles (key, confirmed_at, proposed_volume, volume,
           nicotine, is_proposed)
         VALUES (:key, :confirmed_at, :proposed_volume, :volume,
           :nicotine, :is_proposed)
         ON CONFLICT (key) DO NOTHING`
      )
      .run({
        ...bottle,
        is_proposed: Number(bottle.is_proposed),
        confirmed_at: Date.now(),
      });
    if (changes === 0) return;

    const addIngredient = database.prepare(
      `INSERT INTO ingredients (bottle_id, position, kind, name, brand, volume)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    const addWithdrawal = database.prepare(
      `INSERT INTO withdrawals (bottle_id, position, vial_id, volume, is_finished)
       VALUES (?, ?, ?, ?, ?)`
    );
    const setRemaining = database.prepare(
      "UPDATE vials SET remaining = ? WHERE id = ?"
    );

    ingredients.forEach(({ is_from_stock, ...ingredient }, position) => {
      const { kind, name, brand, volume } = ingredient;
      addIngredient.run(lastInsertRowid, position, kind, name, brand, volume);
      if (!is_from_stock) return;

      const key = getFlavorKey(ingredient);
      const vials = listVials().filter((vial) => getFlavorKey(vial) === key);
      for (const withdrawal of withdraw(vials, volume)) {
        const { vialId, volume: taken, isFinished } = withdrawal;
        const { remaining } = vials.find(({ id }) => id === vialId)!;
        setRemaining.run(roundStock(remaining - taken), vialId);
        addWithdrawal.run(
          lastInsertRowid,
          position,
          vialId,
          taken,
          Number(isFinished)
        );
      }
    });
  });

/** Gives back what the bottle took. Returns whether it exists. */
export const cancelBottle = (id: number) => {
  let isFound = false;
  transact(() => {
    const database = getDatabase();
    // The size can have been corrected since. A deleted vial is left out.
    database
      .prepare(
        `UPDATE vials
         SET remaining = min(size, round(remaining + taken.volume, 2))
         FROM (SELECT vial_id, sum(volume) AS volume FROM withdrawals
               WHERE bottle_id = ? GROUP BY vial_id) AS taken
         WHERE vials.id = taken.vial_id`
      )
      .run(id);
    forgetRefilledVials();
    isFound =
      database.prepare("DELETE FROM bottles WHERE id = ?").run(id).changes > 0;
  });
  return isFound;
};
