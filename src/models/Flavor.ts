import { Liquid } from "./Liquid";

interface FlavorConstructor {
  name: string;
  /** Whole number (14 for 14%). */
  dosage: number;
  vg_percentage: number;
  batch_volume: number;
}

export class Flavor extends Liquid {
  readonly name: string;
  /** Share of the batch, as a ratio (0.14 for 14%). */
  readonly dosage: number;

  constructor({ name, dosage, vg_percentage, batch_volume }: FlavorConstructor) {
    super({ volume: (dosage / 100) * batch_volume, vg_percentage });
    this.name = name;
    this.dosage = dosage / 100;
  }
}
