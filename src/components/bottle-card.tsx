import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Stock } from "@/hooks/use-stock";
import { cn, formatDecimal, formatNumber } from "@/lib/utils";
import { BottleData } from "@/models/Bottle";
import { proposeVolume, RecipeType } from "@/models/Recipe";
import { checkStock, FlavorStock, StockRecipeData } from "@/models/Stock";
import { getFlavorName, Vial } from "@/models/Vial";
import { useRef, useState } from "react";

const describeBottle = (
  data: StockRecipeData,
  recipe: Extract<RecipeType, { error?: undefined }>
): Omit<BottleData, "key" | "is_proposed"> => ({
  proposed_volume: proposeVolume(data),
  volume: recipe.volume,
  nicotine: data.batch_nicotin_concentration,
  // The flavors are poured first, in the order of the form.
  ingredients: recipe.steps
    .map(({ kind, name, volume }, index) => {
      const stock = kind === "flavor" ? data.flavors[index].stock : null;
      return {
        kind,
        name: stock?.name ?? name.slice(0, 100),
        brand: stock?.brand ?? "",
        volume,
        is_from_stock: !!stock,
      };
    })
    .filter(({ volume }) => volume > 0),
});

type SentBottle = {
  key: string;
  /** Tells whether the recipe is still the one that was sent. */
  content: string;
  volume: number;
  isFromStock: boolean;
  error?: string;
};

type BottleCardProps = {
  stock: Stock;
  /** Missing while a field holds no usable value. */
  data?: StockRecipeData;
  recipe?: RecipeType;
  /** The recipe is a mix the AI proposed. */
  isProposed: boolean;
  onVolumeChange: (volume: number) => void;
  /** Uses the flavor in place of the ones on these lines. */
  onReplace: (indexes: number[], flavor: FlavorStock) => void;
  onConnect: () => void;
  className?: string;
};

