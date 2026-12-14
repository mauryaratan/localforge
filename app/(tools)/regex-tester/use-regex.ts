import { useEffect, useMemo, useState } from "react";
import type { RegexResult, SubstitutionResult } from "@/lib/regex-tester";

export interface RegexRequest {
  flags: string;
  pattern: string;
  replacement?: string;
  testString: string;
}

export interface RegexResponse {
  result: RegexResult;
  substitutionResult: SubstitutionResult | null;
}

const failure = (error: string): RegexResponse => ({
  result: {
    error,
    isValid: false,
    executionTime: 0,
    matches: [],
    matchCount: 0,
  },
  substitutionResult: null,
});

export const useRegex = ({
  pattern,
  testString,
  flags,
  replacement,
}: RegexRequest) => {
  const request = useMemo(
    () => ({ pattern, testString, flags, replacement }),
    [pattern, testString, flags, replacement]
  );
  const [completed, setCompleted] = useState<{
    request: RegexRequest;
    response: RegexResponse;
  } | null>(null);

  useEffect(() => {
    if (!request.pattern) {
      setCompleted(null);
      return;
    }
    let worker: Worker | undefined;
    let timeout: number | undefined;
    let active = true;
    const stop = () => {
      active = false;
      window.clearTimeout(timeout);
      worker?.terminate();
    };
    const finish = (response: RegexResponse) => {
      if (active) {
        stop();
        setCompleted({ request, response });
      }
    };
    const handleError = () =>
      finish(failure("Could not run the pattern in a background worker."));
    const debounce = window.setTimeout(() => {
      try {
        worker = new Worker(new URL("./regex.worker.ts", import.meta.url), {
          type: "module",
        });
        worker.onmessage = (event: MessageEvent<RegexResponse>) =>
          finish(event.data);
        worker.onerror = handleError;
        timeout = window.setTimeout(
          () =>
            finish(
              failure(
                "Pattern timed out after 2 seconds. Simplify it or shorten the test string."
              )
            ),
          2000
        );
        worker.postMessage(request);
      } catch {
        handleError();
      }
    }, 120);
    return () => {
      window.clearTimeout(debounce);
      stop();
    };
  }, [request]);

  return completed?.request === request ? completed.response : null;
};
