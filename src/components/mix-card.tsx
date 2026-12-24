import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { useMixes } from "@/hooks/use-mixes";
import { Stock } from "@/hooks/use-stock";
import { formatDecimal, formatNumber } from "@/lib/utils";
import {
  DosedFlavor,
  DosedMix,
  doseMixes,
  isSameMix,
  MixSearch,
} from "@/models/Mix";
import { proposeVolume } from "@/models/Recipe";
import { listFlavors, StockRecipeData } from "@/models/Stock";
import { getFlavorKey, getFlavorName } from "@/models/Vial";
import { useId, useState } from "react";

const getMixName = (flavors: DosedFlavor[]) =>
  flavors.map(({ name }) => name).join(" + ");

const describeSearch = (search: MixSearch, count: number) => {
  switch (search.status) {
    case "tasting":
      return "L'IA cherche sur le web les saveurs de vos arômes. Cela peut prendre plusieurs minutes, la recette reste utilisable.";
    case "mixing":
      return "L'IA prépare les mélanges. La recette reste utilisable.";
    case "done": {
      const first = getFlavorName(search.first);
      if (count === 0) {
        return `Aucun mélange trouvé avec ${first}. Réessayez, ou prenez un autre arôme.`;
      }
      return `${count > 1 ? `${count} mélanges` : "Un mélange"} avec ${first}.`;
    }
    default:
      return undefined;
  }
};

const describeFlavor = ({ dosage, volume, missing, isPast }: DosedFlavor) =>
  [
    `${formatNumber(dosage)} %, ${formatDecimal(volume)} mL`,
    missing > 0 && `il manque ${formatDecimal(missing)} mL`,
    isPast && "à racheter",
  ]
    .filter(Boolean)
    .join(", ");

type MixCardProps = {
  stock: Stock;
  /** Missing while a field of the recipe holds no usable value. */
  data?: StockRecipeData;
  onPick: (flavors: DosedFlavor[]) => void;
};

/** Mixes proposed by the AI with the flavors of the list. */
export const MixCard = ({ stock, data, onPick }: MixCardProps) => {
  const { status, vials, tastes } = stock;
  const { search, isBusy, start } = useMixes(stock);
  const [wantedKey, setWantedKey] = useState("");
  const id = useId();

  if (status !== "ready" || !vials) return null;

  const flavors = listFlavors(vials);
  const available = flavors.filter((flavor) => flavor.available > 0);
  if (available.length === 0) return null;
  const wanted =
    available.find(({ key }) => key === wantedKey) ?? available[0];

  const listed = new Set(flavors.map(({ key }) => key));
  const unknown = (tastes ?? []).filter(
    (one) => one.tastes === "" && listed.has(getFlavorKey(one))
  );

  const mixes: DosedMix[] =
    search.status === "done" && data
      ? doseMixes(search.mixes, vials, data.batch_volume ?? proposeVolume(data))
      : [];
  const picked =
    data && mixes.find((mix) => isSameMix(data.flavors, mix.flavors));
  const isHidden = search.status === "done" && !data;

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>
          <h2>Idées de mélanges</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* The select sits in a wrapper that takes no class. */}
        <div className="grid gap-2 [&>div]:w-full">
          <Label htmlFor={id}>Premier arôme du mélange</Label>
          <NativeSelect
            id={id}
            value={wanted.key}
            onChange={(event) => setWantedKey(event.target.value)}
          >
            {available.map((flavor) => (
              <NativeSelectOption key={flavor.key} value={flavor.key}>
                {`${getFlavorName(flavor)} (${formatNumber(flavor.available)} mL)`}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            aria-disabled={isBusy}
            className="aria-disabled:opacity-60"
            onClick={() => start({ name: wanted.name, brand: wanted.brand })}
          >
            Proposer des mélanges
          </Button>
          <Button
            type="button"
            variant="outline"
            aria-disabled={isBusy}
            className="aria-disabled:opacity-60"
            onClick={() => start(null)}
          >
            Tirer au sort
          </Button>
        </div>

        {/* Always there: screen readers can miss one that appears full. */}
        <div role="status" className="space-y-2 text-sm wrap-anywhere">
          <p className="empty:hidden">
            {isHidden
              ? "Corrigez la recette pour voir les mélanges."
              : describeSearch(search, mixes.length)}
          </p>
          <p className="empty:hidden">
            {picked &&
              `La recette est remplie avec ${getMixName(picked.flavors)}.`}
          </p>
        </div>
        <p role="alert" className="text-destructive text-sm empty:hidden">
          {search.status === "failed" && search.error}
        </p>

        {mixes.length > 0 && (
          // Safari drops the list role of lists without markers.
          <ul role="list" className="divide-y border-t">
            {mixes.map((mix) => {
              const name = getMixName(mix.flavors);
              const pickLabel =
                mix === picked ? "Mélange choisi" : "Choisir ce mélange";
              return (
                <li
                  key={JSON.stringify(mix.flavors.map(getFlavorKey))}
                  className="space-y-2 py-4"
                >
                  <h3 className="font-semibold wrap-anywhere">{name}</h3>
                  <ul role="list" className="space-y-1 text-sm">
                    {mix.flavors.map((flavor) => (
                      <li key={getFlavorKey(flavor)} className="wrap-anywhere">
                        {`${getFlavorName(flavor)} : ${describeFlavor(flavor)}`}
                      </li>
                    ))}
                  </ul>
                  <p className="text-muted-foreground text-sm wrap-anywhere">
                    {mix.reason}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`${pickLabel} : ${name}`}
                    onClick={() => onPick(mix.flavors)}
                  >
                    {pickLabel}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}

        {unknown.length > 0 && (
          <p className="text-muted-foreground text-sm wrap-anywhere">
            {`Saveurs inconnues, donc hors des mélanges : ${unknown.map(getFlavorName).join(" ; ")}. Écrivez-les dans « Mes arômes ».`}
          </p>
        )}
      </CardContent>
    </Card>
  );
};
