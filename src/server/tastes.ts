import { FlavorTastes } from "@/models/Mix";
import { Flavor, getFlavorKey } from "@/models/Vial";
import { getDatabase } from "./database";

export const listTastes = (): FlavorTastes[] =>
  getDatabase()
    .prepare("SELECT name, brand, tastes FROM tastes ORDER BY flavor_key")
    .all()
    .map((row) => ({ ...row }) as FlavorTastes);

/** For every vial of the flavor. Replaces what was there. */
export const setTastes = (flavor: Flavor, tastes: string) => {
  getDatabase()
    .prepare(
      `INSERT INTO tastes (flavor_key, name, brand, tastes) VALUES (?, ?, ?, ?)
       ON CONFLICT (flavor_key) DO UPDATE SET tastes = excluded.tastes`
    )
    .run(getFlavorKey(flavor), flavor.name, flavor.brand, tastes);
};

/** A search never replaces what was typed while it was running. */
export const addFoundTastes = (flavor: Flavor, tastes: string) => {
  getDatabase()
    .prepare(
      `INSERT INTO tastes (flavor_key, name, brand, tastes) VALUES (?, ?, ?, ?)
       ON CONFLICT (flavor_key) DO NOTHING`
    )
    .run(getFlavorKey(flavor), flavor.name, flavor.brand, tastes);
};

/** For a flavor that was renamed. Other vials can still have the old name. */
export const copyTastes = (from: Flavor, to: Flavor) => {
  const row = getDatabase()
    .prepare("SELECT tastes FROM tastes WHERE flavor_key = ?")
    .get(getFlavorKey(from));
  // What was not found under the old name can be under the new one.
  if (row?.tastes) addFoundTastes(to, String(row.tastes));
};

/** They will be searched again. */
export const forgetTastes = (flavor: Flavor) => {
  getDatabase()
    .prepare("DELETE FROM tastes WHERE flavor_key = ?")
    .run(getFlavorKey(flavor));
};
