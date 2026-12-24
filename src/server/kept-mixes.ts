import { getMixKey, KeptMix, Mix } from "@/models/Mix";
import { Flavor } from "@/models/Vial";
import { getDatabase, transact } from "./database";

/** The ones no bottle was made of yet, the oldest first. */
export const listKeptMixes = (): KeptMix[] =>
  getDatabase()
    .prepare(
      `SELECT id, flavors, reason FROM kept_mixes
       WHERE bottle_id IS NULL ORDER BY id`
    )
    .all()
    .map(
      ({ flavors, ...mix }) =>
        ({ ...mix, flavors: JSON.parse(String(flavors)) }) as KeptMix
    );

/** Once per mix: one that is already on the list stays as it is. */
export const keepMixes = (mixes: Mix[]) =>
  transact(() => {
    const keep = getDatabase().prepare(
      `INSERT INTO kept_mixes (mix_key, flavors, reason) VALUES (?, ?, ?)
       ON CONFLICT (mix_key) DO UPDATE
       SET flavors = excluded.flavors, reason = excluded.reason, bottle_id = NULL
       WHERE bottle_id IS NOT NULL`
    );
    for (const { flavors, reason } of mixes) {
      keep.run(getMixKey(flavors), JSON.stringify(flavors), reason);
    }
  });

/** Returns whether it was there. */
export const removeKeptMix = (id: number) =>
  getDatabase().prepare("DELETE FROM kept_mixes WHERE id = ?").run(id).changes >
  0;

/** For a cancelled bottle, unless another one was made of the same flavors. */
export const giveBackKeptMix = (bottleId: number, twinId?: number) => {
  getDatabase()
    .prepare("UPDATE kept_mixes SET bottle_id = ? WHERE bottle_id = ?")
    .run(twinId ?? null, bottleId);
};

/**
 * For a bottle with the same flavors. The dosages can have been changed on the
 * way: it was tried anyway.
 */
export const takeOffKeptMix = (flavors: Flavor[], bottleId: number | bigint) => {
  getDatabase()
    .prepare(
      `UPDATE kept_mixes SET bottle_id = ?
       WHERE mix_key = ? AND bottle_id IS NULL`
    )
    .run(bottleId, getMixKey(flavors));
};
