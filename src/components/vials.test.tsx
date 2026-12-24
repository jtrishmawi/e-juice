// @vitest-environment jsdom
import { Bottle, BottleData, bottleSchema } from "@/models/Bottle";
import { FlavorTastes, getMixKey, KeptMix, MixSearch } from "@/models/Mix";
import { FlavorRating } from "@/models/Rating";
import { Vial, vialSchema } from "@/models/Vial";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomeTabs } from "./home-tabs";

const FRAISE: Vial = {
  id: 1,
  name: "Fraise",
  brand: "Kung Fruits",
  size: 30,
  remaining: 12,
  dosage: 14,
  vg_percentage: 50,
};
const CITRON: Vial = { ...FRAISE, id: 2, name: "Citron", brand: "" };

/** Answers like the real server, whose own rules are tested apart. */
const server = {
  vials: [] as Vial[],
  bottles: [] as Bottle[],
  tastes: [] as FlavorTastes[],
  ratings: [] as FlavorRating[],
  keptMixes: [] as KeptMix[],
  search: { status: "none" } as MixSearch,
  /** What the last search for mixes asked for. */
  asked: undefined as unknown,
  isConnected: true,
  isDown: false,
  /** Makes the change, but its answer never arrives. */
  losesAnswer: false,
  /** When set, a change is only answered once it is done. */
  delay: undefined as Promise<void> | undefined,
  requests: [] as string[],
};

const holdAnswers = () => {
  let release = () => {};
  server.delay = new Promise((resolve) => {
    release = resolve;
  });
  return () => {
    server.delay = undefined;
    release();
  };
};

const answer = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });

/** Good enough for one vial per flavor. */
const confirmBottle = ({ ingredients, ...bottle }: BottleData) => {
  if (server.bottles.some(({ key }) => key === bottle.key)) return;
  server.bottles = [
    {
      ...bottle,
      id: server.bottles.length + 1,
      confirmed_at: Date.UTC(2026, 11, 24, 12, server.bottles.length),
      rating: null,
      ingredients: ingredients.map((ingredient) => ({
        ...ingredient,
        finished_vials: 0,
      })),
    },
    ...server.bottles,
  ];
  for (const { name, volume, is_from_stock } of ingredients) {
    server.vials = server.vials.map((vial) =>
      is_from_stock && vial.name === name
        ? { ...vial, remaining: Math.max(0, vial.remaining - volume) }
        : vial
    );
  }
};

const answerWithStock = () => {
  const { vials, bottles, tastes, ratings, keptMixes } = server;
  return answer(200, { vials, bottles, tastes, ratings, keptMixes });
};

const keepMixes = (mixes: Omit<KeptMix, "id">[]) => {
  for (const mix of mixes) {
    const key = getMixKey(mix.flavors);
    if (server.keptMixes.some((one) => getMixKey(one.flavors) === key)) continue;
    const id = Math.max(0, ...server.keptMixes.map((one) => one.id)) + 1;
    server.keptMixes = [...server.keptMixes, { ...mix, id }];
  }
};

/** Keeps the tastes apart from the vial, as the server does. */
const readVial = (data: unknown) => {
  const { tastes, ...vial } = vialSchema.parse(data);
  if (tastes !== undefined) {
    const { name, brand } = vial;
    server.tastes = [
      ...server.tastes.filter((one) => one.name !== name),
      ...(tastes ? [{ name, brand, tastes }] : []),
    ];
  }
  return vial;
};

const handle = async (path: string, { method = "GET", body }: RequestInit) => {
  server.requests.push(`${method} ${path}`);
  if (server.isDown) throw new TypeError("Failed to fetch");

  const data = body ? JSON.parse(String(body)) : undefined;
  if (path === "/api/session") {
    if (method === "POST" && data.password === "blocked") {
      return answer(429, { error: "Trop d'essais." });
    }
    if (method === "POST" && data.password !== "secret") {
      return answer(401, { error: "Mot de passe incorrect." });
    }
    server.isConnected = method === "POST";
    return answer(204);
  }
  if (!server.isConnected) return answer(401, { error: "Connectez-vous." });

  if (path === "/api/mixes") {
    if (method === "POST") {
      server.asked = data.flavor;
      server.search = { status: "tasting" };
    }
    return answer(200, { search: server.search });
  }

  if (method !== "GET") await server.delay;

  if (path.startsWith("/api/mixes/kept")) {
    const keptId = Number(path.split("/")[4]);
    if (method === "POST") keepMixes(data.mixes);
    else server.keptMixes = server.keptMixes.filter(({ id }) => id !== keptId);
    return answerWithStock();
  }
  if (path === "/api/flavors/rating") {
    const { flavor, rating } = data;
    server.ratings = [
      ...server.ratings.filter(({ name }) => name !== flavor.name),
      ...(rating ? [{ ...flavor, ...rating }] : []),
    ];
    return answerWithStock();
  }

  const id = Number(path.split("/")[3]);
  if (path.endsWith("/rating")) {
    server.bottles = server.bottles.map((bottle) =>
      bottle.id === id ? { ...bottle, rating: data.rating } : bottle
    );
    return answerWithStock();
  }
  if (path.startsWith("/api/bottles")) {
    if (method === "POST") confirmBottle(bottleSchema.parse(data));
    else server.bottles = server.bottles.filter((bottle) => bottle.id !== id);
    if (server.losesAnswer) throw new TypeError("Lost");
    return answerWithStock();
  }
  if (id && !server.vials.some((vial) => vial.id === id)) {
    return answer(404, { error: "Ce flacon n'existe plus." });
  }
  const nextId = Math.max(0, ...server.vials.map((vial) => vial.id)) + 1;
  if (path.endsWith("/purchase")) {
    const bought = server.vials.find((vial) => vial.id === id)!;
    server.vials = [
      ...server.vials,
      { ...bought, id: nextId, remaining: bought.size },
    ];
  } else if (method === "POST") {
    server.vials = [...server.vials, { ...readVial(data), id: nextId }];
  } else if (method === "PUT") {
    server.vials = server.vials.map((vial) =>
      vial.id === id
        ? { ...readVial({ remaining: vial.remaining, ...data }), id }
        : vial
    );
  } else if (method === "DELETE") {
    server.vials = server.vials.filter((vial) => vial.id !== id);
  }
  if (server.losesAnswer && method !== "GET") throw new TypeError("Lost");
  return answerWithStock();
};

/** Following the search for mixes changes nothing. */
const changes = () =>
  server.requests.filter((request) => !request.startsWith("GET"));

