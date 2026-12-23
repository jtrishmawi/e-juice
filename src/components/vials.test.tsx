// @vitest-environment jsdom
import { Vial, vialSchema } from "@/models/Vial";
import {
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

  if (method !== "GET") await server.delay;

  const id = Number(path.split("/")[3]);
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
    server.vials = [...server.vials, { ...vialSchema.parse(data), id: nextId }];
  } else if (method === "PUT") {
    server.vials = server.vials.map((vial) =>
      vial.id === id ? { ...vialSchema.parse(data), id } : vial
    );
  } else if (method === "DELETE") {
    server.vials = server.vials.filter((vial) => vial.id !== id);
  }
  if (server.losesAnswer && method !== "GET") throw new TypeError("Lost");
  return answer(200, { vials: server.vials });
};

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

const items = () =>
  screen.queryAllByRole("listitem").map((item) => item.textContent);

beforeEach(() => {
  Object.assign(server, {
    vials: [FRAISE],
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
  it("needs neither the server nor a password for the recipe", () => {
    server.isDown = true;
    render(<HomeTabs />);

    expect(screen.getByRole("table")).toBeTruthy();
    expect(server.requests).toEqual([]);
  });

  it("shows one tab at a time and keeps the recipe", async () => {
    render(<HomeTabs />);
    fireEvent.change(screen.getByLabelText("Volume total"), {
      target: { value: "50" },
    });

    openTab("Mes arômes");
    expect(await screen.findByText("Fraise")).toBeTruthy();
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

    expect(server.requests).toEqual(["GET /api/vials"]);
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
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: "Fraise" })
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
