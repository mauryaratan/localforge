import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useRegex } from "@/app/(tools)/regex-tester/use-regex";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("cancels old jobs and terminates a stalled worker without publishing stale results", () => {
  vi.useFakeTimers();
  const terminate = vi.fn();
  const postMessage = vi.fn();
  vi.stubGlobal(
    "Worker",
    class {
      terminate = terminate;
      postMessage = postMessage;
    }
  );
  const request = { pattern: "a", testString: "abc", flags: "g" };
  const { result, rerender } = renderHook(useRegex, { initialProps: request });
  act(() => vi.advanceTimersByTime(150));
  expect(postMessage).toHaveBeenCalledWith(request);
  rerender({ ...request, pattern: "b" });
  expect(terminate).toHaveBeenCalledOnce();
  act(() => vi.advanceTimersByTime(2000));
  expect(result.current).toBeNull();
  act(() => vi.advanceTimersByTime(150));
  expect(terminate).toHaveBeenCalledTimes(2);
  expect(result.current?.result.error).toContain("timed out");
  rerender({ ...request, pattern: "" });
  expect(result.current).toBeNull();
});
