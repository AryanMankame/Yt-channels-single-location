import { Go, type Path, TITLES, useNav } from "./nav";
import { Gear, PlaceIcon } from "./ui/icons";

const TABS: { to: Path; label: string }[] = [
  { to: "/", label: "Sanctuary" },
  { to: "/training", label: "Training" },
  { to: "/observatory", label: "Observatory" },
  { to: "/arena", label: "Arena" },
  { to: "/archive", label: "Archive" },
];

/**
 * On every screen, in the same place: Unblock first, then the five places.
 * First in the page as well as under the thumb, so it is also the first thing
 * a keyboard or a screen reader meets.
 */
export function Bar() {
  const { path } = useNav();
  // On a wide screen the picture is the background at home; pages need the words to fade out first.
  const ground = path === "/" ? "wide:[background:none]" : "wide:[background:linear-gradient(to_bottom,transparent,#040b0c_4rem)]";
  return (
    <nav aria-label="Main" className="contents">
      <div className={`bar pad-x fixed inset-x-0 bottom-0 z-20 flex flex-col items-center pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-8 [background:linear-gradient(to_bottom,transparent,#040b0c_2.4rem)] wide:pointer-events-none wide:flex-row wide:justify-center wide:pb-8 wide:pt-16 ${ground}`}>
        <Go to="/unblock" className="btn btn-step beacon w-full max-w-[36rem] wide:pointer-events-auto wide:w-80">
          Unblock
        </Go>
        <ul className="mt-1.5 flex w-full max-w-[36rem] justify-between wide:w-auto wide:pointer-events-auto wide:fixed wide:left-1/2 wide:top-6 wide:mt-0 wide:-translate-x-1/2 wide:gap-2">
          {TABS.map(({ to, label }) => (
            <li key={to} className="min-w-0 flex-1 wide:flex-none">
              <Go
                to={to}
                aria-current={path === to ? "page" : undefined}
                aria-label={TITLES[to]}
                className="flex min-h-[3.25rem] flex-col items-center justify-center gap-1 rounded-2xl text-[0.72rem] leading-none text-quiet transition-colors hover:text-text aria-[current=page]:text-text wide:min-h-11 wide:flex-row wide:px-4 wide:text-[0.95rem] wide:text-soft wide:hover:text-text wide:aria-[current=page]:bg-panel wide:aria-[current=page]:text-text"
              >
                <span className="wide:hidden">
                  <PlaceIcon place={to} />
                </span>
                {label}
              </Go>
            </li>
          ))}
        </ul>
      </div>
      <Go to="/settings" aria-label="Settings" aria-current={path === "/settings" ? "page" : undefined} className="absolute right-[max(0.6rem,env(safe-area-inset-right))] top-[max(0.6rem,env(safe-area-inset-top))] z-20 grid size-12 place-items-center rounded-full text-soft transition-colors hover:text-text aria-[current=page]:text-text wide:right-6 wide:top-5">
        <Gear />
      </Go>
    </nav>
  );
}

/** Space the bar needs, so nothing hides behind it. */
export const UNDER_BAR = "pb-[calc(9.6rem+env(safe-area-inset-bottom))] wide:pb-32";
