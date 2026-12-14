import { type ConversionRequest, convertCsv } from "@/lib/csv-to-markdown";

self.onmessage = (event: MessageEvent<ConversionRequest>) => {
  self.postMessage(convertCsv(event.data));
};
