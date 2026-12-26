import { type ReactNode, useEffect } from "react";
import { UNDER_BAR } from "../Bar";
import { type Path, TITLES } from "../nav";
import { useArrival } from "../hooks";

/** A place you read. The picture stays behind; the words move over it. */
export function Page({ path, say, plain, children }: { path: Path; say?: string; /** Straight to the words. */ plain?: boolean; children?: ReactNode }) {
  const heading = useArrival<HTMLHeadingElement>(path);
  // Once the words move up over the sky, the sky steps back.
  useEffect(() => {
    const scroll = () => (document.documentElement.dataset.deep = scrollY > 24 ? "1" : "0");
    scrollTo(0, 0);
    scroll();
    addEventListener("scroll", scroll, { passive: true });
    return () => {
      removeEventListener("scroll", scroll);
      delete document.documentElement.dataset.deep;
    };
  }, [path]);
  return (
    <main className={`pad-x relative z-10 mx-auto max-w-[38rem] ${plain ? "pt-[14svh]" : "pt-[36svh]"} wide:mx-0 wide:max-w-[42rem] wide:pl-[max(2.5rem,6vw)] wide:pt-[20svh] ${UNDER_BAR}`}>
      <header className="settle">
        <h1 ref={heading} tabIndex={-1} className={say ? "text-[1.0625rem] font-medium text-soft" : "voice text-[1.95rem] leading-[1.16]"}>
          {TITLES[path]}
        </h1>
        {say && <p className="voice mt-1 text-[1.95rem] leading-[1.16]">{say}</p>}
      </header>
      <div className="settle-2 mt-7 flex flex-col gap-9">{children}</div>
    </main>
  );
}

export function Part({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-[1.1875rem] font-semibold leading-tight">{title}</h2>
      {note && <p className="mt-1.5 text-[0.97rem] leading-snug text-soft">{note}</p>}
      <div className="mt-3.5">{children}</div>
    </section>
  );
}
