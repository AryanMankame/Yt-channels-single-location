import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "@/shell/App";
import "@/shell/styles.css";
import { claudeHost } from "./claude";
import { hashRouter } from "./router";

const root = document.getElementById("root")!;
const initial = hashRouter.read();
const app = <App makeHost={claudeHost} router={hashRouter} initial={initial} />;

// The Sanctuary is already in the page (see build.ts). Any other place is drawn fresh.
if (initial === "/" && root.firstElementChild) hydrateRoot(root, app);
else {
  root.replaceChildren();
  createRoot(root).render(app);
}
