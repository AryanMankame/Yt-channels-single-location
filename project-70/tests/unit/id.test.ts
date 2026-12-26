import { afterEach, describe, expect, it, vi } from "vitest";
import { newId } from "@/lib/id";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
afterEach(() => vi.unstubAllGlobals());

describe("ids", () => {
  it("are proper ones, also where the browser won't make them", () => {
    expect(newId()).toMatch(UUID);
    vi.stubGlobal("crypto", { getRandomValues: crypto.getRandomValues.bind(crypto) });
    const many = Array.from({ length: 500 }, newId);
    for (const id of many) expect(id).toMatch(UUID);
    expect(new Set(many).size).toBe(500);
  });
});
