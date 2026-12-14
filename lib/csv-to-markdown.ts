import { detectDelimiter, readCsvRows } from "@/lib/json-csv";

export interface CsvMarkdownOptions {
  delimiter?: string;
  hasHeader?: boolean;
}

export interface MarkdownTable {
  columnCount: number;
  headers: string[];
  markdown: string;
  preview: string[][];
  rowCount: number;
}

const LINE_BREAK = /\r\n?|\n/g;
const MARKDOWN_CHARACTERS = /[\\|`*_~[\]]/g;
const UTF8_BOM = /^\uFEFF/;
const PREVIEW_ROWS = 50;
const PREVIEW_COLUMNS = 50;

// Keep cell data literal, including HTML, Markdown links and table separators.
const escapeCell = (cell: string) =>
  cell
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replace(MARKDOWN_CHARACTERS, "\\$&")
    .replace(LINE_BREAK, "<br>");

const formatRow = (cells: string[]) =>
  `| ${cells.map(escapeCell).join(" | ")} |`;

export const csvToMarkdown = (
  input: string,
  { delimiter = "auto", hasHeader = true }: CsvMarkdownOptions = {}
): MarkdownTable => {
  const csv = input.replace(UTF8_BOM, "");
  const separator = delimiter === "auto" ? detectDelimiter(csv) : delimiter;
  const rows = readCsvRows(csv, separator, {
    strict: true,
    skipBlankLines: true,
  });
  const first = rows.next().value;
  if (!(first && csv.trim())) {
    return {
      columnCount: 0,
      headers: [],
      markdown: "",
      preview: [],
      rowCount: 0,
    };
  }

  const headers = hasHeader
    ? first
    : first.map((_, index) => `Column ${index + 1}`);
  const lines = [formatRow(headers), `|${" --- |".repeat(headers.length)}`];
  const preview: string[][] = [];
  const addRow = (row: string[], number: number) => {
    if (row.length !== headers.length) {
      throw new Error(
        `Row ${number} has ${row.length} fields. Expected ${headers.length}. Check the delimiter and quotes.`
      );
    }
    lines.push(formatRow(row));
    if (preview.length < PREVIEW_ROWS) {
      preview.push(row.slice(0, PREVIEW_COLUMNS));
    }
  };

  if (!hasHeader) {
    addRow(first, 1);
  }
  let number = 2;
  for (const row of rows) {
    addRow(row, number++);
  }

  return {
    columnCount: headers.length,
    headers: headers.slice(0, PREVIEW_COLUMNS),
    markdown: lines.join("\n"),
    preview,
    rowCount: lines.length - 2,
  };
};

export interface ConversionRequest extends CsvMarkdownOptions {
  input: string;
}

export type ConversionResult =
  | { table: MarkdownTable; error?: never }
  | { error: string; table?: never };

export const convertCsv = ({
  input,
  ...options
}: ConversionRequest): ConversionResult => {
  try {
    return { table: csvToMarkdown(input, options) };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not convert CSV.",
    };
  }
};
