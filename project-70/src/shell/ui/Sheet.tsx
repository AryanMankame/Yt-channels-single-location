import { type ReactNode, useEffect, useRef } from "react";
import { Close } from "./icons";

/** A panel over the current place. Uses the browser's own dialog, so focus and Escape behave. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onCancel={(e) => (e.preventDefault(), onClose())} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <header className="flex items-start gap-3 px-5 pt-5 pb-2">
        <h2 className="voice flex-1 text-[1.6rem] leading-[1.18]">{title}</h2>
        <button type="button" className="-mr-2 -mt-1.5 grid size-11 place-items-center rounded-full text-soft hover:text-text" onClick={onClose} aria-label="Close">
          <Close />
        </button>
      </header>
      <div className="overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{children}</div>
    </dialog>
  );
}