/** Compares the recipe with the stock, and takes it out once it is made. */
export const BottleCard = ({
  stock,
  data,
  recipe,
  isProposed,
  onVolumeChange,
  onReplace,
  onConnect,
  className,
}: BottleCardProps) => {
  const { status, vials, bottles, change } = stock;
  /**
   * The last bottle that was sent, whether it arrived or not. The recipe can
   * have changed since, even before the answer.
   */
  const [sent, setSent] = useState<SentBottle>();
  const [isSending, setIsSending] = useState(false);
  const [purchase, setPurchase] = useState<{ done?: string; error?: string }>();
  const isBusy = useRef(false);
  const card = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  /** The buttons go away once pressed. Leaves alone who went on elsewhere. */
  const focusTitle = () => {
    const { activeElement, body } = document;
    if (activeElement === body || card.current?.contains(activeElement)) {
      title.current?.focus();
    }
  };

  const bottle =
    data && recipe && !recipe.error ? describeBottle(data, recipe) : undefined;
  const content = JSON.stringify(bottle);
  const isSaved = !!sent && !!bottles?.some(({ key }) => key === sent.key);
  const isConfirmed = isSaved && sent.content === content;

  // Only its answer was lost: the error must not come back later.
  if (isSaved && sent.error) setSent({ ...sent, error: undefined });
  const { shortages, feasibleVolume } =
    data && vials && !isConfirmed
      ? checkStock(data, vials)
      : { shortages: [], feasibleVolume: undefined };

  /** Ignores a second press while the server has not answered the first. */
  const once = async (action: () => Promise<void>) => {
    if (isBusy.current) return;
    isBusy.current = true;
    setPurchase(undefined);
    try {
      await action();
    } finally {
      isBusy.current = false;
    }
  };

  const confirm = (confirmed: ReturnType<typeof describeBottle>) =>
    once(async () => {
      const attempt: SentBottle = {
        // The same key again, so that a lost answer does not count twice.
        key: sent?.content === content ? sent.key : crypto.randomUUID(),
        content,
        volume: confirmed.volume,
        isFromStock: confirmed.ingredients.some((one) => one.is_from_stock),
      };
      setSent(attempt);
      setIsSending(true);
      const result = await change("/api/bottles", "POST", {
        key: attempt.key,
        is_proposed: isProposed,
        ...confirmed,
      });
      setIsSending(false);
      if (!("error" in result)) {
        focusTitle();
        return;
      }
      setSent({
        ...attempt,
        error: result.isUnanswered
          ? "Le serveur ne répond pas : la bouteille n'est pas confirmée. Réessayez, elle ne comptera qu'une fois."
          : result.error,
      });
    });

  const buyAgain = (vial: Vial) =>
    once(async () => {
      const result = await change(`/api/vials/${vial.id}/purchase`, "POST");
      setPurchase(
        "error" in result
          ? { error: result.error }
          : {
              done: `${getFlavorName(vial)} racheté, nouveau flacon de ${formatNumber(vial.size)} mL.`,
            }
      );
      // Even after an error: the list is loaded again, and can lose the button.
      focusTitle();
    });

  /** Another recipe would get another key, and count as another bottle. */
  const getSentError = () => {
    if (!sent?.error) return undefined;
    return sent.content === content
      ? sent.error
      : `La bouteille de ${formatDecimal(sent.volume)} mL n'est pas confirmée. Revenez à sa recette pour réessayer.`;
  };

  if (status === "loading") return null;
  if (vials && !bottle && !sent) return null;

  return (
    <Card ref={card} className={cn("min-w-0", className)}>
      <CardHeader>
        <CardTitle>
          <h2 ref={title} tabIndex={-1} className="outline-none">
            Ma bouteille
          </h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {status === "unreachable" && (
          <p className="text-muted-foreground text-sm">
            Le serveur ne répond pas : vos arômes ne sont pas disponibles. La
            recette marche sans eux.
          </p>
        )}
        {status === "disconnected" && (
          <>
            <p className="text-muted-foreground text-sm">
              Connectez-vous pour choisir dans vos arômes et garder vos
              bouteilles.
            </p>
            <Button type="button" variant="outline" onClick={onConnect}>
              Me connecter
            </Button>
          </>
        )}
        {vials && (
          <>
            {/* Always there: screen readers can miss one that appears full. */}
            <div role="status" className="space-y-2">
              {isSaved && (
                <p className="text-sm">
                  {`Bouteille de ${formatDecimal(sent.volume)} mL enregistrée.`}
                  {sent.isFromStock && " Le reste de vos flacons a baissé."}
                </p>
              )}
              {purchase?.done && <p className="text-sm">{purchase.done}</p>}
              {shortages.map(({ flavor, missing }) => (
                <Alert
                  key={getFlavorName(flavor)}
                  role={undefined}
                  variant="destructive"
                >
                  <AlertDescription className="wrap-anywhere">
                    {`Il manque ${formatDecimal(missing)} mL de ${getFlavorName(flavor)}.`}
                  </AlertDescription>
                </Alert>
              ))}
            </div>
            {shortages.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {feasibleVolume !== undefined && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onVolumeChange(feasibleVolume);
                      focusTitle();
                    }}
                  >
                    {`Préparer ${formatDecimal(feasibleVolume)} mL à la place`}
                  </Button>
                )}
                {shortages.map(({ flavor, indexes, toBuy, alternatives }) => (
                  <div
                    key={getFlavorName(flavor)}
                    role="group"
                    aria-label={`Remplacer ou racheter ${getFlavorName(flavor)}`}
                    className="contents"
                  >
                    {toBuy && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-auto min-h-8 max-w-full whitespace-normal"
                        onClick={() => buyAgain(toBuy)}
                      >
                        {`Racheter ${getFlavorName(flavor)} (${formatNumber(toBuy.size)} mL)`}
                      </Button>
                    )}
                    {alternatives.map((other) => (
                      <Button
                        key={other.key}
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-auto min-h-8 max-w-full whitespace-normal"
                        onClick={() => {
                          onReplace(indexes, other);
                          focusTitle();
                        }}
                      >
                        {`Prendre ${getFlavorName(other)} à ${formatNumber(other.vial.dosage)} %`}
                      </Button>
                    ))}
                  </div>
                ))}
              </div>
            )}
            {isConfirmed ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSent(undefined);
                  focusTitle();
                }}
              >
                Préparer la même à nouveau
              </Button>
            ) : (
              bottle && (
                <Button
                  type="button"
                  aria-disabled={isSending}
                  onClick={() => confirm(bottle)}
                >
                  {isSending
                    ? "Enregistrement…"
                    : "J'ai préparé cette bouteille"}
                </Button>
              )
            )}
            <p role="alert" className="text-destructive text-sm empty:hidden">
              {purchase?.error ?? getSentError()}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
};
