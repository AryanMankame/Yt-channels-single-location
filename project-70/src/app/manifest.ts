import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Project 70",
    short_name: "Project 70",
    description: "A quiet place that helps with the next step.",
    id: "/",
    start_url: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#040b0c",
    theme_color: "#040b0c",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // Long-press the icon and go straight to help.
    shortcuts: [{ name: "Unblock", url: "/unblock", icons: [{ src: "/icon-192.png", sizes: "192x192" }] }],
  };
}
