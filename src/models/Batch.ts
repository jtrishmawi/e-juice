import { Base } from "./Base";
import { Boost } from "./Boost";
import { Flavor } from "./Flavor";

interface BatchConstructor {
  batch_volume?: number;
  base_vg_percentage?: number;
  batch_nicotin_concentration?: number;
  nicotin_concentration?: number;
  nicotin_vg_percentage?: number;
  flavors?: {
    name: string;
    dosage: number;
    vg_percentage: number;
  }[];
}

class BatchInstance {
  private readonly _volume: number;
  readonly base: Base;
  readonly boost: Boost;
  readonly flavors: Flavor[];

  constructor({
    batch_volume = 75,
    base_vg_percentage = 50,
    batch_nicotin_concentration = 3,
    nicotin_concentration = 20,
    nicotin_vg_percentage = 50,
    flavors = [{ name: "Arome 1", dosage: 14, vg_percentage: 50 }],
  }: BatchConstructor) {
    this._volume = batch_volume;

    this.boost = new Boost({
      nicotin_concentration,
      vg_percentage: nicotin_vg_percentage,
      batch_nicotin_concentration,
      batch_volume,
    });

    this.flavors = flavors.map(
      (flavor) => new Flavor({ ...flavor, batch_volume })
    );

    const remaining =
      batch_volume - (this.flavorsVolume + this.boost.volume.total);
    this.base = new Base({
      vg_percentage: base_vg_percentage,
      // A full recipe leaves 0, give or take a floating point error.
      volume: Math.abs(remaining) < 1e-9 ? 0 : remaining,
    });
  }

  get flavorsVolume() {
    return this.flavors.reduce((acc, flavor) => acc + flavor.volume.total, 0);
  }

  get flavorsWeight() {
    return this.flavors.reduce((acc, flavor) => acc + flavor.weight.total, 0);
  }

  get volume() {
    return {
      total: this._volume,
      flavors: this.flavorsVolume,
      boost: this.boost.volume.total,
      base: this.base.volume.total,
    };
  }

  get weight() {
    return {
      total:
        this.base.weight.total + this.boost.weight.total + this.flavorsWeight,
      flavors: this.flavorsWeight,
      boost: this.boost.weight.total,
      base: this.base.weight.total,
    };
  }
}

export type BatchType = ReturnType<typeof Batch>;

export const Batch = (data: BatchConstructor) => {
  const batch = new BatchInstance(data);
  return {
    volume: batch.volume,
    weight: batch.weight,
    base: {
      volume: batch.base.volume,
      weight: batch.base.weight,
    },
    boost: {
      volume: batch.boost.volume,
      weight: batch.boost.weight,
    },
    flavors: batch.flavors.map((flavor) => ({
      name: flavor.name,
      dosage: flavor.dosage,
      volume: flavor.volume,
      weight: flavor.weight,
    })),
    flavorsVolume: batch.flavorsVolume,
    flavorsWeight: batch.flavorsWeight,
  };
};
