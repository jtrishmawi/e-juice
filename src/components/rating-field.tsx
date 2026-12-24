import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { MAX_COMMENT, Rating } from "@/models/Rating";
import { useEffect, useId, useRef, useState } from "react";

const VERDICTS = [
  { value: "liked", label: "Aimé" },
  { value: "failed", label: "Raté" },
] as const;

const describeRating = ({ verdict, comment }: Rating) =>
  `Avis : ${verdict === "liked" ? "aimé" : "raté"}${comment ? `, « ${comment} »` : ""}`;

type RatingFieldProps = {
  rating?: Rating | null;
  /** What it is about, for screen readers. */
  name: string;
  /** Null takes it back. Returns the reason when it could not be saved. */
  onSave: (rating: Rating | null) => Promise<string | undefined>;
};

/** Shows a rating, and opens a form to give, change or take it back. */
export const RatingField = ({ rating, name, onSave }: RatingFieldProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [verdict, setVerdict] = useState<Rating["verdict"]>();
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const isFocusLost = useRef(false);
  const id = useId();

  // The button is back once the form is gone.
  useEffect(() => {
    if (isOpen || !isFocusLost.current) return;
    isFocusLost.current = false;
    openButton.current?.focus();
  }, [isOpen]);

  const open = () => {
    setVerdict(rating?.verdict);
    setComment(rating?.comment ?? "");
    setError("");
    setIsOpen(true);
  };

  const close = () => {
    // Leaves alone who went on elsewhere.
    isFocusLost.current = !!form.current?.contains(document.activeElement);
    setIsOpen(false);
  };

  const save = async (value: Rating | null) => {
    if (isSaving) return;
    setError("");
    setIsSaving(true);
    const reason = await onSave(value);
    setIsSaving(false);
    if (reason) setError(reason);
    else close();
  };

  const submit = () => {
    if (verdict) void save({ verdict, comment: comment.trim() });
    else setError("Choisissez « Aimé » ou « Raté ».");
  };

  if (!isOpen) {
    const label = rating ? "Modifier l'avis" : "Donner mon avis";
    return (
      <div className="space-y-2">
        {rating && (
          <p className="text-sm wrap-anywhere">{describeRating(rating)}</p>
        )}
        <Button
          ref={openButton}
          type="button"
          variant="outline"
          size="sm"
          aria-label={`${label} sur ${name}`}
          onClick={open}
        >
          {label}
        </Button>
      </div>
    );
  }

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="grid gap-3 rounded-md border p-3"
    >
      <p id={`${id}-label`} className="text-sm font-medium wrap-anywhere">
        {`Mon avis sur ${name}`}
      </p>
      <RadioGroup
        aria-labelledby={`${id}-label`}
        aria-describedby={error ? `${id}-error` : undefined}
        value={verdict ?? ""}
        onValueChange={(value) => {
          setVerdict(value as Rating["verdict"]);
          setError("");
        }}
        className="flex flex-wrap gap-x-6 gap-y-2"
      >
        {VERDICTS.map(({ value, label }) => (
          <div key={value} className="flex items-center gap-2">
            <RadioGroupItem
              value={value}
              id={`${id}-${value}`}
              // The form opens on a press, whose button is then gone.
              autoFocus={value === (verdict ?? "liked")}
            />
            <Label htmlFor={`${id}-${value}`} className="py-2">
              {label}
            </Label>
          </div>
        ))}
      </RadioGroup>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-comment`}>Commentaire (facultatif)</Label>
        <Input
          id={`${id}-comment`}
          value={comment}
          maxLength={MAX_COMMENT}
          autoComplete="off"
          onChange={(event) => setComment(event.target.value)}
        />
      </div>
      <p
        id={`${id}-error`}
        role="alert"
        className="text-destructive text-sm empty:hidden"
      >
        {error}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" aria-disabled={isSaving}>
          {isSaving ? "Enregistrement…" : "Enregistrer"}
        </Button>
        {rating && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-disabled={isSaving}
            onClick={() => save(null)}
          >
            Retirer l&apos;avis
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          // Too late to cancel.
          aria-disabled={isSaving}
          onClick={() => {
            if (!isSaving) close();
          }}
        >
          Annuler
        </Button>
      </div>
    </form>
  );
};
