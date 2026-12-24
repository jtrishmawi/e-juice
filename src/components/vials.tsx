"use client";

import { BottleHistory, getBottleName } from "@/components/bottle-history";
import { LoginForm } from "@/components/login-form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RatingField } from "@/components/rating-field";
import { VialForm } from "@/components/vial-form";
import { Stock } from "@/hooks/use-stock";
import { formatNumber } from "@/lib/utils";
import { Bottle } from "@/models/Bottle";
import { Rating } from "@/models/Rating";
import {
  Flavor,
  getFlavorKey,
  getFlavorName,
  sortVials,
  Vial,
  VialChange,
} from "@/models/Vial";
import { useEffect, useId, useRef, useState } from "react";

/** Two vials can hold the same flavor: what is left tells them apart. */
const getVialName = (vial: Vial) =>
  `${getFlavorName(vial)}, reste ${formatNumber(vial.remaining)} mL`;

const getNewest = (vials: Vial[]) =>
  vials.reduce((newest, vial) => (vial.id > newest.id ? vial : newest));

/** What the dialog asks about: a vial to delete, or a bottle to cancel. */
type Removal = {
  path: string;
  question: string;
  description: string;
  confirmLabel: string;
  pendingLabel: string;
  keepLabel: string;
  doneMessage: string;
  /** Gets the focus back when nothing is removed. */
  buttonId: string;
  /** Gets the focus once it is removed. */
  titleId: string;
};

type VialsProps = {
  stock: Stock;
  /** Fills the recipe with the bottle. */
  onRedo: (bottle: Bottle) => void;
};

