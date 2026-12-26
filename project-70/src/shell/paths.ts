export const PATHS = ["/", "/unblock", "/training", "/observatory", "/arena", "/archive", "/settings"] as const;
export type Path = (typeof PATHS)[number];

export const TITLES: Record<Path, string> = {
  "/": "Sanctuary",
  "/unblock": "Unblock",
  "/training": "Training Grounds",
  "/observatory": "Observatory",
  "/arena": "Arena",
  "/archive": "Archive",
  "/settings": "Settings",
};

export function toPath(raw: string): Path {
  const clean = `/${raw.replace(/^[/#]+/, "").replace(/[/?#].*$/, "")}`;
  return (PATHS as readonly string[]).includes(clean) ? (clean as Path) : "/";
}
