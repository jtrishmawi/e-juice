import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormEvent, useId, useRef, useState } from "react";

type LoginFormProps = {
  titleId: string;
  isExpired: boolean;
  /** The answer is missing when the server cannot be reached. */
  onConnect: (
    password: string
  ) => Promise<{ status: number; error?: string } | undefined>;
};

export const LoginForm = ({
  titleId,
  isExpired,
  onConnect,
}: LoginFormProps) => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isWrong, setIsWrong] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (isPending) return;

    setIsPending(true);
    setError("");
    setIsWrong(false);
    const answer = await onConnect(password);
    setIsPending(false);
    if (answer?.status === 204) return;

    setError(answer?.error ?? "Le serveur ne répond pas. Réessayez.");
    if (answer?.status === 401) {
      setIsWrong(true);
      input.current?.focus();
    }
  };

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <CardTitle>
          <h2 id={titleId} tabIndex={-1} className="outline-none">
            Connexion
          </h2>
        </CardTitle>
        <CardDescription>
          {isExpired
            ? "Votre connexion a expiré. Reconnectez-vous pour continuer."
            : "Vos arômes sont protégés par un mot de passe. La recette marche sans se connecter."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor={`${id}-password`}>Mot de passe</Label>
            <Input
              ref={input}
              id={`${id}-password`}
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={isWrong}
              aria-describedby={error ? `${id}-error` : undefined}
            />
          </div>
          <p
            id={`${id}-error`}
            role="alert"
            className="text-destructive text-sm empty:hidden"
          >
            {error}
          </p>
          <Button type="submit" aria-disabled={isPending}>
            {isPending ? "Connexion…" : "Se connecter"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
