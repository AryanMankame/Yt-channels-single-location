import type { Metadata } from "next";
import { PATHS, TITLES, toPath } from "@/shell/paths";
import { Client } from "./client";

/**
 * One page for every address. Each is written out at build time with its own
 * words in it, so the help is readable before any script runs. After that the
 * app moves between them by itself, without asking the server.
 */
export const dynamicParams = false;
export const generateStaticParams = () => PATHS.map((p) => ({ path: p === "/" ? [] : [p.slice(1)] }));

const read = async (params: Promise<{ path?: string[] }>) => toPath((await params).path?.[0] ?? "/");

export async function generateMetadata({ params }: { params: Promise<{ path?: string[] }> }): Promise<Metadata> {
  const path = await read(params);
  return path === "/" ? {} : { title: TITLES[path] };
}

export default async function Page({ params }: { params: Promise<{ path?: string[] }> }) {
  return <Client initial={await read(params)} />;
}
