import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useRegex } from "@/app/(tools)/regex-tester/use-regex";

const terminate = vi.fn();
const postMessage = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal(
    "Worker",
    class {
      postMessage = postMessage;
      terminate = terminate;
    }
  );
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("terminates a stalled evaluation and recovers when cleared", () => {
  const request = { pattern: "a", testString: "aa", flags: "g" };
  const { result, rerender } = renderHook(useRegex, { initialProps: request });
  act(() => vi.advanceTimersByTime(200));
  expect(postMessage).toHaveBeenCalledWith(request);
  expect(result.current.pending).toBe(true);
  act(() => vi.advanceTimersByTime(2000));
  expect(terminate).toHaveBeenCalled();
  expect(result.current.result.error).toContain("timed out");
  rerender({ ...request, pattern: "" });
  expect(result.current.result.isValid).toBe(true);
  expect(result.current.pending).toBe(false);
});

it("cancels obsolete requests and evaluates only the latest edits", () => {
  const request = { pattern: "a", testString: "aa", flags: "g" };
  const { rerender } = renderHook(useRegex, { initialProps: request });
  act(() => vi.advanceTimersByTime(200));
  rerender({ ...request, pattern: "b" });
  expect(terminate).toHaveBeenCalled();
  rerender({ ...request, pattern: "c" });
  act(() => vi.advanceTimersByTime(200));
  expect(postMessage).toHaveBeenCalledTimes(2);
  expect(postMessage).toHaveBeenLastCalledWith({ ...request, pattern: "c" });
});
