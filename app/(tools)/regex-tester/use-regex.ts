"use client";

import { useEffect, useState } from "react";
import type { RegexRequest, RegexResponse } from "./regex.worker";

const empty: RegexResponse = {
  result: { isValid: true, matches: [], matchCount: 0, executionTime: 0 },
  substitutionResult: null,
};

export const useRegex = ({
  pattern,
  flags,
  testString,
  replacement,
}: RegexRequest) => {
  const [response, setResponse] = useState<RegexResponse | null>(empty);
  useEffect(() => {
    if (!pattern) {
      setResponse(empty);
      return;
    }
    setResponse(null);
    let worker: Worker | undefined;
    let timeout: number | undefined;
    const stop = () => {
      window.clearTimeout(timeout);
      worker?.terminate();
    };
    const fail = (error: string) => {
      stop();
      setResponse({
        ...empty,
        result: { ...empty.result, isValid: false, error },
      });
    };
    const debounce = window.setTimeout(() => {
      try {
        worker = new Worker(new URL("./regex.worker.ts", import.meta.url), {
          type: "module",
        });
        worker.onmessage = ({ data }: MessageEvent<RegexResponse>) => {
          stop();
          setResponse(data);
        };
        worker.onerror = () => fail("Could not evaluate the pattern.");
        timeout = window.setTimeout(
          () =>
            fail(
              "Regex timed out after 2 seconds. Try a simpler pattern or shorter text."
            ),
          2000
        );
        worker.postMessage({
          pattern,
          flags,
          testString,
          replacement,
        } satisfies RegexRequest);
      } catch {
        fail("Could not start the regex worker.");
      }
    }, 120);
    return () => {
      window.clearTimeout(debounce);
      stop();
    };
  }, [pattern, flags, testString, replacement]);
  return { ...(response ?? empty), pending: response === null };
};