export const Vials = ({ stock, onRedo }: VialsProps) => {
  const {
    status,
    vials,
    bottles,
    tastes,
    ratings,
    retry,
    connect,
    disconnect,
    change,
  } = stock;
  /** The id of the vial in the form, or a new one. */
  const [editing, setEditing] = useState<number | "new">();
  /** Read out by screen readers. */
  const [message, setMessage] = useState("");
  /** Next to the buttons of a vial, or on top of the list. */
  const [failure, setFailure] = useState<{ vialId?: number; text: string }>();
  const [removal, setRemoval] = useState<Removal>();
  const [isRemovalOpen, setIsRemovalOpen] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [removalError, setRemovalError] = useState("");
  const [focused, setFocused] = useState<{
    id: string;
    /** Leaves alone who went on elsewhere. */
    isOnlyIfLost?: boolean;
  }>();
  /** Same as `editing`, for what goes on after an answer. */
  const openedForm = useRef<number | "new">(undefined);
  const isBusy = useRef(false);
  const isRemoved = useRef(false);

  const prefix = useId();
  const loginTitle = `${prefix}-login`;
  const listTitle = `${prefix}-list`;
  const pastTitle = `${prefix}-past`;
  const bottlesTitle = `${prefix}-bottles`;
  const addButton = `${prefix}-add`;
  const cancelButton = (id: number) => `${prefix}-cancel-${id}`;
  const vialTitle = (id: number) => `${prefix}-title-${id}`;
  const editButton = (id: number) => `${prefix}-edit-${id}`;
  const deleteButton = (id: number) => `${prefix}-delete-${id}`;

  /** Once rendered: what had the focus is often gone after a change. */
  const focus = (id: string) => setFocused({ id });
  useEffect(() => {
    if (!focused) return;
    if (focused.isOnlyIfLost && document.activeElement !== document.body) return;
    document.getElementById(focused.id)?.focus();
  }, [focused]);

  /** The list is still there, behind the login form. */
  const isExpired = status === "disconnected" && !!vials;
  useEffect(() => {
    if (isExpired) document.getElementById(loginTitle)?.focus();
  }, [isExpired, loginTitle]);

  /** Ignores a second press while the server has not answered the first. */
  const once = async (action: () => Promise<void>) => {
    if (isBusy.current) return;
    isBusy.current = true;
    try {
      await action();
    } finally {
      isBusy.current = false;
    }
  };

  const openForm = (target: number | "new" | undefined) => {
    openedForm.current = target;
    setEditing(target);
  };

  const startEditing = (target: number | "new") => {
    setMessage("");
    setFailure(undefined);
    openForm(target);
  };

  /** Leaves alone a form that was opened while this one was being saved. */
  const closeForm = (target: number | "new", nextFocus: string) => {
    if (openedForm.current !== target) return;
    openForm(undefined);
    focus(nextFocus);
  };

  /** Returns the error to a form that is still there to show it. */
  const reportFailedSave = (target: number | "new", error: string) => {
    if (openedForm.current === target) return error;
    setFailure({ text: error });
  };

  const add = async (data: VialChange) => {
    const result = await change("/api/vials", "POST", data);
    if ("error" in result) return reportFailedSave("new", result.error);

    const added = getNewest(result.vials);
    setMessage(`${data.name} ajouté.`);
    closeForm("new", added.remaining > 0 ? vialTitle(added.id) : listTitle);
  };

  const update = async (id: number, data: VialChange) => {
    const result = await change(`/api/vials/${id}`, "PUT", data);
    if ("error" in result) {
      // The form goes away with its vial.
      if (result.isGone) closeForm(id, listTitle);
      return reportFailedSave(id, result.error);
    }

    setMessage(`${data.name} modifié.`);
    const { available, past } = sortVials(result.vials);
    const isShown = [...available, ...past].some((vial) => vial.id === id);
    closeForm(id, isShown ? editButton(id) : listTitle);
  };

  const buyAgain = (vial: Vial) =>
    once(async () => {
      setMessage("");
      setFailure(undefined);
      const result = await change(`/api/vials/${vial.id}/purchase`, "POST");
      if ("error" in result) {
        setFailure({
          vialId: result.isGone ? undefined : vial.id,
          text: result.error,
        });
        if (result.isGone) focus(listTitle);
        return;
      }
      setMessage(
        `${vial.name} racheté, nouveau flacon de ${formatNumber(vial.size)} mL.`
      );
      // It leaves the past flavors, along with its button.
      if (vial.remaining === 0) focus(vialTitle(getNewest(result.vials).id));
    });

  /** Returns the error to the form of the rating, which keeps what was typed. */
  const saveRating = async (
    path: string,
    body: { rating: Rating | null; flavor?: Flavor }
  ) => {
    setMessage("");
    const result = await change(path, "PUT", body);
    if ("error" in result) return result.error;
    setMessage(body.rating ? "Avis enregistré." : "Avis retiré.");
  };

  const askToRemove = (target: Removal) => {
    setMessage("");
    setFailure(undefined);
    setRemovalError("");
    setRemoval(target);
    isRemoved.current = false;
    setIsRemovalOpen(true);
  };

  const askToDelete = (vial: Vial) =>
    askToRemove({
      path: `/api/vials/${vial.id}`,
      question: `Supprimer ${getVialName(vial)} ?`,
      description:
        "Ce flacon sera supprimé pour de bon. S'il est vide, modifiez plutôt son reste à 0 pour retrouver l'arôme plus tard.",
      confirmLabel: "Supprimer",
      pendingLabel: "Suppression…",
      keepLabel: "Annuler",
      doneMessage: `${vial.name} supprimé.`,
      buttonId: deleteButton(vial.id),
      titleId: listTitle,
    });

  const askToCancel = (bottle: Bottle) =>
    askToRemove({
      path: `/api/bottles/${bottle.id}`,
      question: `Annuler ${getBottleName(bottle)} ?`,
      description:
        "Elle quittera l'historique, et ce qu'elle a pris reviendra dans vos flacons.",
      confirmLabel: "Annuler la bouteille",
      pendingLabel: "Annulation…",
      keepLabel: "Garder",
      doneMessage: "Bouteille annulée.",
      buttonId: cancelButton(bottle.id),
      titleId: bottlesTitle,
    });

  const confirmRemoval = ({ path }: Removal) =>
    once(async () => {
      setRemovalError("");
      setIsRemoving(true);
      const result = await change(path, "DELETE");
      setIsRemoving(false);
      if ("error" in result && !result.isGone) {
        setRemovalError(result.error);
        return;
      }
      isRemoved.current = true;
      setIsRemovalOpen(false);
    });

  const leave = () =>
    once(async () => {
      setFailure(undefined);
      if (await disconnect()) {
        openForm(undefined);
        setMessage("");
        focus(loginTitle);
      } else {
        setFailure({ text: "Le serveur ne répond pas : toujours connecté." });
      }
    });

  const { available, past } = sortVials(vials ?? []);

  /** Blank when they were searched and not found, missing before that. */
  const tastesByFlavor = new Map(
    tastes?.map((one) => [getFlavorKey(one), one.tastes])
  );

  const tastesOf = (vial: Vial) => {
    const known = tastesByFlavor.get(getFlavorKey(vial));
    return (
      <p className="text-sm wrap-anywhere">
        {known === undefined
          ? "Saveurs : pas encore cherchées"
          : known
            ? `Saveurs : ${known}`
            : "Saveurs inconnues : modifiez l'arôme pour les écrire"}
      </p>
    );
  };

  const ratingOf = (vial: Vial) => {
    const { name, brand } = vial;
    const key = getFlavorKey(vial);
    return (
      <RatingField
        rating={ratings?.find((one) => getFlavorKey(one) === key)}
        name={getFlavorName(vial)}
        onSave={(rating) =>
          saveRating("/api/flavors/rating", { flavor: { name, brand }, rating })
        }
      />
    );
  };

  const failureOf = (vialId?: number) => (
    <p role="alert" className="text-destructive text-sm empty:hidden">
      {failure?.vialId === vialId ? failure?.text : undefined}
    </p>
  );

  const editForm = (vial: Vial) => (
    <VialForm
      vial={vial}
      tastes={tastesByFlavor.get(getFlavorKey(vial))}
      title={<h3 className="font-semibold">{`Modifier ${vial.name}`}</h3>}
      onSave={(data) => update(vial.id, data)}
      onCancel={() => closeForm(vial.id, editButton(vial.id))}
    />
  );

  const heading = (vial: Vial) => (
    <div>
      <h3
        id={vialTitle(vial.id)}
        tabIndex={-1}
        className="font-semibold outline-none wrap-anywhere"
      >
        {vial.name}
      </h3>
      {vial.brand && (
        <p className="text-muted-foreground text-sm wrap-anywhere">
          {vial.brand}
        </p>
      )}
    </div>
  );

  const actions = (vial: Vial, label: string) => (
    <>
      <Button
        id={editButton(vial.id)}
        type="button"
        variant="outline"
        size="sm"
        aria-label={`Modifier ${label}`}
        onClick={() => startEditing(vial.id)}
      >
        Modifier
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={`Racheter ${label}`}
        onClick={() => buyAgain(vial)}
      >
        Racheter
      </Button>
    </>
  );

  return (
    <div className="grid gap-8 py-2">
      <p role="status" className="sr-only">
        {status === "loading" && "Chargement de vos arômes…"}
        {isExpired && "Votre connexion a expiré."}
        {status === "ready" && message}
      </p>

      {status === "loading" && (
        <p aria-hidden="true" className="text-muted-foreground">
          Chargement de vos arômes…
        </p>
      )}

      {status === "unreachable" && (
        <div className="grid justify-items-start gap-4">
          <p role="alert">Le serveur ne répond pas. La recette marche sans lui.</p>
          <Button type="button" variant="outline" onClick={retry}>
            Réessayer
          </Button>
        </div>
      )}

      {status === "disconnected" && (
        <LoginForm
          titleId={loginTitle}
          isExpired={isExpired}
          onConnect={async (password) => {
            const answer = await connect(password);
            if (answer?.status === 204) focus(listTitle);
            return answer;
          }}
        />
      )}

      {vials && (
        // Hidden and not removed, so that an expired session loses no input.
        <div hidden={status === "disconnected"} className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center justify-between gap-2">
                <h2 id={listTitle} tabIndex={-1} className="outline-none">
                  Mes arômes
                </h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={leave}
                >
                  Se déconnecter
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {failureOf()}
              {editing === "new" ? (
                <VialForm
                  title={<h3 className="font-semibold">Ajouter un flacon</h3>}
                  onSave={add}
                  onCancel={() => closeForm("new", addButton)}
                />
              ) : (
                <Button
                  id={addButton}
                  type="button"
                  onClick={() => startEditing("new")}
                >
                  Ajouter un flacon
                </Button>
              )}
              {available.length === 0 ? (
                <p className="text-muted-foreground">
                  Aucun flacon pour le moment.
                </p>
              ) : (
                // Safari drops the list role of lists without markers.
                <ul role="list" className="divide-y border-t">
                  {available.map((vial) => (
                    <li key={vial.id} className="py-4">
                      {editing === vial.id ? (
                        editForm(vial)
                      ) : (
                        <div className="space-y-2">
                          {heading(vial)}
                          <p className="text-sm">
                            {`Reste : ${formatNumber(vial.remaining)} mL sur ${formatNumber(vial.size)} mL`}
                          </p>
                          <p className="text-sm">
                            {`Dosage : ${formatNumber(vial.dosage)} %`}
                          </p>
                          {tastesOf(vial)}
                          {ratingOf(vial)}
                          <div className="flex flex-wrap gap-2">
                            {actions(vial, getVialName(vial))}
                            <Button
                              id={deleteButton(vial.id)}
                              type="button"
                              variant="outline"
                              size="sm"
                              aria-label={`Supprimer ${getVialName(vial)}`}
                              onClick={() => askToDelete(vial)}
                            >
                              Supprimer
                            </Button>
                          </div>
                          {failureOf(vial.id)}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {past.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>
                  <h2 id={pastTitle}>Anciens arômes</h2>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul role="list" className="divide-y border-t">
                  {past.map((vial) => (
                    <li key={vial.id} className="py-4">
                      {editing === vial.id ? (
                        editForm(vial)
                      ) : (
                        <div className="space-y-2">
                          {heading(vial)}
                          {tastesOf(vial)}
                          {ratingOf(vial)}
                          <div className="flex flex-wrap gap-2">
                            {actions(vial, getFlavorName(vial))}
                          </div>
                          {failureOf(vial.id)}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <BottleHistory
            bottles={bottles ?? []}
            titleId={bottlesTitle}
            getCancelButtonId={cancelButton}
            onCancel={askToCancel}
            onRedo={onRedo}
            onRate={(bottle, rating) =>
              saveRating(`/api/bottles/${bottle.id}/rating`, { rating })
            }
            onHidden={() =>
              setFocused({ id: bottlesTitle, isOnlyIfLost: true })
            }
          />
        </div>
      )}

      <AlertDialog
        // Comes back after the login, which it would cover.
        open={isRemovalOpen && !isExpired}
        onOpenChange={(open) => {
          // Too late to cancel.
          if (!isRemoving) setIsRemovalOpen(open);
        }}
      >
        <AlertDialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (isExpired) {
              focus(loginTitle);
              return;
            }
            if (!removal) return;
            if (isRemoved.current) {
              // Said once the dialog no longer hides the page.
              setMessage(removal.doneMessage);
              focus(removal.titleId);
            } else {
              focus(removal.buttonId);
            }
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle className="wrap-anywhere">
              {removal?.question}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {removal?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <p role="alert" className="text-destructive text-sm empty:hidden">
            {removalError}
          </p>
          <AlertDialogFooter>
            <AlertDialogCancel aria-disabled={isRemoving}>
              {removal?.keepLabel}
            </AlertDialogCancel>
            <AlertDialogAction
              aria-disabled={isRemoving}
              className={buttonVariants({ variant: "destructive" })}
              onClick={(event) => {
                // Stays open until the server has answered.
                event.preventDefault();
                if (removal) void confirmRemoval(removal);
              }}
            >
              {isRemoving ? removal?.pendingLabel : removal?.confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
