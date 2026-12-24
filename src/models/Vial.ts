import { z } from "zod/v4";

export const DEFAULT_VG_PERCENTAGE = 50;

const text = z.string().trim().max(100, { error: "100 caractères au plus." });

const number = z.number({ error: "Saisissez un nombre." });

const vialFields = z.object({
  name: text.min(1, { error: "Saisissez un nom." }),
  /** Blank when unknown. */
  brand: text.default(""),
  /** In mL. */
  size: number.positive({ error: "Saisissez une taille supérieure à 0." }),
  /** In mL. */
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
  /**
   * For all the vials of the flavor. They stay as they are when it is missing,
   * and will be searched again when it is blank.
   */
  tastes: z
    .string()
    .trim()
    .max(300, { error: "300 caractères au plus." })
    .optional(),
});

const isWithinSize = ({ size, remaining = 0 }: z.output<typeof vialFields>) =>
  remaining <= size;

const SIZE_ERROR = {
  path: ["remaining"],
  error: "Le reste ne peut pas dépasser la taille du flacon.",
};

/** What is asked about a vial. A new one is full, unless told otherwise. */
export const vialSchema = vialFields
  .transform((vial) => ({ ...vial, remaining: vial.remaining ?? vial.size }))
  .refine(isWithinSize, SIZE_ERROR);

/**
 * For a vial that is already there: what is left stays as it is when it is
 * missing, as a bottle can have taken some while the form was open.
 */
export const vialChangeSchema = vialFields.refine(isWithinSize, SIZE_ERROR);

export type VialData = z.output<typeof vialSchema>;

export type VialChange = z.output<typeof vialChangeSchema>;

/** A container of flavor. Several can hold the same one. */
export type Vial = Omit<VialData, "tastes"> & { id: number };

/** Vials with the same name and brand hold the same flavor. */
export type Flavor = Pick<VialData, "name" | "brand">;

/** A flavor that is already known, as opposed to one being typed. */
export const flavorSchema = z.object({
  name: z.string().min(1).max(100),
  brand: z.string().max(100),
});

export const getFlavorName = ({ name, brand }: Flavor) =>
  brand ? `${name}, ${brand}` : name;

export const getFlavorKey = ({ name, brand }: Flavor) =>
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
