"use client";
import { useSyncExternalStore } from "react";
// This year, read in the browser (the page itself is built ahead of time).
const noop = () => () => {};
export function Year() {
  return <>{useSyncExternalStore(noop, () => new Date().getFullYear(), () => 2026)}</>;
}
