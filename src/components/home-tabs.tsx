"use client";

import { Calculator } from "@/components/calculator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Vials } from "@/components/vials";
import { useState } from "react";

const PANEL =
  "rounded-md focus-visible:ring-ring/50 focus-visible:ring-[3px]";

/**
 * Tabs and not pages: going to another page would lose the recipe, and would
 * fail without network.
 */
export const HomeTabs = () => {
  const [tab, setTab] = useState("recipe");
  const [areVialsNeeded, setAreVialsNeeded] = useState(false);

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        setTab(value);
        if (value === "vials") setAreVialsNeeded(true);
      }}
    >
      <TabsList aria-label="Sections">
        <TabsTrigger value="recipe" className="px-4">
          Recette
        </TabsTrigger>
        <TabsTrigger value="vials" className="px-4">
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
        <Calculator />
      </TabsContent>
      <TabsContent
        forceMount
        value="vials"
        hidden={tab !== "vials"}
        className={PANEL}
      >
        {areVialsNeeded && <Vials />}
      </TabsContent>
    </Tabs>
  );
};
