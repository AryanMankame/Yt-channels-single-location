import { useEffect, useMemo, useState } from "react";
import { present } from "@/engine";
import { contextNow, useApp } from "./app";
import { Bar } from "./Bar";
import type { Host } from "./host";
import { NavProvider, type Path, type Router, useNav } from "./nav";
import { Archive } from "./screens/Archive";
import { Home } from "./screens/Home";
import { Memory } from "./screens/Memory";
import { PLACES } from "./screens/Places";
import { Settings } from "./screens/Settings";
import { Unblock } from "./screens/Unblock";
import { Stage } from "./Stage";
import { Net } from "./ui/Net";

/**
 * The whole interface, the same in every host. Order on the page is order of
 * importance: words and buttons first in the reading order, the picture is
 * hidden from anything that can't see it.
 */
export function App({ makeHost, router, initial }: { makeHost: () => Host | Promise<Host>; router: Router; initial: Path }) {
  useEffect(() => {
    void Promise.resolve(makeHost()).then((host) => useApp.getState().boot(host));
  }, [makeHost]);
  return (
    <NavProvider router={router} initial={initial}>
      <Caught />
    </NavProvider>
  );
}

function Caught() {
  const { go } = useNav();
  const again = () => {
    // Whatever was on screen may be what broke, so it isn't picked up again.
    try {
      useApp.getState().letGo();
    } catch {
      useApp.setState({ open: null });
    }
    go("/");
  };
  return (
    <Net onAgain={again}>
      <Rooms />
    </Net>
  );
}

function Rooms() {
  const { path } = useNav();
  const { open, aside, history, profile } = useApp();
  const [look, setLook] = useState<string | null>(null);
  const session = aside ? null : open;
  // Worded once per step, and again if the history it quotes arrives late.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const screen = useMemo(() => (session ? present(session, contextNow()) : null), [session, history, profile]);
  const Place = PLACES[path];
  return (
    <>
      <Stage screen={screen} onLantern={setLook} />
      {path === "/unblock" ? (
        <Unblock screen={screen} />
      ) : (
        <>
          <Bar />
          {path === "/" && <Home onLook={setLook} />}
          {path === "/archive" && <Archive onLook={setLook} />}
          {path === "/settings" && <Settings />}
          {Place && <Place />}
        </>
      )}
      {look && <Memory id={look} onClose={() => setLook(null)} />}
    </>
  );
}
