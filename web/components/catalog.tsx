"use client";
// The cakes on sale, handed down from the server layout so client components can use them.
import { createContext, useContext } from "react";
import type { Cake } from "@/lib/catalog";

const CatalogContext = createContext<Cake[]>([]);

export function CatalogProvider({ cakes, children }: { cakes: Cake[]; children: React.ReactNode }) {
  return <CatalogContext.Provider value={cakes}>{children}</CatalogContext.Provider>;
}

export const useCakes = () => useContext(CatalogContext);
