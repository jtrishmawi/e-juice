import { getMixName, getMixVolume, MixItem } from "@/components/mix-item";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { useMixes } from "@/hooks/use-mixes";
import { Stock } from "@/hooks/use-stock";
import { formatNumber } from "@/lib/utils";
import {
  DosedFlavor,
  doseMixes,
  getMixKey,
  isSameMix,
  listFailures,
  Mix,
  MixSearch,
} from "@/models/Mix";
import { listFlavors, StockRecipeData } from "@/models/Stock";
import { getFlavorKey, getFlavorName } from "@/models/Vial";
import { useId, useRef, useState } from "react";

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

type MixCardProps = {
  stock: Stock;
  /** Missing while a field of the recipe holds no usable value. */
  data?: StockRecipeData;
  onPick: (flavors: DosedFlavor[]) => void;
};

/** Mixes proposed by the AI with the flavors of the list. */
export const MixCard = ({ stock, data, onPick }: MixCardProps) => {
  const { status, vials, tastes, bottles, ratings, keptMixes, change } = stock;
  const { search, isBusy, start } = useMixes(stock);
  const [wantedKey, setWantedKey] = useState("");
  /** What became of the last mixes to keep. */
  const [keeping, setKeeping] = useState<{ mixes?: Mix[]; error?: string }>();
  const isKeeping = useRef(false);
  const id = useId();

  if (status !== "ready" || !vials) return null;

  const { isFailedFlavor, isFailedMix } = listFailures(
    bottles ?? [],
    ratings ?? []
  );
  const flavors = listFlavors(vials);
  const available = flavors.filter(
    (flavor) => flavor.available > 0 && !isFailedFlavor(flavor)
  );
  if (available.length === 0) return null;
  const wanted =
    available.find(({ key }) => key === wantedKey) ?? available[0];

  const listed = new Set(flavors.map(({ key }) => key));
  const unknown = (tastes ?? []).filter(
    (one) => one.tastes === "" && listed.has(getFlavorKey(one))
  );

  // One can have been rated since the search.
  const proposed =
    search.status === "done"
      ? search.mixes.filter((mix) => !isFailedMix(mix.flavors))
      : [];
  const mixes = data ? doseMixes(proposed, vials, getMixVolume(data)) : [];
  const picked =
    data && mixes.find((mix) => isSameMix(data.flavors, mix.flavors));
  const isHidden = search.status === "done" && !data;

  const kept = new Set(keptMixes?.map((mix) => getMixKey(mix.flavors)));
  const isKept = ({ flavors }: Mix) => kept.has(getMixKey(flavors));
  const toKeep = mixes.map(({ mix }) => mix).filter((mix) => !isKept(mix));

  const keep = async (chosen: Mix[]) => {
    if (chosen.length === 0 || isKeeping.current) return;
    isKeeping.current = true;
    setKeeping(undefined);
    const result = await change("/api/mixes/kept", "POST", { mixes: chosen });
    isKeeping.current = false;
    setKeeping(
      "error" in result ? { error: result.error } : { mixes: chosen }
    );
  };
  // One can have been removed, or made, since.
  const justKept = (keeping?.mixes ?? []).filter(isKept);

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
          <p className="empty:hidden">
            {justKept.length > 0 &&
              `${justKept.map((mix) => getMixName(mix.flavors)).join(", ")} : dans « À essayer ».`}
          </p>
        </div>
        <p role="alert" className="text-destructive text-sm empty:hidden">
          {search.status === "failed" && search.error}
        </p>
        <p role="alert" className="text-destructive text-sm empty:hidden">
          {keeping?.error}
        </p>

        {mixes.length > 1 && (
          // Stays once pressed, to keep the focus.
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-disabled={toKeep.length === 0}
            className="aria-disabled:opacity-60"
            onClick={() => keep(toKeep)}
          >
            {toKeep.length === 0 ? "Tous gardés" : "Tout garder"}
          </Button>
        )}
        {mixes.length > 0 && (
          <ul role="list" className="divide-y border-t">
            {mixes.map((mix) => {
              const name = getMixName(mix.flavors);
              const pickLabel =
                mix === picked ? "Mélange choisi" : "Choisir ce mélange";
              const isAlreadyKept = isKept(mix.mix);
              const keepLabel = isAlreadyKept ? "Gardé" : "Garder";
              return (
                <MixItem key={getMixKey(mix.flavors)} mix={mix}>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`${pickLabel} : ${name}`}
                    onClick={() => onPick(mix.flavors)}
                  >
                    {pickLabel}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`${keepLabel} : ${name}`}
                    aria-disabled={isAlreadyKept}
                    className="aria-disabled:opacity-60"
                    onClick={() => {
                      if (!isAlreadyKept) void keep([mix.mix]);
                    }}
                  >
                    {keepLabel}
                  </Button>
                </MixItem>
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
