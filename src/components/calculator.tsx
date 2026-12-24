"use client";

import { Bottle } from "@/components/bottle";
import { BottleCard } from "@/components/bottle-card";
import { BottleSizeField } from "@/components/bottle-size-field";
import { FlavorSelect } from "@/components/flavor-select";
import { KeptMixCard } from "@/components/kept-mix-card";
import { MixCard } from "@/components/mix-card";
import { RecipeCard } from "@/components/recipe-card";
import { Button } from "@/components/ui/button";
import { Fieldset } from "@/components/ui/fieldset";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { DEFAULT_BOTTLE_SIZE } from "@/hooks/use-bottle-sizes";
import { Stock } from "@/hooks/use-stock";
import { inputValue, toNumber } from "@/lib/input-value";
import { cn } from "@/lib/utils";
import { Bottle as BottleRecord } from "@/models/Bottle";
import { BOOSTER_VOLUME, proposeVolume, Recipe } from "@/models/Recipe";
import { DosedFlavor, isSameMix } from "@/models/Mix";
import { FlavorStock, listBottleLines, StockRecipeData } from "@/models/Stock";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleX, PlusCircle } from "lucide-react";
import { Ref, useImperativeHandle, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { z } from "zod/v4";

const positive = z
  .number({ error: "Saisissez un nombre." })
  .positive({ error: "Saisissez un nombre supérieur à 0." });

const positiveOrZero = inputValue.pipe(
  z
    .number({ error: "Saisissez un nombre." })
    .min(0, { error: "Saisissez un nombre positif." })
);

const percentage = inputValue.pipe(
  z
    .number({ error: "Saisissez un nombre." })
    .min(0, { error: "Saisissez un nombre entre 0 et 100." })
    .max(100, { error: "Saisissez un nombre entre 0 et 100." })
);

const flavorSchema = z.object({
  name: z.string(),
  dosage: percentage,
  vg_percentage: percentage,
  /** The flavor picked from the list, if it was. */
  stock: z.object({ name: z.string(), brand: z.string() }).nullable(),
});

/** What the calculation needs. */
const recipeSchema = z.object({
  bottle_size: z.number().positive(),
  boosters: inputValue.pipe(
    z
      .int({ error: "Saisissez un nombre entier." })
      .min(1, { error: "Saisissez au moins 1 booster." })
  ),
  /** Blank for the proposed volume. */
  batch_volume: inputValue.pipe(positive.optional()),
  batch_nicotin_concentration: positiveOrZero,
  base_vg_percentage: percentage,
  nicotin_concentration: inputValue.pipe(positive),
  nicotin_vg_percentage: percentage,
  flavors: flavorSchema.array(),
});

/** A short flavor name is reported, but does not hide the recipe. */
const formSchema = recipeSchema.extend({
  flavors: flavorSchema
    .extend({
      name: z
        .string()
        .min(3, { error: "Le nom doit comporter au moins 3 caractères." }),
    })
    .array(),
});

type FormValues = z.input<typeof formSchema>;

const DEFAULT_VALUES: FormValues = {
  bottle_size: DEFAULT_BOTTLE_SIZE,
  boosters: 1,
  batch_volume: "",
  batch_nicotin_concentration: 3,
  base_vg_percentage: 50,
  nicotin_concentration: 20,
  nicotin_vg_percentage: 50,
  flavors: [{ name: "Arome 1", dosage: 14, vg_percentage: 50, stock: null }],
};

type NicotineValue = Partial<Pick<FormValues, "batch_nicotin_concentration">>;

const isNicotineFree = (values: NicotineValue) =>
  toNumber(values.batch_nicotin_concentration ?? "") === 0;

/** Without nicotine the booster is not used, so its values do not matter. */
const parseRecipe = (values: NicotineValue) =>
  recipeSchema.safeParse(
    isNicotineFree(values)
      ? {
          ...values,
          boosters: DEFAULT_VALUES.boosters,
          nicotin_concentration: DEFAULT_VALUES.nicotin_concentration,
          nicotin_vg_percentage: DEFAULT_VALUES.nicotin_vg_percentage,
        }
      : values
  ).data;

/** For the other tab, as the recipe stays in this one. */
export type CalculatorHandle = { redo: (bottle: BottleRecord) => void };

type CalculatorProps = {
  /** The recipe works without it. */
  stock?: Stock;
  onConnect?: () => void;
  ref?: Ref<CalculatorHandle>;
};

export const Calculator = ({
  stock,
  onConnect = () => {},
  ref,
}: CalculatorProps) => {
  const [isSimpleMode, setIsSimpleMode] = useState(true);
  // Keeps the field blank while a new volume is being typed.
  const [isVolumeCleared, setIsVolumeCleared] = useState(false);
  /** The last mix that filled the recipe, which can have changed since. */
  const [pickedMix, setPickedMix] =
    useState<Pick<DosedFlavor, "name" | "brand" | "dosage">[]>();
  const form = useForm<FormValues>({
    // The form keeps what was typed: only the calculation needs numbers.
    resolver: zodResolver(formSchema, undefined, { raw: true }),
    mode: "onChange",
    defaultValues: DEFAULT_VALUES,
  });

  const { control, formState, getValues, setValue, trigger } = form;

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: "flavors",
  });

  const values = useWatch({ control });
  const data = parseRecipe(values);
  const recipe = data && Recipe(data);
  const proposedVolume = data
    ? String(Math.round(proposeVolume(data) * 10) / 10)
    : "";

  const resetVolume = () =>
    setValue("batch_volume", "", { shouldValidate: true });

  const pickFlavor = (index: number, { name, brand, vial }: FlavorStock) => {
    const options = { shouldValidate: true };
    setValue(`flavors.${index}.name`, name, options);
    setValue(`flavors.${index}.dosage`, vial.dosage, options);
    setValue(`flavors.${index}.vg_percentage`, vial.vg_percentage, options);
    setValue(`flavors.${index}.stock`, { name, brand });
  };

  const fillFlavors = (lines: StockRecipeData["flavors"]) => {
    replace(lines);
    void trigger("flavors");
  };

  const pickMix = (flavors: DosedFlavor[]) => {
    fillFlavors(
      flavors.map(({ name, brand, dosage, vg_percentage }) => ({
        name,
        dosage,
        vg_percentage,
        stock: { name, brand },
      }))
    );
    setPickedMix(flavors);
  };

  /** Only its flavors: the volume and the nicotine stay as they are. */
  const redo = (bottle: BottleRecord) => {
    const lines = listBottleLines(bottle, stock?.vials ?? []);
    fillFlavors(
      lines.length > 0
        ? lines
        : // The buttons to add a flavor come with a line.
          [{ name: "Arome 1", dosage: 0, vg_percentage: 50, stock: null }]
    );
    // Made again, it is still the mix that was proposed.
    setPickedMix(
      bottle.is_proposed
        ? lines.flatMap(({ stock, dosage }) =>
            stock ? [{ ...stock, dosage }] : []
          )
        : undefined
    );
  };
  useImperativeHandle(ref, () => ({ redo }));

  /** An invalid value would block the recipe from a field that is not shown. */
  const resetInvalidAdvancedValues = () => {
    const { shape } = recipeSchema;
    const current = getValues();
    for (const name of [
      "base_vg_percentage",
      "nicotin_concentration",
      "nicotin_vg_percentage",
    ] as const) {
      if (!shape[name].safeParse(current[name]).success) {
        setValue(name, DEFAULT_VALUES[name], { shouldValidate: true });
      }
    }
    current.flavors.forEach(({ vg_percentage }, index) => {
      if (!percentage.safeParse(vg_percentage).success) {
        setValue(`flavors.${index}.vg_percentage`, 50, {
          shouldValidate: true,
        });
      }
    });
  };

  const toggleMode = () => {
    if (!isSimpleMode) resetInvalidAdvancedValues();
    setIsSimpleMode(!isSimpleMode);
  };

  return (
    <>
      <div className="flex items-center justify-end space-x-2 py-2">
        <Button
          onClick={toggleMode}
          variant="outline"
        >
          {isSimpleMode ? "Mode avance" : "Mode simple"}
        </Button>
      </div>
      <Form {...form}>
        <form
          onSubmit={(event) => event.preventDefault()}
          className="grid gap-8 md:grid-cols-2"
        >
          <Fieldset
            title="Ma recette"
            description="veuillez renseigner ces informations"
          >
            <FormField
              control={control}
              name="bottle_size"
              render={({ field }) => (
                <BottleSizeField
                  value={field.value}
                  onChange={(size) => {
                    field.onChange(size);
                    // Without nicotine, the bottle sets the volume.
                    if (isNicotineFree(values)) resetVolume();
                  }}
                />
              )}
            />
            <FormField
              control={control}
              name="batch_nicotin_concentration"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Quantite de nicotine requise</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="any"
                      min="0"
                      placeholder="6"
                      {...field}
                      onChange={(event) => {
                        field.onChange(event);
                        resetVolume();
                      }}
                    />
                  </FormControl>
                  <FormDescription>
                    exprime en mg/mL, 0 pour une recette sans nicotine
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            {!isNicotineFree(values) && (
              <FormField
                control={control}
                name="boosters"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre de boosters</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        {...field}
                        onChange={(event) => {
                          field.onChange(event);
                          resetVolume();
                        }}
                      />
                    </FormControl>
                    <FormDescription>{`flacons de ${BOOSTER_VOLUME} mL`}</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={control}
              name="batch_volume"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Volume total</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="any"
                      min="0"
                      {...field}
                      value={
                        field.value === "" && !isVolumeCleared
                          ? proposedVolume
                          : field.value
                      }
                      onChange={(event) => {
                        field.onChange(event);
                        setIsVolumeCleared(event.target.value === "");
                      }}
                      onBlur={() => {
                        field.onBlur();
                        setIsVolumeCleared(false);
                      }}
                    />
                  </FormControl>
                  <FormDescription>
                    en mL. Baissez-le pour préparer moins de liquide, videz-le
                    pour retrouver le volume proposé.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </Fieldset>
          <Bottle
            steps={recipe && !recipe.error ? recipe.steps : undefined}
            bottleSize={values.bottle_size ?? DEFAULT_BOTTLE_SIZE}
            className="order-first md:order-none"
          />
          <RecipeCard
            recipe={recipe}
            bottleSize={values.bottle_size ?? DEFAULT_BOTTLE_SIZE}
            className="order-first md:order-none"
          />
          {stock && (
            <BottleCard
              stock={stock}
              data={data}
              recipe={recipe}
              isProposed={
                !!data && !!pickedMix && isSameMix(data.flavors, pickedMix)
              }
              onVolumeChange={(volume) =>
                setValue("batch_volume", String(volume), {
                  shouldValidate: true,
                })
              }
              onReplace={([first, ...others], flavor) => {
                pickFlavor(first, flavor);
                if (others.length > 0) remove(others);
              }}
              onConnect={onConnect}
              className="order-first md:order-none"
            />
          )}

          <Fieldset title="Aromes" description="ajoutez des aromes">
            {fields.map((field, index) => (
              <div
                key={field.id}
                className="flex flex-col sm:flex-row sm:flex-wrap gap-2 items-stretch sm:items-end border border-accent rounded-sm p-4"
              >
                {stock?.vials && (
                  <FlavorSelect
                    vials={stock.vials}
                    value={values.flavors?.[index]?.stock}
                    onPick={(flavor) =>
                      flavor
                        ? pickFlavor(index, flavor)
                        : setValue(`flavors.${index}.stock`, null)
                    }
                    className="sm:basis-full"
                  />
                )}
                <FormField
                  control={control}
                  name={`flavors.${index}.name`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nom de l&apos;arome</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          onChange={(event) => {
                            field.onChange(event);
                            // It is not the flavor of the list anymore.
                            setValue(`flavors.${index}.stock`, null);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name={`flavors.${index}.dosage`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Dosage en %</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {!isSimpleMode && (
                  <FormField
                    control={control}
                    name={`flavors.${index}.vg_percentage`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>VG en %</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                <div className="flex-1 flex gap-2 justify-end">
                  {fields.length !== 1 && (
                    <Button
                      type="button"
                      aria-label={`Supprimer l'arôme ${index + 1}`}
                      variant="destructive"
                      size="icon"
                      onClick={() => remove(index)}
                      className={cn(
                        formState.errors.flavors?.[index]
                          ? "self-center"
                          : "self-end"
                      )}
                    >
                      <CircleX />
                    </Button>
                  )}
                  {index === fields.length - 1 && (
                    <Button
                      type="button"
                      aria-label="Ajouter un arôme"
                      variant="outline"
                      size="icon"
                      onClick={() =>
                        append({
                          name: `Arome ${fields.length + 1}`,
                          dosage: 0,
                          vg_percentage: 50,
                          stock: null,
                        })
                      }
                      className={cn(
                        formState.errors.flavors?.[index]
                          ? "self-center"
                          : "self-end"
                      )}
                    >
                      <PlusCircle />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </Fieldset>
          {stock && <MixCard stock={stock} data={data} onPick={pickMix} />}
          {stock && <KeptMixCard stock={stock} data={data} onPick={pickMix} />}
          {!isSimpleMode && (
            <>
              <Fieldset
                title="Ma Base"
                description="plus de details sur la base"
              >
                <FormField
                  control={control}
                  name="base_vg_percentage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Pourcentage en VG de la base</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="50" {...field} />
                      </FormControl>
                      <FormDescription>exprime en %</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </Fieldset>
              <Fieldset
                title="Booster de nicotine"
                description="plus de details sur le booster"
              >
                <FormField
                  control={control}
                  name="nicotin_concentration"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Concentration du booster de nicotine
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="20"
                          {...field}
                          onChange={(event) => {
                            field.onChange(event);
                            resetVolume();
                          }}
                        />
                      </FormControl>
                      <FormDescription>exprime en mg/mL</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="nicotin_vg_percentage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Pourcentage en VG du booster de nicotine
                      </FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="50" {...field} />
                      </FormControl>
                      <FormDescription>exprime en %</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </Fieldset>
            </>
          )}
        </form>
      </Form>
    </>
  );
};
