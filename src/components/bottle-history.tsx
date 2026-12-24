import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDecimal, formatNumber } from "@/lib/utils";
import { Bottle } from "@/models/Bottle";
import { getFlavorName } from "@/models/Vial";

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

type BottleHistoryProps = {
  /** The most recent first. */
  bottles: Bottle[];
  titleId: string;
  getCancelButtonId: (id: number) => string;
  onCancel: (bottle: Bottle) => void;
};

export const BottleHistory = ({
  bottles,
  titleId,
  getCancelButtonId,
  onCancel,
}: BottleHistoryProps) => (
  <Card>
    <CardHeader>
      <CardTitle>
        <h2 id={titleId} tabIndex={-1} className="outline-none">
          Mes bouteilles
        </h2>
      </CardTitle>
    </CardHeader>
    <CardContent>
      {bottles.length === 0 ? (
        <p className="text-muted-foreground">
          Aucune bouteille pour le moment. Confirmez-en une depuis la recette.
        </p>
      ) : (
        <ul role="list" className="divide-y border-t">
          {bottles.map((bottle) => (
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
            </li>
          ))}
        </ul>
      )}
    </CardContent>
  </Card>
);
