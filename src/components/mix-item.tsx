import { formatDecimal, formatNumber } from "@/lib/utils";
import { DosedFlavor, DosedMix } from "@/models/Mix";
import { proposeVolume } from "@/models/Recipe";
import { StockRecipeData } from "@/models/Stock";
import { Flavor, getFlavorKey, getFlavorName } from "@/models/Vial";
import { ReactNode } from "react";

export const getMixName = (flavors: Flavor[]) =>
  flavors.map(({ name }) => name).join(" + ");

/** The one mixes are dosed for, in mL. */
export const getMixVolume = (data: StockRecipeData) =>
  data.batch_volume ?? proposeVolume(data);

const describeFlavor = ({ dosage, volume, missing, isPast }: DosedFlavor) =>
  [
    `${formatNumber(dosage)} %, ${formatDecimal(volume)} mL`,
    missing > 0 && `il manque ${formatDecimal(missing)} mL`,
    isPast && "à racheter",
  ]
    .filter(Boolean)
    .join(", ");

type MixItemProps = {
  mix: DosedMix;
  /** Its buttons. */
  children: ReactNode;
};

/** What to pour for a mix, and why it goes together. */
export const MixItem = ({ mix, children }: MixItemProps) => (
  <li className="space-y-2 py-4">
    <h3 className="font-semibold wrap-anywhere">{getMixName(mix.flavors)}</h3>
    {/* Safari drops the list role of lists without markers. */}
    <ul role="list" className="space-y-1 text-sm">
      {mix.flavors.map((flavor) => (
        <li key={getFlavorKey(flavor)} className="wrap-anywhere">
          {`${getFlavorName(flavor)} : ${describeFlavor(flavor)}`}
        </li>
      ))}
    </ul>
    <p className="text-muted-foreground text-sm wrap-anywhere">{mix.reason}</p>
    <div className="flex flex-wrap gap-2">{children}</div>
  </li>
);
