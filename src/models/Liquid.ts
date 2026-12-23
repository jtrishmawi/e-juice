import { PG, VG } from "./constants";

interface LiquidConstructor {
  /** In mL, rounded to the nearest mL. */
  volume: number;
  /** Whole number (50 for 50%). The rest of the liquid is PG. */
  vg_percentage: number;
}

export class Liquid {
  private readonly _volume: number;
  private readonly vg_ratio: number;

  constructor({ volume, vg_percentage }: LiquidConstructor) {
    this._volume = Math.round(volume);
    this.vg_ratio = vg_percentage / 100;
  }

  /** PG is what VG leaves, so the split always adds up to the total. */
  get volume() {
    const vg = Math.round(this._volume * this.vg_ratio);
    return { total: this._volume, PG: this._volume - vg, VG: vg };
  }

  /** In grams, from the unrounded split to avoid rounding twice. */
  get weight() {
    const vg = Math.round(this._volume * this.vg_ratio * VG);
    const pg = Math.round(this._volume * (1 - this.vg_ratio) * PG);
    return { total: pg + vg, PG: pg, VG: vg };
  }
}
