import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, formatDecimal } from "@/lib/utils";
import { RecipeType } from "@/models/Recipe";

type RecipeCardProps = {
  /** Missing while a field holds no usable value. */
  recipe?: RecipeType;
  /** In mL. */
  bottleSize: number;
  className?: string;
};

const getWarnings = (recipe: RecipeType | undefined, bottleSize: number) => {
  if (!recipe) {
    return ["Corrigez les valeurs saisies pour voir la recette."];
  }
  if (recipe.error) {
    return [
      recipe.error === "nicotine-too-high"
        ? "Le taux de nicotine demandé dépasse celui du booster."
        : `Les arômes et le booster ne tiennent pas dans ${formatDecimal(recipe.volume)} mL.`,
    ];
  }

  const warnings = [];
  if (recipe.isBottleTooSmall) {
    warnings.push(
      `La bouteille est trop petite : ${formatDecimal(recipe.volume)} mL de liquide pour une bouteille de ${formatDecimal(bottleSize)} mL.`
    );
  }
  if (recipe.missingBooster > 0) {
    warnings.push(
      `Il manque ${formatDecimal(recipe.missingBooster)} mL de booster pour ce volume.`
    );
  }
  return warnings;
};

export const RecipeCard = ({
  recipe,
  bottleSize,
  className,
}: RecipeCardProps) => (
  <Card className={cn("min-w-0", className)}>
    <CardHeader>
      <CardTitle>
        <h2>À verser, dans l&apos;ordre</h2>
      </CardTitle>
    </CardHeader>
    <CardContent className="px-2 sm:px-6">
      {/* Read out by screen readers, as other fields can change the volume. */}
      <div role="status" className="mb-4 space-y-2">
        {recipe && !recipe.error && (
          <CardDescription className="px-4 sm:px-0">
            {`Volume total : ${formatDecimal(recipe.volume)} mL`}
          </CardDescription>
        )}
        {getWarnings(recipe, bottleSize).map((warning) => (
          <Alert key={warning} role={undefined} variant="destructive">
            <AlertDescription>{warning}</AlertDescription>
          </Alert>
        ))}
      </div>
      {recipe && !recipe.error && (
        <Table>
          <TableCaption className="sr-only">
            Ingrédients à verser, dans l&apos;ordre
          </TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Ingrédient</TableHead>
              <TableHead scope="col" className="text-right">
                Volume
              </TableHead>
              <TableHead scope="col" className="text-right">
                Poids
              </TableHead>
              <TableHead scope="col" className="text-right">
                Cumul
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recipe.steps.map((step, index) => (
              <TableRow key={index}>
                <TableHead scope="row" className="whitespace-normal">
                  {step.name.trim() || `Arôme ${index + 1}`}
                </TableHead>
                <TableCell className="text-right tabular-nums">
                  {`${formatDecimal(step.volume)} mL`}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {`${formatDecimal(step.weight)} g`}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {`${formatDecimal(step.pouredWeight)} g`}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </CardContent>
  </Card>
);
