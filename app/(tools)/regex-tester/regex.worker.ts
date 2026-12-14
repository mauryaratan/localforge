import {
  type RegexResult,
  type SubstitutionResult,
  substituteRegex,
  testRegex,
} from "@/lib/regex-tester";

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

self.onmessage = ({ data }: MessageEvent<RegexRequest>) => {
  const { pattern, testString, flags, replacement } = data;
  const result = testRegex(pattern, testString, flags, 200);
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
