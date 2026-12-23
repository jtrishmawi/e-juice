import { PG, VG } from "./constants";

interface LiquidConstructor {
  /** In mL. */
  volume: number;
  /** Whole number (50 for 50%). The rest of the liquid is PG. */
  vg_percentage: number;
}

/** Keeps exact values: rounding is left to the display. */
export class Liquid {
  private readonly _volume: number;
  private readonly vg_ratio: number;

  constructor({ volume, vg_percentage }: LiquidConstructor) {
    this._volume = volume;
    this.vg_ratio = vg_percentage / 100;
  }

  /** PG is what VG leaves. */
  get volume() {
    const vg = this._volume * this.vg_ratio;
    return { total: this._volume, PG: this._volume - vg, VG: vg };
  }

  /** In grams. */
  get weight() {
    const { PG: pgVolume, VG: vgVolume } = this.volume;
    const pg = pgVolume * PG;
    const vg = vgVolume * VG;
    return { total: pg + vg, PG: pg, VG: vg };
  }
}
