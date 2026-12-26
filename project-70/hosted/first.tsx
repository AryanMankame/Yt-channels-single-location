import { renderToString } from "react-dom/server";
import { App } from "@/shell/App";
import { claudeHost } from "./claude";
import { hashRouter } from "./router";

/** The Sanctuary as plain HTML, so there is something to see and tap before any script has loaded. */
export const first = (): string => renderToString(<App makeHost={claudeHost} router={hashRouter} initial="/" />);
