"use client";

import { useEffect } from "react";
import { App } from "@/shell/App";
import { webRouter } from "@/shell/nav";
import type { Path } from "@/shell/paths";
import { webHost } from "@/shell/web";

export function Client({ initial }: { initial: Path }) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).then(keepWhatLoaded, () => {});
  }, []);
  return <App makeHost={webHost} router={webRouter} initial={initial} />;
}

/** The 3D world loads late, so the worker can't know its files. Tell it once they are in. */
function keepWhatLoaded(): void {
  const tell = async () => {
    // Adding from a file has to work with no connection too.
    await import("@/data/restore");
    const { active } = await navigator.serviceWorker.ready;
    const urls = performance
      .getEntriesByType("resource")
      .map((r) => r.name)
      .filter((u) => u.startsWith(`${location.origin}/_next/static/`));
    active?.postMessage({ type: "keep", urls });
  };
  for (const wait of [6000, 30_000]) setTimeout(() => void tell().catch(() => {}), wait);
}
