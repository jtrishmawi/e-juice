import { RatingField } from "@/components/rating-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { formatDecimal, formatNumber } from "@/lib/utils";
import { Bottle } from "@/models/Bottle";
import { summarizeMixes } from "@/models/Mix";
import { Rating } from "@/models/Rating";
import { getFlavorName } from "@/models/Vial";
import { useId, useState } from "react";

const date = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "long",
  timeStyle: "short",
});

export const getBottleName = ({ confirmed_at }: Bottle) =>
  `la bouteille du ${date.format(confirmed_at)}`;

const describeIngredient = (ingredient: Bottle["ingredients"][number]) => {
  const { finished_vials } = ingredient;
  const finished =
    finished_vials > 1 ? `, ${finished_vials} flacons finis` : ", flacon fini";
  return `${getFlavorName(ingredient)} : ${formatDecimal(ingredient.volume)} mL${finished_vials > 0 ? finished : ""}`;
};

const count = (number: number, word: string) =>
  `${number} ${word}${number > 1 ? "s" : ""}`;

type Filter = Rating["verdict"] | "all";

const FILTERS: Record<Filter, string> = {
  all: "Toutes",
  liked: "Aimées",
  failed: "Ratées",
};

const describeFiltered = (filter: Filter, number: number) => {
  if (filter === "all") return undefined;
  const word = filter === "liked" ? "aimée" : "ratée";
  if (number === 0) return `Aucune bouteille ${word}.`;
  return `${count(number, "bouteille")} ${word}${number > 1 ? "s" : ""}.`;
};

type BottleHistoryProps = {
  /** The most recent first. */
  bottles: Bottle[];
  titleId: string;
  getCancelButtonId: (id: number) => string;
  onCancel: (bottle: Bottle) => void;
  /** Fills the recipe with it. */
  onRedo: (bottle: Bottle) => void;
  /** Returns the reason when it could not be saved. */
  onRate: (
    bottle: Bottle,
    rating: Rating | null
  ) => Promise<string | undefined>;
  /** The filter took away the bottle that had the focus. */
  onHidden: () => void;
};

export const BottleHistory = ({
  bottles,
  titleId,
  getCancelButtonId,
  onCancel,
  onRedo,
  onRate,
  onHidden,
}: BottleHistoryProps) => {
  const [filter, setFilter] = useState<Filter>("all");
  const id = useId();
  const shown =
    filter === "all"
      ? bottles
      : bottles.filter(({ rating }) => rating?.verdict === filter);
  const { liked, failed, finishedVials } = summarizeMixes(bottles);

  const rate = async (bottle: Bottle, rating: Rating | null) => {
    const error = await onRate(bottle, rating);
    if (!error && filter !== "all" && rating?.verdict !== filter) onHidden();
    return error;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id={titleId} tabIndex={-1} className="outline-none">
            Mes bouteilles
          </h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {bottles.length === 0 ? (
          <p className="text-muted-foreground">
            Aucune bouteille pour le moment. Confirmez-en une depuis la recette.
          </p>
        ) : (
          <>
            <p className="text-sm">
              {`Mélanges proposés par l'IA : ${count(liked, "aimé")}, ${count(failed, "raté")}. Flacons finis grâce à eux : ${finishedVials}.`}
            </p>
            <div className="grid justify-items-start gap-2">
              <Label htmlFor={id}>Bouteilles à afficher</Label>
              <NativeSelect
                id={id}
                value={filter}
                onChange={(event) => setFilter(event.target.value as Filter)}
              >
                {Object.entries(FILTERS).map(([value, label]) => (
                  <NativeSelectOption key={value} value={value}>
                    {label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            {/* Always there: screen readers can miss one that appears full. */}
            <div role="status" className="text-sm">
              {describeFiltered(filter, shown.length)}
            </div>
          </>
        )}
        {shown.length > 0 && (
          <ul role="list" className="divide-y border-t">
            {shown.map((bottle) => (
              <li key={bottle.id} className="space-y-2 py-4">
                <h3 className="font-semibold">
                  {date.format(bottle.confirmed_at)}
                </h3>
                <p className="text-sm">
                  {`${formatDecimal(bottle.volume)} mL à ${formatNumber(bottle.nicotine)} mg/mL (volume proposé : ${formatDecimal(bottle.proposed_volume)} mL)`}
                </p>
                {bottle.is_proposed && (
                  <p className="text-sm">Mélange proposé par l&apos;IA</p>
                )}
                {bottle.ingredients.map((ingredient, index) => (
                  <p key={index} className="text-sm wrap-anywhere">
                    {describeIngredient(ingredient)}
                  </p>
                ))}
                <RatingField
                  rating={bottle.rating}
                  name={getBottleName(bottle)}
                  onSave={(rating) => rate(bottle, rating)}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`Refaire ${getBottleName(bottle)}`}
                    onClick={() => onRedo(bottle)}
                  >
                    Refaire
                  </Button>
                  <Button
                    id={getCancelButtonId(bottle.id)}
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`Annuler ${getBottleName(bottle)}`}
                    onClick={() => onCancel(bottle)}
                  >
                    Annuler
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};
