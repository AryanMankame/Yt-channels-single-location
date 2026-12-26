import type { Path, Router } from "@/shell/nav";

/** Inside Claude only a plain #name survives in the address, and some names are taken ("settings" is one). */
const NAMES: Record<Path, string> = {
  "/": "sanctuary",
  "/unblock": "unblock",
  "/training": "training",
  "/observatory": "observatory",
  "/arena": "arena",
  "/archive": "archive",
  "/settings": "yours",
};

export const hashRouter: Router = {
  read: () => (Object.keys(NAMES) as Path[]).find((p) => NAMES[p] === location.hash.slice(1)) ?? "/",
  href: (path) => `#${NAMES[path]}`,
  push(path, replace) {
    if (replace) location.replace(`#${NAMES[path]}`);
    else location.hash = NAMES[path];
  },
  listen(on) {
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  },
};
