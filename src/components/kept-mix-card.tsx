import { getMixName, getMixVolume, MixItem } from "@/components/mix-item";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Stock } from "@/hooks/use-stock";
import {
  DosedFlavor,
  doseMixes,
  getMixKey,
  isSameMix,
  KeptMix,
} from "@/models/Mix";
import { listFlavors, StockRecipeData } from "@/models/Stock";
import { getFlavorKey, getFlavorName } from "@/models/Vial";
import { useRef, useState } from "react";

type KeptMixCardProps = {
  stock: Stock;
  /** Missing while a field of the recipe holds no usable value. */
  data?: StockRecipeData;
  onPick: (flavors: DosedFlavor[]) => void;
};

/** The mixes to try later. They leave once a bottle is made of them. */
export const KeptMixCard = ({ stock, data, onPick }: KeptMixCardProps) => {
  const { status, vials, keptMixes = [], change } = stock;
  const [removal, setRemoval] = useState<{ done?: KeptMix; error?: string }>();
  const isRemoving = useRef(false);
  const card = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  if (status !== "ready" || !vials) return null;
  // Stays after the last removal, to say so.
  if (vials.length === 0 && keptMixes.length === 0 && !removal) return null;

  // It can have been kept again since.
  const removedKey = removal?.done && getMixKey(removal.done.flavors);
  const isRemoved =
    !!removedKey &&
    !keptMixes.some((mix) => getMixKey(mix.flavors) === removedKey);

  const mixes = data ? doseMixes(keptMixes, vials, getMixVolume(data)) : [];
  const listed = new Set(listFlavors(vials).map(({ key }) => key));
  /** Their flavors were deleted or renamed, so nothing gives their dosages. */
  const lost = keptMixes.flatMap((mix) => {
    const gone = mix.flavors.filter((one) => !listed.has(getFlavorKey(one)));
    return gone.length > 0 ? [{ mix, gone }] : [];
  });

  const remove = async (mix: KeptMix) => {
    if (isRemoving.current) return;
    isRemoving.current = true;
    setRemoval(undefined);
    const result = await change(`/api/mixes/kept/${mix.id}`, "DELETE");
    isRemoving.current = false;
    if ("error" in result && !result.isGone) {
      setRemoval({ error: result.error });
      return;
    }
    setRemoval({ done: mix });
    // The button goes away with its mix. Leaves alone who went on elsewhere.
    const { activeElement, body } = document;
    if (activeElement === body || card.current?.contains(activeElement)) {
      title.current?.focus();
    }
  };

  const removeButton = (mix: KeptMix) => (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-label={`Retirer de la liste à essayer : ${getMixName(mix.flavors)}`}
      onClick={() => remove(mix)}
    >
      Retirer
    </Button>
  );

  return (
    <Card ref={card} className="min-w-0">
      <CardHeader>
        <CardTitle>
          <h2 ref={title} tabIndex={-1} className="outline-none">
            À essayer
          </h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Always there: screen readers can miss one that appears full. */}
        <div role="status" className="text-sm wrap-anywhere">
          {isRemoved && `${getMixName(removal.done!.flavors)} retiré.`}
        </div>
        <p role="alert" className="text-destructive text-sm empty:hidden">
          {removal?.error}
        </p>
        {keptMixes.length === 0 && (
          <p className="text-muted-foreground text-sm">
            Gardez un mélange proposé pour le retrouver ici.
          </p>
        )}
        {keptMixes.length > 0 && !data && (
          <p className="text-sm">Corrigez la recette pour voir les mélanges.</p>
        )}
        {mixes.length + lost.length > 0 && (
          <ul role="list" className="divide-y border-t">
            {mixes.map((mix) => {
              const isPicked = !!data && isSameMix(data.flavors, mix.flavors);
              const pickLabel = isPicked
                ? "Mélange choisi"
                : "Choisir ce mélange";
              return (
                <MixItem key={mix.mix.id} mix={mix}>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`${pickLabel}, à essayer : ${getMixName(mix.flavors)}`}
                    onClick={() => onPick(mix.flavors)}
                  >
                    {pickLabel}
                  </Button>
                  {removeButton(mix.mix)}
                </MixItem>
              );
            })}
            {lost.map(({ mix, gone }) => (
              <li key={mix.id} className="space-y-2 py-4">
                <h3 className="font-semibold wrap-anywhere">
                  {getMixName(mix.flavors)}
                </h3>
                <p className="text-sm wrap-anywhere">
                  {`Plus dans vos arômes : ${gone.map(getFlavorName).join(" ; ")}. Ajoutez-le pour revoir les quantités.`}
                </p>
                <p className="text-muted-foreground text-sm wrap-anywhere">
                  {mix.reason}
                </p>
                {removeButton(mix)}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};
