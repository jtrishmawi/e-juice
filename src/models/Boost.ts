import { Liquid } from "./Liquid";

interface BoostConstructor {
  nicotin_concentration: number;
  vg_percentage: number;
  batch_nicotin_concentration: number;
  batch_volume: number;
}

export class Boost extends Liquid {
  constructor({
    nicotin_concentration,
    vg_percentage,
    batch_nicotin_concentration,
    batch_volume,
  }: BoostConstructor) {
    super({
      volume:
        batch_nicotin_concentration === 0
          ? 0
          : (batch_nicotin_concentration * batch_volume) /
            nicotin_concentration,
      vg_percentage,
    });
  }
}
