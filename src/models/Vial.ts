import { z } from "zod/v4";

export const DEFAULT_VG_PERCENTAGE = 50;

const text = z.string().trim().max(100, { error: "100 caractères au plus." });

const number = z.number({ error: "Saisissez un nombre." });

const isWithinSize = ({ size, remaining }: { size: number; remaining: number }) =>
  remaining <= size;

/** What is asked about a vial, checked in the form and again on the server. */
export const vialSchema = z
  .object({
    name: text.min(1, { error: "Saisissez un nom." }),
    /** Blank when unknown. */
    brand: text.default(""),
    /** In mL. */
    size: number.positive({ error: "Saisissez une taille supérieure à 0." }),
    /** In mL. A new vial is full. */
    remaining: number
      .min(0, { error: "Le reste ne peut pas être négatif." })
      .optional(),
    dosage: number
      .positive({ error: "Saisissez un dosage supérieur à 0." })
      .max(100, { error: "Saisissez 100 % au plus." }),
    vg_percentage: number
      .min(0, { error: "Saisissez un nombre entre 0 et 100." })
      .max(100, { error: "Saisissez un nombre entre 0 et 100." })
      .default(DEFAULT_VG_PERCENTAGE),
  })
  .transform((vial) => ({ ...vial, remaining: vial.remaining ?? vial.size }))
  .refine(isWithinSize, {
    path: ["remaining"],
    error: "Le reste ne peut pas dépasser la taille du flacon.",
  });

export type VialData = z.output<typeof vialSchema>;

/** A container of flavor. Several can hold the same one. */
export type Vial = VialData & { id: number };

const getFlavorKey = ({ name, brand }: Vial) =>
  JSON.stringify([name, brand].map((value) => value.toLocaleLowerCase("fr")));

const byName = (a: Vial, b: Vial) =>
  a.name.localeCompare(b.name, "fr") ||
  a.brand.localeCompare(b.brand, "fr") ||
  a.remaining - b.remaining ||
  a.id - b.id;

/** Splits what can still be poured from the flavors that ran out. */
export const sortVials = (vials: Vial[]) => {
  const available = vials.filter(({ remaining }) => remaining > 0);
  const owned = new Set(available.map(getFlavorKey));

  // The most recent vial stands for a flavor that ran out.
  const past = new Map<string, Vial>();
  for (const vial of [...vials].sort((a, b) => a.id - b.id)) {
    const key = getFlavorKey(vial);
    if (!owned.has(key)) past.set(key, vial);
  }

  return {
    available: available.sort(byName),
    past: [...past.values()].sort(byName),
  };
};
