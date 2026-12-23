import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { cn, formatNumber } from "@/lib/utils";
import { FlavorStock, listFlavors } from "@/models/Stock";
import { Flavor, getFlavorKey, getFlavorName, Vial } from "@/models/Vial";
import { useId } from "react";

type FlavorSelectProps = {
  vials: Vial[];
  /** Missing when the flavor was typed. */
  value?: Partial<Flavor> | null;
  onPick: (flavor: FlavorStock | undefined) => void;
  className?: string;
};

export const FlavorSelect = ({
  vials,
  value,
  onPick,
  className,
}: FlavorSelectProps) => {
  const id = useId();
  const picked = value && { name: value.name ?? "", brand: value.brand ?? "" };
  const pickedKey = picked ? getFlavorKey(picked) : "";
  // One that ran out cannot be picked, but stays when it already is.
  const flavors = listFlavors(vials).filter(
    ({ key, available }) => available > 0 || key === pickedKey
  );

  return (
    // The select sits in a wrapper that takes no class.
    <div className={cn("grid gap-2 [&>div]:w-full", className)}>
      <Label htmlFor={id}>Arôme de ma liste</Label>
      <NativeSelect
        id={id}
        value={pickedKey}
        onChange={(event) =>
          onPick(flavors.find(({ key }) => key === event.target.value))
        }
      >
        <NativeSelectOption value="">Saisi à la main</NativeSelectOption>
        {flavors.map((flavor) => (
          <NativeSelectOption key={flavor.key} value={flavor.key}>
            {`${getFlavorName(flavor)} (${formatNumber(flavor.available)} mL)`}
          </NativeSelectOption>
        ))}
        {picked && !flavors.some(({ key }) => key === pickedKey) && (
          <NativeSelectOption value={pickedKey}>
            {`${getFlavorName(picked)} (plus dans la liste)`}
          </NativeSelectOption>
        )}
      </NativeSelect>
    </div>
  );
};
