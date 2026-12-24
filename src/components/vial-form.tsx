import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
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
import { inputValue } from "@/lib/input-value";
import {
  DEFAULT_VG_PERCENTAGE,
  Vial,
  VialChange,
  VialData,
  vialSchema,
} from "@/models/Vial";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDownIcon } from "lucide-react";
import { ReactNode, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod/v4";

const fieldsSchema = z.object({
  name: z.string(),
  brand: z.string(),
  size: inputValue,
  remaining: inputValue,
  dosage: inputValue,
  vg_percentage: inputValue,
  tastes: z.string(),
});

type SavedValues = VialData & { tastes: string };

/** The vial schema also reports what is missing, which its type leaves out. */
const formSchema = fieldsSchema.pipe(
  vialSchema as unknown as z.ZodType<SavedValues, z.output<typeof fieldsSchema>>
);

type FormValues = z.input<typeof formSchema>;

type VialFormProps = {
  /** A new one when it is missing. */
  vial?: Vial;
  /** The ones of its flavor. Blank when a search found nothing. */
  tastes?: string;
  title: ReactNode;
  /**
   * Returns the reason when it could not be saved. What is left and the tastes
   * are missing when they were not changed.
   */
  onSave: (vial: VialChange) => Promise<string | undefined>;
  onCancel: () => void;
};

export const VialForm = ({
  vial,
  tastes,
  title,
  onSave,
  onCancel,
}: VialFormProps) => {
  const [isAdvanced, setIsAdvanced] = useState(false);
  const [error, setError] = useState("");
  const form = useForm<FormValues, unknown, SavedValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: vial?.name ?? "",
      brand: vial?.brand ?? "",
      size: vial?.size ?? "",
      remaining: vial?.remaining ?? "",
      dosage: vial?.dosage ?? "",
      vg_percentage: vial?.vg_percentage ?? DEFAULT_VG_PERCENTAGE,
      tastes: tastes ?? "",
    },
  });
  const { control, formState, handleSubmit, resetField } = form;
  const { isSubmitting, dirtyFields } = formState;
  const isRemainingKept = !!vial && !dirtyFields.remaining;

  // A bottle can take some while the form is open.
  const remaining = vial?.remaining;
  useEffect(() => {
    if (isRemainingKept) resetField("remaining", { defaultValue: remaining });
  }, [remaining, isRemainingKept, resetField]);

  const submit = handleSubmit(
    async (data) => {
      setError("");
      const change: VialChange = { ...data };
      if (isRemainingKept) change.remaining = undefined;
      if (!dirtyFields.tastes) change.tastes = undefined;
      setError((await onSave(change)) ?? "");
    },
    // Its message would stay out of sight.
    (errors) => {
      if (errors.vg_percentage) setIsAdvanced(true);
    }
  );

  const numberField = (
    name: "size" | "remaining" | "dosage" | "vg_percentage",
    label: string,
    description?: string
  ) => (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              {...field}
            />
          </FormControl>
          {description && <FormDescription>{description}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!isSubmitting) void submit();
        }}
        className="grid gap-4"
      >
        {title}
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <FormField
            control={control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nom</FormLabel>
                <FormControl>
                  {/* The form opens on a press, whose button is then gone. */}
                  <Input autoFocus autoComplete="off" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name="brand"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Marque (facultatif)</FormLabel>
                <FormControl>
                  <Input autoComplete="off" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {numberField("size", "Taille du flacon, en mL")}
          {numberField(
            "remaining",
            "Reste, en mL",
            "À l'œil. Laissez vide pour un flacon plein."
          )}
          {numberField("dosage", "Dosage conseillé, en %")}
          <FormField
            control={control}
            name="tastes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Saveurs (facultatif)</FormLabel>
                <FormControl>
                  <Input autoComplete="off" {...field} />
                </FormControl>
                <FormDescription>
                  {tastes === ""
                    ? "Pour les mélanges. L'IA ne les a pas trouvées."
                    : "Pour les mélanges. Vides, elles seront cherchées par l'IA."}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <Collapsible open={isAdvanced} onOpenChange={setIsAdvanced}>
          <CollapsibleTrigger asChild>
            <Button type="button" variant="ghost" className="group -ml-3">
              Réglages avancés
              <ChevronDownIcon className="transition-transform group-data-[state=open]:-rotate-180" />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2">
            {numberField("vg_percentage", "VG de l'arôme, en %")}
          </CollapsibleContent>
        </Collapsible>
        <p role="alert" className="text-destructive text-sm empty:hidden">
          {error}
        </p>
        <div className="flex gap-2">
          <Button type="submit" aria-disabled={isSubmitting}>
            {isSubmitting ? "Enregistrement…" : "Enregistrer"}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel}>
            Annuler
          </Button>
        </div>
      </form>
    </Form>
  );
};