const openTab = (name: string) =>
  fireEvent.mouseDown(screen.getByRole("tab", { name }));

const openVials = async () => {
  render(<HomeTabs />);
  openTab("Mes arômes");
  await waitFor(() =>
    expect(screen.queryAllByText("Chargement de vos arômes…")).toEqual([])
  );
};

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const fill = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const NAME = "Nom";
const SIZE = /^Taille du flacon/;
const REMAINING = /^Reste, en mL/;
const DOSAGE = /^Dosage conseillé/;
const TASTES = /^Saveurs/;

const items = () =>
  screen.queryAllByRole("listitem").map((item) => item.textContent);

beforeEach(() => {
  Object.assign(server, {
    vials: [FRAISE],
    bottles: [],
    tastes: [],
    ratings: [],
    keptMixes: [],
    search: { status: "none" },
    asked: undefined,
    isConnected: true,
    isDown: false,
    losesAnswer: false,
    delay: undefined,
    requests: [],
  });
  vi.stubGlobal("fetch", vi.fn(handle));
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("HomeTabs", () => {
  it("needs neither the server nor a password for the recipe", async () => {
    server.isDown = true;
    render(<HomeTabs />);
    expect(screen.getByText("Volume total : 66,7 mL")).toBeTruthy();

    expect(await screen.findByText(/recette marche sans eux/)).toBeTruthy();
    expect(screen.getByText("Volume total : 66,7 mL")).toBeTruthy();
    expect(screen.queryByLabelText("Arôme de ma liste")).toBeNull();
  });

  it("leads to the login from the recipe", async () => {
    server.isConnected = false;
    render(<HomeTabs />);
    expect(screen.getByText("Volume total : 66,7 mL")).toBeTruthy();

    fireEvent.click(await screen.findByRole("button", { name: "Me connecter" }));

    expect(screen.getByLabelText("Mot de passe")).toBeTruthy();
    expect(document.activeElement).toBe(
      screen.getByRole("tab", { name: "Mes arômes" })
    );
  });

  it("shows one tab at a time and keeps the recipe", async () => {
    render(<HomeTabs />);
    fireEvent.change(screen.getByLabelText("Volume total"), {
      target: { value: "50" },
    });

    openTab("Mes arômes");
    expect(await screen.findByRole("heading", { name: "Fraise" })).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();

    openTab("Recette");
    expect(screen.queryByRole("heading", { name: "Mes arômes" })).toBeNull();
    expect(
      screen.getByLabelText<HTMLInputElement>("Volume total").value
    ).toBe("50");
  });
});

describe("Vials", () => {
  it("lists what is left of each vial", async () => {
    await openVials();
    expect(items()).toHaveLength(1);
    expect(items()[0]).toMatch(
      /Fraise.*Kung Fruits.*Reste : 12 mL sur 30 mL.*Dosage : 14\s%/
    );
  });

  it("asks for the password first", async () => {
    server.isConnected = false;
    await openVials();
    expect(screen.queryByText("Fraise")).toBeNull();
    const password = screen.getByLabelText("Mot de passe");

    fill("Mot de passe", "nope");
    click("Se connecter");
    expect(await screen.findByText("Mot de passe incorrect.")).toBeTruthy();
    expect(password.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(password);

    fill("Mot de passe", "blocked");
    click("Se connecter");
    expect(await screen.findByText("Trop d'essais.")).toBeTruthy();
    expect(password.getAttribute("aria-invalid")).toBe("false");

    server.isDown = true;
    click("Se connecter");
    expect(await screen.findByText(/ne répond pas/)).toBeTruthy();

    server.isDown = false;
    fill("Mot de passe", "secret");
    click("Se connecter");
    expect(await screen.findByText("Fraise")).toBeTruthy();
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: "Mes arômes" })
    );
  });

  it("forgets the vials when disconnecting", async () => {
    await openVials();

    server.isDown = true;
    click("Se déconnecter");
    expect(await screen.findByText(/toujours connecté/)).toBeTruthy();

    server.isDown = false;
    click("Se déconnecter");
    expect(await screen.findByLabelText("Mot de passe")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/Fraise/);
  });

  it("adds a started vial, or a full one", async () => {
    server.vials = [];
    await openVials();
    expect(screen.getByText("Aucun flacon pour le moment.")).toBeTruthy();

    click("Ajouter un flacon");
    expect(document.activeElement).toBe(screen.getByLabelText(NAME));
    fill(NAME, "Pêche");
    fill(SIZE, "30");
    fill(REMAINING, "12.5");
    fill(DOSAGE, "14");
    click("Enregistrer");

    expect(await screen.findByText("Pêche ajouté.")).toBeTruthy();
    expect(items()[0]).toMatch(/Reste : 12,5 mL sur 30 mL/);
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: "Pêche" })
    );

    click("Ajouter un flacon");
    fill(NAME, "Citron");
    fill(SIZE, "10");
    fill(DOSAGE, "12");
    click("Enregistrer");
    expect(await screen.findByText("Citron ajouté.")).toBeTruthy();
    expect(items()[0]).toMatch(/Reste : 10 mL sur 10 mL/);
    expect(server.vials.map((vial) => vial.vg_percentage)).toEqual([50, 50]);
  });

  it("reports what is wrong without sending it", async () => {
    await openVials();
    click("Ajouter un flacon");
    click("Enregistrer");
    expect(await screen.findByText("Saisissez un nom.")).toBeTruthy();
    expect(screen.getAllByText("Saisissez un nombre.")).toHaveLength(2);

    fill(NAME, "Pêche");
    fill(SIZE, "30");
    fill(DOSAGE, "14");
    fill(REMAINING, "31");
    expect(
      await screen.findByText("Le reste ne peut pas dépasser la taille du flacon.")
    ).toBeTruthy();

    // An error in the closed settings opens them.
    fill(REMAINING, "30");
    click("Réglages avancés");
    fill(/^VG de l'arôme/, "120");
    click("Réglages avancés");
    expect(screen.queryByLabelText(/^VG de l'arôme/)).toBeNull();
    click("Enregistrer");
    expect(
      await screen.findByText("Saisissez un nombre entre 0 et 100.")
    ).toBeTruthy();

    expect(changes()).toEqual([]);
  });

  it("shows the tastes of a flavor, and corrects them", async () => {
    server.vials = [FRAISE, CITRON, { ...FRAISE, id: 3, name: "Remon" }];
    server.tastes = [
      { name: "Fraise", brand: "Kung Fruits", tastes: "fraise, fraîcheur" },
      { name: "Citron", brand: "", tastes: "" },
    ];
    await openVials();
    // Sorted by name.
    expect(items()[0]).toContain("Saveurs inconnues");
    expect(items()[1]).toContain("Saveurs : fraise, fraîcheur");
    expect(items()[2]).toContain("Saveurs : pas encore cherchées");

    click(/^Modifier Fraise/);
    const field = screen.getByLabelText<HTMLInputElement>(TASTES);
    expect(field.value).toBe("fraise, fraîcheur");
    fill(TASTES, "fraise des bois");
    click("Enregistrer");
    await waitFor(() =>
      expect(items()[1]).toContain("Saveurs : fraise des bois")
    );
  });

  it("does not send tastes that were not touched", async () => {
    server.tastes = [{ name: "Fraise", brand: "Kung Fruits", tastes: "" }];
    await openVials();
    click(/^Modifier Fraise/);
    fill(DOSAGE, "12");
    click("Enregistrer");
    await screen.findByText(/Dosage : 12\s%/);
    expect(server.tastes).toHaveLength(1);
  });

  it("keeps the input when the server does not answer", async () => {
    await openVials();
    click(/^Modifier Fraise/);
    fill(REMAINING, "8");
    server.isDown = true;
    click("Enregistrer");

    expect(await screen.findByText(/ne répond pas/)).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>(REMAINING).value).toBe("8");

    server.isDown = false;
    click("Enregistrer");
    expect(await screen.findByText("Fraise modifié.")).toBeTruthy();
    expect(items()[0]).toMatch(/Reste : 8 mL sur 30 mL/);
    expect(document.activeElement).toBe(button(/^Modifier Fraise/));
  });

  it("keeps the input when the session has expired", async () => {
    await openVials();
    click(/^Modifier Fraise/);
    fill(REMAINING, "8");
    server.isConnected = false;
    click("Enregistrer");

    await screen.findByText(/Reconnectez-vous/);
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: "Connexion" })
    );
    fill("Mot de passe", "secret");
    click("Se connecter");

    await waitFor(() =>
      expect(screen.queryByLabelText("Mot de passe")).toBeNull()
    );
    expect(screen.getByLabelText<HTMLInputElement>(REMAINING).value).toBe("8");
  });

  it("buys a flavor again next to the started vial", async () => {
    await openVials();
    click(/^Racheter Fraise/);

    expect(
      await screen.findByText("Fraise racheté, nouveau flacon de 30 mL.")
    ).toBeTruthy();
    expect(items().map((item) => item?.match(/Reste : [^D]*/)?.[0])).toEqual([
      "Reste : 12 mL sur 30 mL",
      "Reste : 30 mL sur 30 mL",
    ]);
  });

  it("buys only once when pressed twice", async () => {
    await openVials();
    click(/^Racheter Fraise/);
    click(/^Racheter Fraise/);
    await screen.findByText(/racheté/);
    expect(items()).toHaveLength(2);
  });

  it("keeps a flavor that ran out, to buy it again", async () => {
    await openVials();
    click(/^Modifier Fraise/);
    fill(REMAINING, "0");
    click("Enregistrer");

    const title = await screen.findByRole("heading", { name: "Anciens arômes" });
    expect(title).toBeTruthy();
    expect(screen.getByText("Aucun flacon pour le moment.")).toBeTruthy();

    click("Racheter Fraise, Kung Fruits");
    await screen.findByText(/racheté/);
    expect(screen.queryByRole("heading", { name: "Anciens arômes" })).toBeNull();
    expect(items()).toHaveLength(1);
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("heading", { name: "Fraise" })
      )
    );
  });

  it("deletes a vial only once confirmed", async () => {
    server.vials = [FRAISE, CITRON];
    await openVials();

    click(/^Supprimer Fraise/);
    let dialog = within(await screen.findByRole("alertdialog"));
    fireEvent.click(dialog.getByRole("button", { name: "Annuler" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(items()).toHaveLength(2);
    await waitFor(() =>
      expect(document.activeElement).toBe(button(/^Supprimer Fraise/))
    );

    click(/^Supprimer Fraise/);
    dialog = within(await screen.findByRole("alertdialog"));
    server.isDown = true;
    fireEvent.click(dialog.getByRole("button", { name: "Supprimer" }));
    expect(await dialog.findByText(/ne répond pas/)).toBeTruthy();

    server.isDown = false;
    fireEvent.click(dialog.getByRole("button", { name: "Supprimer" }));
    expect(await screen.findByText("Fraise supprimé.")).toBeTruthy();
    expect(items()).toHaveLength(1);
    expect(items()[0]).toMatch(/Citron/);
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: "Mes arômes" })
    );
  });

  it("shows a vial that was saved although the answer got lost", async () => {
    await openVials();
    server.losesAnswer = true;
    click(/^Racheter Fraise/);
    expect(await screen.findByText(/Vérifiez la liste/)).toBeTruthy();
    await waitFor(() => expect(items()).toHaveLength(2));
  });

  it("cannot cancel a deletion that is under way", async () => {
    server.vials = [FRAISE, CITRON];
    await openVials();
    const release = holdAnswers();
    click(/^Supprimer Fraise/);
    const dialog = within(await screen.findByRole("alertdialog"));
    fireEvent.click(dialog.getByRole("button", { name: "Supprimer" }));
    await dialog.findByText("Suppression…");
    fireEvent.click(dialog.getByRole("button", { name: "Annuler" }));
    expect(screen.getByRole("alertdialog")).toBeTruthy();

    release();
    expect(await screen.findByText("Fraise supprimé.")).toBeTruthy();
    expect(items()).toHaveLength(1);
  });

  it("puts the login before a deletion when the session has expired", async () => {
    await openVials();
    click(/^Supprimer Fraise/);
    const dialog = within(await screen.findByRole("alertdialog"));
    server.isConnected = false;
    fireEvent.click(dialog.getByRole("button", { name: "Supprimer" }));

    await screen.findByText(/Reconnectez-vous/);
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("heading", { name: "Connexion" })
      )
    );

    fill("Mot de passe", "secret");
    click("Se connecter");
    expect(await screen.findByRole("alertdialog")).toBeTruthy();
    expect(server.vials).toHaveLength(1);
  });

  it("leaves alone a form opened while another was being saved", async () => {
    server.vials = [FRAISE, CITRON];
    await openVials();
    const release = holdAnswers();
    click(/^Modifier Fraise/);
    fill(REMAINING, "8");
    click("Enregistrer");
    await screen.findByText("Enregistrement…");
    click(/^Modifier Citron/);
    fill(REMAINING, "3");

    release();
    expect(await screen.findByText("Fraise modifié.")).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>(REMAINING).value).toBe("3");
  });

  it("says so when the list cannot be loaded after the login", async () => {
    server.isConnected = false;
    await openVials();
    vi.mocked(fetch).mockImplementationOnce(async () => {
      server.isDown = true;
      return answer(204);
    });
    fill("Mot de passe", "secret");
    click("Se connecter");
    expect(await screen.findByText(/ne répond pas/)).toBeTruthy();
  });

  it("drops a vial that another device has deleted", async () => {
    server.vials = [FRAISE, CITRON];
    await openVials();

    server.vials = [FRAISE];
    click(/^Racheter Citron/);
    expect(await screen.findByText("Ce flacon n'existe plus.")).toBeTruthy();
    await waitFor(() => expect(items()).toHaveLength(1));

    click(/^Modifier Fraise/);
    server.vials = [];
    click("Enregistrer");
    expect(await screen.findByText("Ce flacon n'existe plus.")).toBeTruthy();
    await waitFor(() => expect(items()).toHaveLength(0));
    expect(screen.getByText("Ce flacon n'existe plus.")).toBeTruthy();
  });

  it("offers to try again when the list cannot be loaded", async () => {
    server.isDown = true;
    await openVials();
    expect(screen.getByRole("alert").textContent).toMatch(/ne répond pas/);

    server.isDown = false;
    click("Réessayer");
    expect(await screen.findByText("Fraise")).toBeTruthy();
  });

  it("catches up with the other device when coming back", async () => {
    await openVials();
    server.vials = [FRAISE, CITRON];
    fireEvent(document, new Event("visibilitychange"));
    expect(await screen.findByText("Citron")).toBeTruthy();
  });
});

