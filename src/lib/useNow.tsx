"use client";

import * as React from "react";

let clientNow: Date | null = null;
const subscribe = () => () => {};

/**
 * The current date on the client, `null` during prerender/hydration-safe
 * server output. Lets time-dependent UI (countdowns, "next meeting") render a
 * neutral placeholder on the server and the real value in the browser
 * without hydration mismatches or Cache Components prerender errors.
 */
export function useNow(): Date | null {
  return React.useSyncExternalStore(
    subscribe,
    () => (clientNow ??= new Date()),
    () => null
  );
}

export function CurrentYear() {
  const now = useNow();
  return <>{now ? now.getFullYear() : ""}</>;
}
