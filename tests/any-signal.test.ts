import { afterEach, expect, test, vi } from "vitest";
import { anySignal } from "@/components/network/transport";

afterEach(() => vi.unstubAllGlobals());

test.each([true, false])("stops when any signal stops, native AbortSignal.any: %s", native => {
  if (!native) vi.stubGlobal("AbortSignal", { any: undefined });
  const a = new AbortController(), b = new AbortController();
  const both = anySignal([a.signal, b.signal]);
  expect(both.aborted).toBe(false);
  b.abort("left");
  expect(both.aborted).toBe(true);
  expect(both.reason).toBe("left");
  expect(anySignal([a.signal, b.signal]).aborted).toBe(true);
});
