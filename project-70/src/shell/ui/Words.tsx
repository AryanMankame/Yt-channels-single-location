import { useState } from "react";
import { useApp } from "../app";
import { useDictation } from "../hooks";
import { Mic, Stop } from "./icons";

interface Props {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (text: string) => void;
  onEnter?: () => void;
  rows?: number;
}

/** A place for words, typed or spoken. Never the only way forward. */
export function Words({ label, placeholder, value, onChange, onEnter, rows = 3 }: Props) {
  const dictation = useApp((s) => s.dictation);
  const [before, setBefore] = useState("");
  const mic = useDictation(dictation, (text) => onChange([before, text].filter(Boolean).join(" ").slice(0, 600)));
  return (
    <div>
      <div className="relative">
        <textarea
          className="field pr-14"
          aria-label={label}
          placeholder={placeholder}
          rows={rows}
          maxLength={600}
          value={value}
          enterKeyHint={onEnter ? "go" : undefined}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || !onEnter) return;
            e.preventDefault();
            if (value.trim()) onEnter();
          }}
        />
        {mic && (
          <button
            type="button"
            className={`absolute bottom-2.5 right-2 grid size-11 place-items-center rounded-full ${mic.on ? "bg-text text-ink" : "text-soft hover:text-text"}`}
            aria-label={mic.on ? "Stop listening" : "Speak instead"}
            aria-pressed={mic.on}
            onClick={() => {
              if (!mic.on) setBefore(value.trim());
              void mic.toggle();
            }}
          >
            {mic.on ? <Stop /> : <Mic />}
          </button>
        )}
      </div>
      {mic && (mic.on || mic.problem) && (
        <p role="status" className="mt-2 px-1 text-[0.9rem] text-soft">
          {mic.problem ?? `Listening. ${mic.note}`}
        </p>
      )}
    </div>
  );
}
