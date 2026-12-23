// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Calculator } from "./calculator";

/** jsdom has no matchMedia, which picks the desktop or mobile layout. */
const renderCalculator = ({ desktop = true } = {}) => {
  vi.stubGlobal("matchMedia", () => ({
    matches: desktop,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  render(<Calculator />);
};

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => {
  // The calculator logs every batch it computes.
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Calculator", () => {
  it("shows the default recipe", () => {
    renderCalculator();

    expect(screen.getByText("Base: 53ml")).toBeTruthy();
    expect(screen.getByText("Nicotine: 11ml")).toBeTruthy();
    expect(screen.getByText("Arome 1: 11ml")).toBeTruthy();
  });

  it("recomputes when the recipe changes", async () => {
    renderCalculator();

    fill("Taille de votre bouteille", "100");
    expect(await screen.findByText("Base: 71ml")).toBeTruthy();
    expect(screen.getByText("Nicotine: 15ml")).toBeTruthy();
    expect(screen.getByText("Arome 1: 14ml")).toBeTruthy();

    fill("Dosage en %", "20");
    expect(await screen.findByText("Arome 1: 20ml")).toBeTruthy();
    expect(screen.getByText("Base: 65ml")).toBeTruthy();
  });

  it("warns when flavors and booster do not fit in the bottle", async () => {
    renderCalculator();
    const warning = "la bouteille est trop petite !";

    // 11 mL of booster leaves room for 64 mL of flavor, 85% of 75 mL.
    fill("Dosage en %", "85");
    expect(await screen.findByText("Base: 0ml")).toBeTruthy();
    expect(screen.queryByText(warning)).toBeNull();

    fill("Dosage en %", "100");
    expect(await screen.findByText(warning)).toBeTruthy();
    expect(screen.queryByText(/^Base:/)).toBeNull();
  });

  it("adds a flavor", async () => {
    renderCalculator();

    // The add button is the last one, and has no accessible name yet.
    fireEvent.click(screen.getAllByRole("button").at(-1)!);

    expect(await screen.findByText("Arome 2: 0ml")).toBeTruthy();
    expect(screen.getAllByLabelText("Dosage en %")).toHaveLength(2);
  });

  it("uses the booster set in advanced mode", async () => {
    renderCalculator();
    const label = "Concentration du booster de nicotine";
    expect(screen.queryByLabelText(label)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Mode avance" }));
    fill(label, "10");

    expect(await screen.findByText("Nicotine: 23ml")).toBeTruthy();
    expect(screen.getByText("Base: 41ml")).toBeTruthy();
  });

  it("collapses the fieldsets on mobile", () => {
    renderCalculator({ desktop: false });
    const label = "Taille de votre bouteille";
    expect(screen.queryByLabelText(label)).toBeNull();

    fireEvent.click(screen.getAllByRole("button", { expanded: false })[0]);

    expect(screen.getByLabelText(label)).toBeTruthy();
  });
});
