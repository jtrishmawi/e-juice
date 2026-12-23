"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useBottleSizes } from "@/hooks/use-bottle-sizes";
import { useId, useState } from "react";

type BottleSizeFieldProps = {
  /** In mL. */
  value: number;
  onChange: (size: number) => void;
};

export const BottleSizeField = ({ value, onChange }: BottleSizeFieldProps) => {
  const { sizes, addSize } = useBottleSizes();
  const [newSize, setNewSize] = useState("");
  const [error, setError] = useState("");
  /** Only for screen readers: the new size shows up selected. */
  const [added, setAdded] = useState("");
  const id = useId();

  const add = () => {
    const size = Number(newSize);
    if (!(size > 0)) {
      setError("Saisissez une taille supérieure à 0.");
      return;
    }
    if (!addSize(size)) {
      setError("Votre navigateur bloque l'enregistrement de cette taille.");
      return;
    }
    setNewSize("");
    setError("");
    setAdded(`Taille ${size.toLocaleString("fr-FR")} mL ajoutée et choisie.`);
    onChange(size);
  };

  return (
    <div className="grid gap-3">
      <p id={`${id}-label`} className="text-sm font-medium leading-none">
        Taille de votre bouteille
      </p>
      <RadioGroup
        aria-labelledby={`${id}-label`}
        value={String(value)}
        onValueChange={(size) => onChange(Number(size))}
        className="flex flex-wrap gap-x-6 gap-y-2"
      >
        {sizes.map((size) => (
          <div key={size} className="flex items-center gap-2">
            <RadioGroupItem value={String(size)} id={`${id}-${size}`} />
            <Label htmlFor={`${id}-${size}`} className="py-2">
              {`${size.toLocaleString("fr-FR")} mL`}
            </Label>
          </div>
        ))}
      </RadioGroup>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-new`}>Ajouter une taille, en mL</Label>
        <div className="flex gap-2">
          <Input
            id={`${id}-new`}
            type="number"
            step="any"
            min="0"
            value={newSize}
            onChange={(event) => {
              setNewSize(event.target.value);
              setError("");
              setAdded("");
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                add();
              }
            }}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-error` : undefined}
          />
          <Button
            type="button"
            variant="outline"
            onClick={add}
            aria-label="Ajouter la taille"
          >
            Ajouter
          </Button>
        </div>
        <p
          id={`${id}-error`}
          role="alert"
          className="text-destructive text-sm"
        >
          {error}
        </p>
        <p role="status" className="sr-only">
          {added}
        </p>
      </div>
    </div>
  );
};
