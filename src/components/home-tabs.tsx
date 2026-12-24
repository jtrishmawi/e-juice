"use client";

import { getBottleName } from "@/components/bottle-history";
import { Calculator, CalculatorHandle } from "@/components/calculator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Vials } from "@/components/vials";
import { useStock } from "@/hooks/use-stock";
import { useRef, useState } from "react";

const PANEL =
  "rounded-md focus-visible:ring-ring/50 focus-visible:ring-[3px]";

/**
 * Tabs and not pages: going to another page would lose the recipe, and would
 * fail without network.
 */
export const HomeTabs = () => {
  const [tab, setTab] = useState("recipe");
  /** Read out by screen readers, as the tab changes with it. */
  const [message, setMessage] = useState("");
  const calculator = useRef<CalculatorHandle>(null);
  const recipeTab = useRef<HTMLButtonElement>(null);
  const vialsTab = useRef<HTMLButtonElement>(null);
  const stock = useStock();

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        setTab(value);
        setMessage("");
      }}
    >
      <p role="status" className="sr-only">
        {message}
      </p>
      <TabsList aria-label="Sections">
        <TabsTrigger ref={recipeTab} value="recipe" className="px-4">
          Recette
        </TabsTrigger>
        <TabsTrigger ref={vialsTab} value="vials" className="px-4">
          Mes arômes
        </TabsTrigger>
      </TabsList>
      {/* Both stay mounted, to keep what was typed. */}
      <TabsContent
        forceMount
        value="recipe"
        hidden={tab !== "recipe"}
        className={PANEL}
      >
        <Calculator
          ref={calculator}
          stock={stock}
          onConnect={() => {
            setTab("vials");
            vialsTab.current?.focus();
          }}
        />
      </TabsContent>
      <TabsContent
        forceMount
        value="vials"
        hidden={tab !== "vials"}
        className={PANEL}
      >
        <Vials
          stock={stock}
          onRedo={(bottle) => {
            calculator.current?.redo(bottle);
            // Also opens its tab.
            recipeTab.current?.focus();
            setTab("recipe");
            setMessage(`La recette est remplie avec ${getBottleName(bottle)}.`);
          }}
        />
      </TabsContent>
    </Tabs>
  );
};
