import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@/shell/styles.css";

export const metadata: Metadata = {
  title: { default: "Project 70", template: "%s · Project 70" },
  description: "A quiet place that helps with the next step, most of all when starting feels impossible.",
  applicationName: "Project 70",
  appleWebApp: { capable: true, title: "Project 70", statusBarStyle: "black-translucent" },
  // This is one person's private place. It has no business in a search engine.
  robots: { index: false, follow: false },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#040b0c", viewportFit: "cover", width: "device-width", initialScale: 1, colorScheme: "dark" };

/** Picks the right sky before the first paint. Keep the hours in step with `skyAt` in Stage.tsx. */
const SKY = `(function(){var d=new Date(),h=d.getHours()+d.getMinutes()/60;document.documentElement.dataset.sky=h<5||h>=20.5?"night":h<8?"dawn":h<17?"day":"dusk"})()`;

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SKY }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
