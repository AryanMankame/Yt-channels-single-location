import { type AnchorHTMLAttributes, createContext, type MouseEvent, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { type Path, TITLES, toPath } from "./paths";

export { type Path, TITLES } from "./paths";

/** The address bar, in whichever form the host allows. */
export interface Router {
  read(): Path;
  href(path: Path): string;
  push(path: Path, replace: boolean): void;
  listen(on: () => void): () => void;
}

/** Real addresses. Works with Next's router without asking the server for anything. */
export const webRouter: Router = {
  read: () => toPath(location.pathname),
  href: (path) => path,
  push: (path, replace) => history[replace ? "replaceState" : "pushState"](null, "", path),
  listen(on) {
    addEventListener("popstate", on);
    return () => removeEventListener("popstate", on);
  },
};

interface Nav {
  path: Path;
  href(path: Path): string;
  go(path: Path, options?: { replace?: boolean }): void;
}

const Context = createContext<Nav | null>(null);

export function NavProvider({ router, initial, children }: { router: Router; initial: Path; children: ReactNode }) {
  const [path, setPath] = useState<Path>(initial);
  useEffect(() => router.listen(() => setPath(router.read())), [router]);
  useEffect(() => {
    document.title = path === "/" ? "Project 70" : `${TITLES[path]} · Project 70`;
  }, [path]);
  const go = useCallback<Nav["go"]>(
    (to, options) => {
      if (router.read() !== to) router.push(to, options?.replace ?? false);
      setPath(to);
    },
    [router],
  );
  const nav = useMemo(() => ({ path, go, href: router.href }), [path, go, router]);
  return <Context.Provider value={nav}>{children}</Context.Provider>;
}

export function useNav(): Nav {
  const nav = useContext(Context);
  if (!nav) throw new Error("useNav outside NavProvider");
  return nav;
}

/** An ordinary link. It works before any script has loaded; afterwards it is instant. */
export function Go({ to, onClick, ...rest }: { to: Path } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const { go, href } = useNav();
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(to);
  };
  return <a {...rest} href={href(to)} onClick={click} />;
}