describe("BottleCard", () => {
  const PICKER = "Arôme de ma liste";
  const CONFIRM = "J'ai préparé cette bouteille";

  const pick = async (option: RegExp | string) => {
    const select = await screen.findByLabelText<HTMLSelectElement>(PICKER);
    const { value } = within(select).getByRole<HTMLOptionElement>("option", {
      name: option,
    });
    fireEvent.change(select, { target: { value } });
  };

  const openRecipe = async (...vials: Vial[]) => {
    server.vials = vials;
    render(<HomeTabs />);
    await pick(/^Fraise/);
  };

  const flavorRow = () => screen.getAllByRole("row")[1].textContent;

  it("fills the recipe with a flavor of the list", async () => {
    await openRecipe({ ...FRAISE, dosage: 10, vg_percentage: 30 });

    const value = (label: string) =>
      screen.getByLabelText<HTMLInputElement>(label).value;
    expect(value("Nom de l'arome")).toBe("Fraise");
    expect(value("Dosage en %")).toBe("10");
    click("Mode avance");
    expect(value("VG en %")).toBe("30");
    expect(flavorRow()).toMatch(/^Fraise6,7\smL/);
  });

  it("only calculates until the bottle is confirmed", async () => {
    await openRecipe({ ...FRAISE, remaining: 30 });
    expect(changes()).toEqual([]);

    click(CONFIRM);

    expect(await screen.findByText(/^Bouteille de .* enregistrée/)).toBeTruthy();
    const picker = within(screen.getByLabelText(PICKER));
    expect(picker.getByRole("option", { name: /^Fraise/ }).textContent).toBe(
      "Fraise, Kung Fruits (20,7 mL)"
    );
    expect(screen.queryByRole("button", { name: CONFIRM })).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: "Ma bouteille" })
    );

    openTab("Mes arômes");
    const [, bottle] = items();
    expect(bottle).toMatch(/66,7 mL à 3 mg\/mL/);
    expect(bottle).toMatch(/Fraise, Kung Fruits : 9,3 mL/);
    expect(bottle).toMatch(/Booster : 10,0 mL/);
    expect(bottle).toMatch(/Base : 47,3 mL/);
  });

  it("leaves the stock alone for a typed flavor", async () => {
    await openRecipe(FRAISE);
    fill("Nom de l'arome", "Fraise maison");
    expect(screen.getByLabelText<HTMLSelectElement>(PICKER).value).toBe("");

    click(CONFIRM);
    expect(await screen.findByText("Bouteille de 66,7 mL enregistrée.")).toBeTruthy();
    expect(server.vials).toEqual([FRAISE]);
  });

  it("offers the volume that the stock allows", async () => {
    await openRecipe({ ...FRAISE, remaining: 6 });
    expect(
      screen.getByText("Il manque 3,3 mL de Fraise, Kung Fruits.")
    ).toBeTruthy();

    click("Préparer 42,8 mL à la place");

    expect(screen.queryByText(/^Il manque/)).toBeNull();
    expect(screen.getByText("Volume total : 42,8 mL")).toBeTruthy();
    expect(flavorRow()).toMatch(/^Fraise6,0\smL/);
  });

  it("offers to buy the flavor again", async () => {
    await openRecipe({ ...FRAISE, remaining: 6 });
    click("Racheter Fraise, Kung Fruits (30 mL)");
    expect(
      await screen.findByText(
        "Fraise, Kung Fruits racheté, nouveau flacon de 30 mL."
      )
    ).toBeTruthy();
    expect(screen.queryByText(/^Il manque/)).toBeNull();
    expect(server.vials.map(({ remaining }) => remaining)).toEqual([6, 30]);
  });

  it("offers another flavor that is enough", async () => {
    await openRecipe(
      { ...FRAISE, remaining: 6 },
      { ...CITRON, dosage: 10, remaining: 7 },
      { ...CITRON, id: 3, name: "Pomme", dosage: 10, remaining: 5 }
    );
    expect(screen.queryByRole("button", { name: /^Prendre Pomme/ })).toBeNull();

    click(/^Prendre Citron à 10\s%/);

    expect(screen.queryByText(/^Il manque/)).toBeNull();
    expect(flavorRow()).toMatch(/^Citron6,7\smL/);
    expect(screen.getByLabelText<HTMLSelectElement>(PICKER).value).toMatch(
      /citron/
    );
  });

  it("does not announce a bottle that the server did not get", async () => {
    await openRecipe({ ...FRAISE, remaining: 30 });
    server.isDown = true;
    click(CONFIRM);
    expect(await screen.findByText(/n'est pas confirmée/)).toBeTruthy();
    expect(screen.queryByText(/^Bouteille de .* enregistrée/)).toBeNull();
    expect(server.bottles).toEqual([]);

    server.isDown = false;
    click(CONFIRM);
    expect(await screen.findByText(/^Bouteille de .* enregistrée/)).toBeTruthy();
    expect(server.bottles).toHaveLength(1);
  });

  it("recognizes a bottle whose answer got lost", async () => {
    await openRecipe({ ...FRAISE, remaining: 30 });
    server.losesAnswer = true;
    click(CONFIRM);
    expect(await screen.findByText(/^Bouteille de .* enregistrée/)).toBeTruthy();
    expect(screen.queryByText(/n'est pas confirmée/)).toBeNull();
    expect(server.bottles).toHaveLength(1);
  });

  it("does not bring back the error of a bottle that was saved", async () => {
    await openRecipe({ ...FRAISE, remaining: 30 });
    server.losesAnswer = true;
    click(CONFIRM);
    await screen.findByText(/^Bouteille de 66,7 mL enregistrée/);

    fill("Volume total", "50");
    expect(button(CONFIRM)).toBeTruthy();
    expect(screen.getByText(/^Bouteille de 66,7 mL enregistrée/)).toBeTruthy();
    expect(screen.queryByText(/pas confirmée/)).toBeNull();

    fill("Volume total", "");
    click("Préparer la même à nouveau");
    expect(screen.queryByText(/pas confirmée/)).toBeNull();
  });

  it("announces a bottle even when the recipe changed meanwhile", async () => {
    await openRecipe({ ...FRAISE, remaining: 30 });
    const release = holdAnswers();
    click(CONFIRM);
    const volume = screen.getByLabelText("Volume total");
    volume.focus();
    fill("Volume total", "50");
    // Ignored until the first one is answered.
    click("Enregistrement…");
    release();

    expect(
      await screen.findByText(/^Bouteille de 66,7 mL enregistrée/)
    ).toBeTruthy();
    expect(document.activeElement).toBe(volume);
    expect(server.bottles).toHaveLength(1);
  });

  it("does not offer to retry with another recipe", async () => {
    await openRecipe({ ...FRAISE, remaining: 30 });
    server.isDown = true;
    click(CONFIRM);
    await screen.findByText(/Réessayez/);

    fill("Volume total", "50");
    expect(screen.queryByText(/Réessayez/)).toBeNull();
    expect(
      screen.getByText(/^La bouteille de 66,7 mL n'est pas confirmée/)
    ).toBeTruthy();
  });

  it("keeps what a bottle took while a vial was being edited", async () => {
    await openRecipe({ ...FRAISE, remaining: 30 });
    openTab("Mes arômes");
    click(/^Modifier Fraise/);
    openTab("Recette");
    click(CONFIRM);
    await screen.findByText(/^Bouteille de .* enregistrée/);

    openTab("Mes arômes");
    const remaining = screen.getByLabelText<HTMLInputElement>(REMAINING);
    await waitFor(() => expect(Number(remaining.value)).toBeCloseTo(20.67, 1));
    // As if another device had made one more bottle.
    server.vials = [{ ...server.vials[0], remaining: 11 }];
    fill(DOSAGE, "12");
    click("Enregistrer");

    await screen.findByText("Fraise modifié.");
    expect(server.vials).toMatchObject([{ dosage: 12, remaining: 11 }]);
  });

  it("makes one change at a time", async () => {
    await openRecipe({ ...FRAISE, remaining: 30 });
    const release = holdAnswers();
    click(CONFIRM);
    openTab("Mes arômes");
    click(/^Racheter Fraise/);
    await waitFor(() => expect(server.requests).toContain("POST /api/bottles"));
    expect(server.requests).not.toContain("POST /api/vials/1/purchase");
    release();

    await screen.findByText(/^Fraise racheté/);
    expect(server.vials).toHaveLength(2);
    // Two vials and a bottle.
    expect(items()).toHaveLength(3);
  });

  it("sends the same key again, and another for another bottle", async () => {
    await openRecipe({ ...FRAISE, remaining: 30 });
    const keys: string[] = [];
    vi.mocked(fetch).mockImplementation(async (path, init = {}) => {
      if (path === "/api/bottles") {
        keys.push(JSON.parse(String(init.body)).key);
      }
      throw new TypeError("Failed to fetch");
    });
    const send = async () => {
      click(CONFIRM);
      await screen.findByText(/n'est pas confirmée/);
    };

    await send();
    await send();
    fill("Volume total", "50");
    click(CONFIRM);
    await screen.findByText(/Réessayez/);

    expect(keys).toHaveLength(3);
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  it("prepares the same bottle again only when asked", async () => {
    await openRecipe({ ...FRAISE, remaining: 30 });
    click(CONFIRM);
    await screen.findByText(/^Bouteille de .* enregistrée/);
    click("Préparer la même à nouveau");
    click(CONFIRM);
    await waitFor(() => expect(server.bottles).toHaveLength(2));
  });

  it("cancels a bottle once confirmed", async () => {
    await openRecipe({ ...FRAISE, remaining: 30 });
    click(CONFIRM);
    await screen.findByText(/^Bouteille de .* enregistrée/);
    openTab("Mes arômes");

    click(/^Annuler la bouteille du 24 décembre 2026/);
    let dialog = within(await screen.findByRole("alertdialog"));
    fireEvent.click(dialog.getByRole("button", { name: "Garder" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(server.bottles).toHaveLength(1);

    click(/^Annuler la bouteille du 24 décembre 2026/);
    dialog = within(await screen.findByRole("alertdialog"));
    fireEvent.click(
      dialog.getByRole("button", { name: "Annuler la bouteille" })
    );
    expect(await screen.findByText("Bouteille annulée.")).toBeTruthy();
    expect(server.bottles).toEqual([]);
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: "Mes bouteilles" })
    );

    openTab("Recette");
    expect(button(CONFIRM)).toBeTruthy();
  });
});

describe("ratings", () => {
  const bottle = (
    id: number,
    rating: Bottle["rating"],
    flavors: [string, number][] = [["Fraise", 7]]
  ): Bottle => ({
    id,
    key: String(id),
    confirmed_at: Date.UTC(2026, 11, id, 12),
    proposed_volume: 50,
    volume: 50,
    nicotine: 6,
    is_proposed: false,
    rating,
    ingredients: flavors.map(([name, volume]) => ({
      kind: "flavor",
      name,
      brand: name === "Fraise" ? "Kung Fruits" : "",
      volume,
      finished_vials: 0,
    })),
  });

  const COMMENT = "Commentaire (facultatif)";
  const openRating = (name: RegExp) => {
    click(name);
    return within(
      screen.getByRole("button", { name: "Enregistrer" }).closest("form")!
    );
  };

  it("rates a bottle, then changes and takes back the rating", async () => {
    server.bottles = [bottle(3, null)];
    await openVials();
    click(/^Donner mon avis sur la bouteille du 3 décembre 2026/);
    expect(document.activeElement).toBe(
      screen.getByRole("radio", { name: "Aimé" })
    );
    click("Enregistrer");
    expect(screen.getByText("Choisissez « Aimé » ou « Raté ».")).toBeTruthy();
    expect(changes()).toEqual([]);

    fireEvent.click(screen.getByRole("radio", { name: "Raté" }));
    fill(COMMENT, " trop sucré ");
    click("Enregistrer");
    expect(await screen.findByText("Avis : raté, « trop sucré »")).toBeTruthy();
    expect(document.activeElement).toBe(
      button(/^Modifier l'avis sur la bouteille/)
    );

    click(/^Modifier l'avis sur la bouteille/);
    expect(screen.getByLabelText<HTMLInputElement>(COMMENT).value).toBe(
      "trop sucré"
    );
    fireEvent.click(screen.getByRole("radio", { name: "Aimé" }));
    fill(COMMENT, "");
    click("Enregistrer");
    expect(await screen.findByText("Avis : aimé")).toBeTruthy();

    click(/^Modifier l'avis sur la bouteille/);
    click("Retirer l'avis");
    await waitFor(() => expect(server.bottles[0].rating).toBeNull());
    expect(
      await screen.findByRole("button", { name: /^Donner mon avis sur la b/ })
    ).toBeTruthy();
  });

  it("keeps what was typed when the server does not answer", async () => {
    server.bottles = [bottle(3, null)];
    await openVials();
    const form = openRating(/^Donner mon avis sur la bouteille/);
    fireEvent.click(form.getByRole("radio", { name: "Raté" }));
    fill(COMMENT, "trop sucré");
    server.isDown = true;
    click("Enregistrer");

    expect(await form.findByText(/^Le serveur ne répond pas/)).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>(COMMENT).value).toBe(
      "trop sucré"
    );
    server.isDown = false;
    click("Enregistrer");
    expect(await screen.findByText("Avis : raté, « trop sucré »")).toBeTruthy();
  });

  it("rates a flavor for all its vials", async () => {
    server.vials = [FRAISE, { ...FRAISE, id: 2, remaining: 30 }];
    await openVials();
    fireEvent.click(
      screen.getAllByRole("button", { name: /^Donner mon avis sur Fraise/ })[0]
    );
    fireEvent.click(screen.getByRole("radio", { name: "Raté" }));
    click("Enregistrer");
    expect(await screen.findAllByText("Avis : raté")).toHaveLength(2);
    expect(server.ratings).toEqual([
      { name: "Fraise", brand: "Kung Fruits", verdict: "failed", comment: "" },
    ]);
  });

  it("shows only the bottles with the chosen rating", async () => {
    server.vials = [];
    server.bottles = [
      bottle(3, null),
      bottle(2, { verdict: "failed", comment: "" }),
      bottle(1, { verdict: "liked", comment: "" }),
    ];
    await openVials();
    const filter = (value: string) => fill("Bouteilles à afficher", value);
    filter("liked");
    expect(items()).toHaveLength(1);
    expect(items()[0]).toMatch(/^1 décembre 2026/);
    expect(screen.getByText("1 bouteille aimée.")).toBeTruthy();
    filter("failed");
    expect(items()[0]).toMatch(/^2 décembre 2026/);

    // It leaves the list along with the button that had the focus.
    click(/^Modifier l'avis/);
    fireEvent.click(screen.getByRole("radio", { name: "Aimé" }));
    click("Enregistrer");
    expect(await screen.findByText("Aucune bouteille ratée.")).toBeTruthy();
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: "Mes bouteilles" })
    );
    filter("all");
    expect(items()).toHaveLength(3);
  });

  it("fills the recipe with a bottle to make again", async () => {
    server.vials = [
      { ...FRAISE, vg_percentage: 30 },
      { ...CITRON, remaining: 0 },
    ];
    server.bottles = [
      bottle(3, null, [
        ["Fraise", 3],
        ["Citron", 3.5],
      ]),
    ];
    await openVials();
    click(/^Refaire la bouteille du 3 décembre 2026/);

    const recipeTab = screen.getByRole("tab", { name: "Recette" });
    expect(recipeTab.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(recipeTab);
    const values = (label: string) =>
      screen
        .getAllByLabelText<HTMLInputElement>(label)
        .map(({ value }) => value);
    expect(values("Nom de l'arome")).toEqual(["Fraise", "Citron"]);
    expect(values("Dosage en %")).toEqual(["6", "7"]);
    // Neither the nicotine nor the volume of the bottle.
    expect(values("Quantite de nicotine requise")).toEqual(["3"]);
    expect(screen.getAllByRole("row")[1].textContent).toMatch(/^Fraise4,0\smL/);
    expect(
      screen.getByText(/^La recette est remplie avec la bouteille du 3 déc/)
    ).toBeTruthy();
    expect(changes()).toEqual([]);
  });

  it("sums up what the proposed mixes brought", async () => {
    const finished = (one: Bottle): Bottle => ({
      ...one,
      is_proposed: true,
      ingredients: one.ingredients.map((ingredient) => ({
        ...ingredient,
        finished_vials: 1,
      })),
    });
    server.bottles = [
      finished(bottle(2, { verdict: "failed", comment: "" }, [["Citron", 3]])),
      finished(bottle(1, { verdict: "liked", comment: "" })),
    ];
    await openVials();
    expect(
      screen.getByText(
        "Mélanges proposés par l'IA : 1 aimé, 1 raté. Flacons finis grâce à eux : 1."
      )
    ).toBeTruthy();
  });
});

describe("MixCard", () => {
  const ASK = "Proposer des mélanges";
  const CONFIRM = "J'ai préparé cette bouteille";
  const A: Vial = { ...FRAISE, id: 1, name: "Ananas", brand: "", dosage: 12, remaining: 30 };
  const B: Vial = { ...A, id: 2, name: "Banane", dosage: 14 };
  const C: Vial = { ...A, id: 3, name: "Cerise", remaining: 0 };

  const done = (...others: Vial[]): MixSearch => ({
    status: "done",
    first: { name: "Ananas", brand: "" },
    mixes: others.map(({ name }) => ({
      flavors: [
        { name: "Ananas", brand: "", share: 50 },
        { name, brand: "", share: 50 },
      ],
      reason: `${name} adoucit l'ananas.`,
    })),
  });

  const open = async (search: MixSearch, ...vials: Vial[]) => {
    server.vials = vials;
    server.search = search;
    render(<HomeTabs />);
    await screen.findByRole("heading", { name: "Idées de mélanges" });
  };

  const mixTexts = async () =>
    (await screen.findAllByRole("button", { name: /^Choisir ce mélange/ })).map(
      (one) => one.closest("li")!.textContent!.replace(/\s/g, " ")
    );

  const values = (label: string) =>
    screen.getAllByLabelText<HTMLInputElement>(label).map(({ value }) => value);

  const rowTexts = () =>
    screen.getAllByRole("row").map((row) => row.textContent);

  it("is not there without a flavor to start from", async () => {
    server.vials = [C];
    render(<HomeTabs />);
    await screen.findByLabelText("Arôme de ma liste");
    expect(screen.queryByText("Idées de mélanges")).toBeNull();
  });

  it("shows the dosages, the volumes and why they go together", async () => {
    await open(done(B), A, B);
    const [text] = await mixTexts();
    expect(text).toContain("Ananas : 6 %, 4,0 mL");
    expect(text).toContain("Banane : 7 %, 4,7 mL");
    expect(text).toContain("Banane adoucit l'ananas.");
    expect(text).not.toMatch(/manque|racheter/);
  });

  it("shows what is missing and what to buy again, last", async () => {
    await open(done(C, B), A, B, C);
    const texts = await mixTexts();
    expect(texts[0]).toContain("Banane");
    expect(texts[1]).toContain(
      "Cerise : 6 %, 4,0 mL, il manque 4,0 mL, à racheter"
    );
  });

  it("follows the volume of the recipe", async () => {
    await open(done(B), A, B);
    await mixTexts();
    fill("Volume total", "50");
    expect((await mixTexts())[0]).toContain("Ananas : 6 %, 3,0 mL");
    fill("Dosage en %", "");
    expect(
      screen.getByText("Corrigez la recette pour voir les mélanges.")
    ).toBeTruthy();
  });

  it("fills the recipe with the chosen mix, and takes nothing", async () => {
    await open(done(B), A, B);
    await mixTexts();
    click(/^Choisir ce mélange/);

    expect(values("Nom de l'arome")).toEqual(["Ananas", "Banane"]);
    expect(values("Dosage en %")).toEqual(["6", "7"]);
    expect(values("Quantite de nicotine requise")).toEqual(["3"]);
    expect(rowTexts()[1]).toMatch(/^Ananas4,0\smL/);
    expect(rowTexts()[2]).toMatch(/^Banane4,7\smL/);
    expect(
      screen.getByText("La recette est remplie avec Ananas + Banane.")
    ).toBeTruthy();
    expect(changes()).toEqual([]);
  });

  it("notes that a bottle was proposed, unless it was changed", async () => {
    await open(done(B), A, B);
    await mixTexts();
    click(/^Choisir ce mélange/);
    click(CONFIRM);
    await screen.findByText(/^Bouteille de .* enregistrée/);

    fireEvent.change(screen.getAllByLabelText("Dosage en %")[0], {
      target: { value: "8" },
    });
    click(CONFIRM);
    await waitFor(() => expect(server.bottles).toHaveLength(2));
    // The most recent first.
    expect(server.bottles.map((one) => one.is_proposed)).toEqual([false, true]);

    openTab("Mes arômes");
    expect(await screen.findAllByText("Mélange proposé par l'IA")).toHaveLength(1);
  });

  describe("to try later", () => {
    const D: Vial = { ...A, id: 4, name: "Datte" };
    const keptTitle = () => screen.getByRole("heading", { name: "À essayer" });
    const keptTexts = () =>
      screen
        .queryAllByRole("button", { name: /^Retirer de la liste à essayer/ })
        .map((one) => one.closest("li")!.textContent!.replace(/\s/g, " "));

    it("keeps one mix, then the others, once each", async () => {
      await open(done(B, D), A, B, D);
      await mixTexts();
      expect(screen.getByText(/^Gardez un mélange proposé/)).toBeTruthy();

      click("Garder : Ananas + Banane");
      await screen.findByText("Ananas + Banane : dans « À essayer ».");
      expect(keptTexts()).toHaveLength(1);
      // Pressed again, it does nothing.
      click("Gardé : Ananas + Banane");

      click("Tout garder");
      await screen.findByRole("button", { name: "Tous gardés" });
      expect(keptTexts()).toHaveLength(2);
      expect(changes()).toEqual(["POST /api/mixes/kept", "POST /api/mixes/kept"]);
    });

    it("says so when it could not be kept", async () => {
      await open(done(B), A, B);
      await mixTexts();
      server.isDown = true;
      click("Garder : Ananas + Banane");
      expect(await screen.findByText(/^Le serveur ne répond pas/)).toBeTruthy();
      expect(server.keptMixes).toEqual([]);
    });

    const openKept = async (...vials: Vial[]) => {
      const search = done(B, D);
      if (search.status === "done") keepMixes(search.mixes);
      await open({ status: "none" }, ...vials);
    };

    it("follows the volume of the recipe and what is left", async () => {
      await openKept(A, { ...B, remaining: 5 }, D);
      const banana = () =>
        keptTexts().find((text) => text.includes("Banane"));
      expect(banana()).toContain("Banane : 7 %, 4,7 mL");
      expect(banana()).not.toContain("il manque");
      fill("Volume total", "133.3");
      const doubled = banana();
      expect(doubled).toContain("Ananas : 6 %, 8,0 mL");
      expect(doubled).toContain("Banane : 7 %, 9,3 mL, il manque 4,3 mL");
      expect(doubled).toContain("Banane adoucit l'ananas.");
    });

    it("says what to buy again, and which flavor left the list", async () => {
      await openKept(A, { ...B, remaining: 0 });
      const [first, second] = keptTexts();
      expect(first).toContain("Banane : 7 %, 4,7 mL, il manque 4,7 mL, à racheter");
      expect(second).toContain("Plus dans vos arômes : Datte.");
    });

    it("fills the recipe with a kept mix", async () => {
      await openKept(A, B, D);
      click("Choisir ce mélange, à essayer : Ananas + Banane");
      expect(values("Nom de l'arome")).toEqual(["Ananas", "Banane"]);
      expect(values("Dosage en %")).toEqual(["6", "7"]);
      expect(values("Quantite de nicotine requise")).toEqual(["3"]);
      expect(button("Mélange choisi, à essayer : Ananas + Banane")).toBeTruthy();

      click(CONFIRM);
      await screen.findByText(/^Bouteille de .* enregistrée/);
      expect(server.bottles[0].is_proposed).toBe(true);
    });

    it("removes a kept mix, and moves the focus", async () => {
      await openKept(A, B, D);
      click("Retirer de la liste à essayer : Ananas + Banane");
      await screen.findByText("Ananas + Banane retiré.");
      expect(keptTexts()).toHaveLength(1);
      expect(document.activeElement).toBe(keptTitle());
    });

    it("does not say that a mix is kept once it is removed", async () => {
      await open(done(B), A, B);
      await mixTexts();
      click("Garder : Ananas + Banane");
      const said = "Ananas + Banane : dans « À essayer ».";
      await screen.findByText(said);
      click("Retirer de la liste à essayer : Ananas + Banane");
      await screen.findByText("Ananas + Banane retiré.");
      expect(screen.queryByText(said)).toBeNull();
      click("Garder : Ananas + Banane");
      await screen.findByText(said);
      expect(screen.queryByText("Ananas + Banane retiré.")).toBeNull();
    });

    it("leaves the focus to who went on elsewhere", async () => {
      await openKept(A, B, D);
      const release = holdAnswers();
      click("Retirer de la liste à essayer : Ananas + Banane");
      const volume = screen.getByLabelText("Volume total");
      volume.focus();
      release();
      await screen.findByText("Ananas + Banane retiré.");
      expect(document.activeElement).toBe(volume);
    });

    it("stays there when every flavor ran out", async () => {
      const search = done(B);
      if (search.status === "done") keepMixes(search.mixes);
      server.vials = [A, B].map((one) => ({ ...one, remaining: 0 }));
      render(<HomeTabs />);
      await screen.findByRole("heading", { name: "À essayer" });
      expect(screen.queryByText("Idées de mélanges")).toBeNull();
      expect(keptTexts()).toHaveLength(1);
    });
  });

  it("hides a proposed mix once it failed", async () => {
    server.ratings = [
      { name: "Banane", brand: "", verdict: "failed", comment: "" },
    ];
    await open(done(B, C), A, B, C);
    const texts = await mixTexts();
    expect(texts).toHaveLength(1);
    expect(texts[0]).toContain("Cerise");
    const select = screen.getByLabelText<HTMLSelectElement>(/^Premier arôme/);
    expect([...select.options].map(({ text }) => text)).toEqual([
      expect.stringMatching(/^Ananas/),
    ]);
  });

  it("names the flavors that are left out", async () => {
    server.tastes = [{ name: "Banane", brand: "", tastes: "" }];
    await open({ status: "none" }, A, B);
    expect(
      screen.getByText(/^Saveurs inconnues, donc hors des mélanges : Banane\./)
    ).toBeTruthy();
  });

  it("does not bring back an old failure", async () => {
    await open({ status: "failed", error: "Vieille erreur." }, A, B);
    await waitFor(() => expect(server.requests).toContain("GET /api/mixes"));
    await act(async () => {});
    expect(screen.queryByText("Vieille erreur.")).toBeNull();
  });

  it("asks for the flavor that was picked, or for a draw", async () => {
    await open({ status: "none" }, A, B);
    const select = screen.getByLabelText<HTMLSelectElement>(/^Premier arôme/);
    fireEvent.change(select, { target: { value: select.options[1].value } });
    click(ASK);
    await screen.findByText(/^L'IA cherche/);
    expect(server.asked).toEqual({ name: "Banane", brand: "" });

    // Only one search at a time.
    click("Tirer au sort");
    expect(changes()).toEqual(["POST /api/mixes"]);

    cleanup();
    await open({ status: "none" }, A, B);
    click("Tirer au sort");
    await screen.findByText(/^L'IA cherche/);
    expect(server.asked).toBeNull();
  });

  describe("while the AI works", () => {
    const POLL = 3000;
    const poll = () => act(() => vi.advanceTimersByTimeAsync(POLL));

    beforeEach(() => {
      vi.useFakeTimers({
        toFake: ["setInterval", "clearInterval"],
      });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    const expectRecipeToWork = (volume: string, flavor: RegExp) => {
      fill("Volume total", volume);
      expect(rowTexts()[1]).toMatch(flavor);
    };

    it("says so, then shows the error, and the recipe works", async () => {
      await open({ status: "none" }, A, B);
      click(ASK);
      await screen.findByText(/^L'IA cherche/);
      expectRecipeToWork("50", /^Arome 17,0\smL/);

      server.search = { status: "mixing" };
      await poll();
      await screen.findByText(/^L'IA prépare/);

      server.search = { status: "failed", error: "L'IA ne répond pas." };
      await poll();
      expect(await screen.findByText("L'IA ne répond pas.")).toBeTruthy();
      expect(screen.queryByText(/^L'IA (cherche|prépare)/)).toBeNull();
      expectRecipeToWork("40", /^Arome 15,6\smL/);
    });

    it("shows the mixes and the tastes once they are found", async () => {
      await open({ status: "tasting" }, A, B);
      await screen.findByText(/^L'IA cherche/);
      server.tastes = [{ name: "Ananas", brand: "", tastes: "ananas mûr" }];
      server.search = done(B);
      await poll();
      expect(await mixTexts()).toHaveLength(1);
      openTab("Mes arômes");
      expect(await screen.findByText("Saveurs : ananas mûr")).toBeTruthy();
    });

    it("does not hold back a change of the stock", async () => {
      await open({ status: "tasting" }, A, B);
      await screen.findByText(/^L'IA cherche/);
      click(CONFIRM);
      expect(
        await screen.findByText(/^Bouteille de .* enregistrée/)
      ).toBeTruthy();
    });

    it("says that a server that restarted lost the search", async () => {
      await open({ status: "tasting" }, A, B);
      await screen.findByText(/^L'IA cherche/);
      server.search = { status: "none" };
      await poll();
      expect(await screen.findByText(/^La recherche s'est arrêtée/)).toBeTruthy();
    });

    it("gives up on a server that stays silent, not on a short cut", async () => {
      await open({ status: "tasting" }, A, B);
      await screen.findByText(/^L'IA cherche/);
      server.isDown = true;
      await poll();
      await poll();
      expect(screen.getByText(/^L'IA cherche/)).toBeTruthy();
      await poll();
      await poll();
      await poll();
      expect(await screen.findByText(/^Le serveur ne répond pas/)).toBeTruthy();
    });

    it("leads to the login when the session expires", async () => {
      await open({ status: "tasting" }, A, B);
      await screen.findByText(/^L'IA cherche/);
      server.isConnected = false;
      await poll();
      expect(await screen.findByText("Me connecter")).toBeTruthy();
      expect(screen.queryByText("Idées de mélanges")).toBeNull();
    });
  });
});
