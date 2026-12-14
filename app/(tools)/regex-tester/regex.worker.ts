import { substituteRegex, testRegex } from "@/lib/regex-tester";
import type { RegexRequest, RegexResponse } from "./use-regex";

self.onmessage = ({ data }: MessageEvent<RegexRequest>) => {
  const { pattern, testString, flags, replacement } = data;
  const result = testRegex(pattern, testString, flags, 250);
  const substitutionResult =
    result.isValid && replacement !== undefined
      ? substituteRegex(
          pattern,
          testString,
          replacement,
          flags,
          result.matchCount
        )
      : null;
  self.postMessage({ result, substitutionResult } satisfies RegexResponse);
};
