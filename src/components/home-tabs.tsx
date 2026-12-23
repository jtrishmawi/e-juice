"use client";

import { Calculator } from "@/components/calculator";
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
  const vialsTab = useRef<HTMLButtonElement>(null);
  const stock = useStock();

  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList aria-label="Sections">
        <TabsTrigger value="recipe" className="px-4">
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
        <Vials stock={stock} />
      </TabsContent>
    </Tabs>
  );
};
