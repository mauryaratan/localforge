import { useEffect, useMemo, useState } from "react";
import {
  type ConversionRequest,
  type ConversionResult,
  convertCsv,
} from "@/lib/csv-to-markdown";

interface WorkerResult {
  request: ConversionRequest;
  result: ConversionResult;
}

export const useMarkdownTable = ({
  input,
  delimiter,
  hasHeader,
}: ConversionRequest) => {
  const [completed, setCompleted] = useState<WorkerResult | null>(null);
  const request = useMemo(
    () => ({ input, delimiter, hasHeader }),
    [input, delimiter, hasHeader]
  );
  const immediate = useMemo(
    () => (request.input.length < 100_000 ? convertCsv(request) : null),
    [request]
  );

  useEffect(() => {
    if (immediate) {
      return;
    }
    let active: Worker | undefined;
    const timer = window.setTimeout(() => {
      const worker = new Worker(new URL("./csv.worker.ts", import.meta.url), {
        type: "module",
      });
      active = worker;
      worker.onmessage = (event: MessageEvent<ConversionResult>) => {
        setCompleted({ request, result: event.data });
        worker.terminate();
      };
      worker.onerror = () => {
        setCompleted({
          request,
          result: { error: "Could not convert this CSV. Try a smaller file." },
        });
        worker.terminate();
      };
      worker.postMessage(request);
    }, 200);
    return () => {
      window.clearTimeout(timer);
      active?.terminate();
      setCompleted(null);
    };
  }, [request, immediate]);

  return (
    immediate ?? (completed?.request === request ? completed.result : null)
  );
};
