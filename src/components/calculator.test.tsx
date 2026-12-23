// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Calculator } from "./calculator";

/** jsdom has no matchMedia, which picks the desktop or mobile layout. */
const renderCalculator = ({ desktop = true } = {}) => {
  vi.stubGlobal("matchMedia", () => ({
    matches: desktop,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  return render(<Calculator />);
};

const input = (label: string) =>
  screen.getByLabelText<HTMLInputElement>(label);

const fill = (label: string, value: string) =>
  fireEvent.change(input(label), { target: { value } });

const NICOTINE = "Quantite de nicotine requise";
const VOLUME = "Volume total";
const NEW_SIZE = "Ajouter une taille, en mL";

/** The recipe table, one line per ingredient. */
const rows = () =>
  within(screen.getByRole("table"))
    .getAllByRole("row")
    .slice(1)
    .map((row) =>
      Array.from(row.children, (cell) => cell.textContent).join(" | ")
    );

const DEFAULT_ROWS = [
  "Arome 1 | 9,3 mL | 10,7 g | 10,7 g",
  "Booster | 10,0 mL | 11,4 g | 22,1 g",
  "Base | 47,3 mL | 54,1 g | 76,2 g",
];

/** Where to stop pouring, one line per ingredient. */
const marks = () =>
  screen.getAllByRole("listitem").map((item) => item.textContent);

/** The layers of the drawing, from the bottom. */
const layers = () =>
  Array.from(document.querySelectorAll<HTMLElement>("[data-layer]"))
    .map((layer) => ({
      name: layer.dataset.layer,
      bottom: parseFloat(layer.style.bottom),
      height: parseFloat(layer.style.height),
    }))
    .sort((a, b) => a.bottom - b.bottom);

const warning = () =>
  Array.from(
    document.querySelectorAll("[role=status] [data-slot=alert]"),
    (alert) => alert.textContent
  ).join("\n");

beforeEach(() => {
  // jsdom has no ResizeObserver, which the radio buttons use.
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
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Calculator", () => {
  it("proposes the volume of one booster", () => {
    renderCalculator();

    expect(input("Nombre de boosters").value).toBe("1");
    expect(input(VOLUME).value).toBe("66.7");
    expect(rows()).toEqual(DEFAULT_ROWS);
    expect(warning()).toBe("");
  });

  it("shows where to stop pouring each ingredient", () => {
    renderCalculator();

    expect(marks()).toEqual([
      "1. Arome 1 juste avant 10",
      "2. Booster juste avant 20",
      "3. Base entre 60 et 70",
    ]);

    // Too little to pour anything.
    fill(VOLUME, "0.05");
    expect(screen.queryByText("Où s'arrêter")).toBeNull();
  });

  it("gives each ingredient the color of its layer", () => {
    renderCalculator();

    const colors = (selector: string) =>
      Array.from(
        document.querySelectorAll(selector),
        (element) => element.className.match(/bg-\w+-500/)?.[0]
      );
    const drawn = colors("[data-layer]");
    expect(new Set(drawn).size).toBe(3);
    expect(colors("li [aria-hidden]")).toEqual(drawn);
  });

  it("draws the layers in pouring order, to the scale of the bottle", () => {
    renderCalculator();

    const drawn = layers();
    expect(drawn.map(({ name }) => name)).toEqual([
      "Arome 1",
      "Booster",
      "Base",
    ]);
    // 9.33, 19.33 and 66.67 mL out of 75.
    expect(drawn[0].bottom).toBe(0);
    expect(drawn[1].bottom).toBeCloseTo(12.44);
    expect(drawn[2].bottom).toBeCloseTo(25.78);
    expect(drawn[2].bottom + drawn[2].height).toBeCloseTo(88.89);
  });

  it("draws a mark every 10 mL of the chosen bottle", () => {
    renderCalculator();
    const graduations = () =>
      Array.from(
        document.querySelectorAll("[data-graduation]"),
        (mark) => mark.textContent
      );

    expect(graduations()).toEqual(["10", "20", "30", "40", "50", "60", "70"]);

    fill(NEW_SIZE, "30");
    fireEvent.click(screen.getByRole("button", { name: "Ajouter la taille" }));
    expect(graduations()).toEqual(["10", "20", "30"]);
    expect(marks()[2]).toBe("3. Base dépasse la bouteille");

    // Too many marks to number them all.
    fill(NEW_SIZE, "200");
    fireEvent.click(screen.getByRole("button", { name: "Ajouter la taille" }));
    expect(graduations()).toHaveLength(20);
    expect(graduations().filter(Boolean)).toEqual(["50", "100", "150", "200"]);
  });

  it("prepares less liquid when the volume is lowered", () => {
    renderCalculator();

    fill(VOLUME, "50");

    expect(rows()).toEqual([
      "Arome 1 | 7,0 mL | 8,0 g | 8,0 g",
      "Booster | 7,5 mL | 8,6 g | 16,6 g",
      "Base | 35,5 mL | 40,6 g | 57,1 g",
    ]);

    // Kept when the flavor changes, proposed again when the nicotine does.
    fill("Dosage en %", "10");
    expect(input(VOLUME).value).toBe("50");
    fill(NICOTINE, "4");
    expect(input(VOLUME).value).toBe("50");
    expect(rows()[1]).toMatch(/10,0 mL/);
    fill(NICOTINE, "3");
    expect(input(VOLUME).value).toBe("66.7");
  });

  it("goes back to the proposed volume once the field is left blank", () => {
    renderCalculator();
    fill(VOLUME, "50");

    fill(VOLUME, "");
    expect(input(VOLUME).value).toBe("");

    fireEvent.blur(input(VOLUME));
    expect(input(VOLUME).value).toBe("66.7");
    expect(rows()).toEqual(DEFAULT_ROWS);
  });

  it("fills the bottle without nicotine", () => {
    renderCalculator();

    fill(NICOTINE, "0");

    expect(input(VOLUME).value).toBe("75");
    expect(rows().map((row) => row.split(" | ")[0])).toEqual([
      "Arome 1",
      "Base",
    ]);
    expect(marks()).toEqual(["1. Arome 1 juste après 10", "2. Base après 70"]);
    expect(screen.queryByLabelText("Nombre de boosters")).toBeNull();
  });

  it("keeps an added bottle size after a reload", () => {
    const { unmount } = renderCalculator();
    fill(NICOTINE, "0");
    fill(NEW_SIZE, "100");
    fireEvent.click(screen.getByRole("button", { name: "Ajouter la taille" }));

    expect(input(VOLUME).value).toBe("100");

    unmount();
    renderCalculator();
    fill(NICOTINE, "0");
    expect(input(VOLUME).value).toBe("75");
    fireEvent.click(screen.getByRole("radio", { name: "100 mL" }));
    expect(input(VOLUME).value).toBe("100");
  });

  it("refuses a bottle size that is not above 0", () => {
    renderCalculator();

    for (const size of ["", "0", "-5"]) {
      fill(NEW_SIZE, size);
      fireEvent.keyDown(input(NEW_SIZE), { key: "Enter" });
      expect(screen.getByText(/supérieure à 0/)).toBeTruthy();
    }
    expect(screen.getAllByRole("radio")).toHaveLength(1);
  });

  it("still works when storage is blocked or damaged", () => {
    localStorage.setItem("bottle-sizes", "{oops");
    const { unmount } = renderCalculator();
    expect(screen.getByRole("radio", { name: "75 mL" })).toBeTruthy();
    unmount();

    for (const method of ["getItem", "setItem"] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new Error("blocked");
      });
    }
    renderCalculator();
    expect(rows()).toEqual(DEFAULT_ROWS);
    fill(NEW_SIZE, "100");
    fireEvent.click(screen.getByRole("button", { name: "Ajouter la taille" }));
    expect(screen.getByText(/bloque l'enregistrement/)).toBeTruthy();
  });

  it("warns when the bottle is too small", () => {
    renderCalculator();

    fill("Nombre de boosters", "2");

    expect(warning()).toMatch(/133,3 mL .* 75,0 mL/);
    expect(rows()).toHaveLength(3);
  });

  it("warns when a larger volume needs more booster", () => {
    renderCalculator();

    fill(VOLUME, "75");

    expect(warning()).toMatch(/manque 1,3 mL de booster/);
  });

  it("replaces an impossible recipe with the reason", () => {
    renderCalculator();

    fill("Dosage en %", "90");
    expect(warning()).toMatch(/ne tiennent pas dans 66,7 mL/);
    expect(screen.queryByRole("table")).toBeNull();
    expect(layers()).toEqual([]);
    expect(screen.getByText("Pas de recette")).toBeTruthy();

    fill("Dosage en %", "14");
    fill(NICOTINE, "25");
    expect(warning()).toMatch(/dépasse celui du booster/);
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("does not take a blank field for 0", async () => {
    renderCalculator();

    fill(NICOTINE, "");

    expect(warning()).toMatch(/Corrigez/);
    expect(screen.queryByRole("table")).toBeNull();
    expect(await screen.findByText("Saisissez un nombre.")).toBeTruthy();
  });

  it("keeps the recipe while a flavor is being renamed", async () => {
    renderCalculator();

    fill("Nom de l'arome", "Fr");

    expect(await screen.findByText(/au moins 3 caractères/)).toBeTruthy();
    expect(rows()[0]).toMatch(/^Fr \| 9,3 mL/);
  });

  it("adds a flavor", async () => {
    renderCalculator();

    fireEvent.click(screen.getByRole("button", { name: "Ajouter un arôme" }));

    expect(await screen.findAllByLabelText("Dosage en %")).toHaveLength(2);
    expect(rows()[1]).toMatch(/^Arome 2 \| 0,0 mL/);
    // Nothing to pour yet, so nowhere to stop.
    expect(marks()).toHaveLength(3);
  });

  it("uses the booster set in advanced mode", () => {
    renderCalculator();
    const label = "Concentration du booster de nicotine";
    expect(screen.queryByLabelText(label)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Mode avance" }));
    fill(label, "9");

    expect(input(VOLUME).value).toBe("30");
    expect(rows()[1]).toMatch(/^Booster \| 10,0 mL/);
  });

  it("ignores the boosters without nicotine", () => {
    renderCalculator();

    for (const boosters of ["0", ""]) {
      fill(NICOTINE, "3");
      fill("Nombre de boosters", boosters);
      expect(screen.queryByRole("table")).toBeNull();

      fill(NICOTINE, "0");
      expect(input(VOLUME).value).toBe("75");
      expect(rows()).toHaveLength(2);
      expect(screen.queryByLabelText("Nombre de boosters")).toBeNull();
    }

    // Nor do they come back because of another field.
    fill("Dosage en %", "");
    expect(warning()).toMatch(/Corrigez/);
    expect(screen.queryByLabelText("Nombre de boosters")).toBeNull();
  });

  it("drops invalid advanced values when they get hidden", () => {
    renderCalculator();
    fireEvent.click(screen.getByRole("button", { name: "Mode avance" }));
    fill("Concentration du booster de nicotine", "10");
    fill("Pourcentage en VG de la base", "");
    fill("VG en %", "120");
    expect(warning()).toMatch(/Corrigez/);

    fireEvent.click(screen.getByRole("button", { name: "Mode simple" }));

    expect(warning()).toBe("");
    // The valid concentration is kept.
    expect(input(VOLUME).value).toBe("33.3");
  });

  it("collapses the fieldsets on mobile", () => {
    renderCalculator({ desktop: false });
    expect(screen.queryByLabelText(VOLUME)).toBeNull();
    expect(rows()).toEqual(DEFAULT_ROWS);

    fireEvent.click(screen.getByRole("button", { name: "Ma recette" }));

    expect(input(VOLUME).value).toBe("66.7");
  });
});
