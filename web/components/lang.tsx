"use client";
import { createContext, useCallback, useContext } from "react";
import { t as translate, href as linkTo, type Lang } from "@/lib/i18n";

const LangContext = createContext<Lang>("mn");

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

/** { lang, t, href } for client components */
export function useLang() {
  const lang = useContext(LangContext);
  const t = useCallback((mn: string) => translate(lang, mn), [lang]);
  const href = useCallback((path = "/") => linkTo(lang, path), [lang]);
  return { lang, t, href };
}
