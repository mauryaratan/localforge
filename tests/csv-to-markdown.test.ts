import { describe, expect, it } from "vitest";
import { csvToMarkdown } from "@/lib/csv-to-markdown";

describe("csvToMarkdown", () => {
  it("skips whitespace-only lines when detecting and parsing records", () => {
    expect(csvToMarkdown("  \nA;B\n  \r\n1;2").markdown).toBe(
      "| A | B |\n| --- | --- |\n| 1 | 2 |"
    );
  });

  it("preserves empty fields separated by a tab", () => {
    expect(csvToMarkdown("A\tB\n\t\n1\t2").preview).toEqual([
      ["", ""],
      ["1", "2"],
    ]);
  });

  it("preserves duplicate headings, leading zeros and empty cells", () => {
    const result = csvToMarkdown(
      "\uFEFFid,name,name\r\n001,Renée,\r\n\r\n002,,Jo\r\n"
    );
    expect(result.markdown).toBe(
      "| id | name | name |\n| --- | --- | --- |\n| 001 | Renée |  |\n| 002 |  | Jo |"
    );
    expect(result.rowCount).toBe(2);
    expect(result.columnCount).toBe(3);
  });

  it("handles quoted delimiters, escaped quotes and multiline fields", () => {
    const result = csvToMarkdown(
      '\n"Last, First";Notes\r"Doe, Jo";"She said ""Hi""\r\nNext line"'
    );
    expect(result.markdown).toBe(
      '| Last, First | Notes |\n| --- | --- |\n| Doe, Jo | She said "Hi"<br>Next line |'
    );
    expect(result.preview).toEqual([["Doe, Jo", 'She said "Hi"\r\nNext line']]);
  });

  it("keeps the first record when generating headers", () => {
    expect(
      csvToMarkdown("12\tRed\n13\tBlue", { hasHeader: false }).markdown
    ).toBe(
      "| Column 1 | Column 2 |\n| --- | --- |\n| 12 | Red |\n| 13 | Blue |"
    );
  });

  it("supports a manual delimiter and escapes Markdown syntax and HTML", () => {
    const result = csvToMarkdown("A|B,Path\nx|y,C:\\test\n<img>,[a](url)&*", {
      delimiter: ",",
    });
    expect(result.markdown).toBe(
      "| A\\|B | Path |\n| --- | --- |\n| x\\|y | C:\\\\test |\n| &lt;img&gt; | \\[a\\](url)&amp;\\* |"
    );
  });

  it("distinguishes an empty quoted field from a blank record", () => {
    expect(csvToMarkdown('name\n""\n\nJo').markdown).toBe(
      "| name |\n| --- |\n|  |\n| Jo |"
    );
  });

  it("supports just a header", () => {
    expect(csvToMarkdown("a|b").markdown).toBe("| a | b |\n| --- | --- |");
  });

  it.each([
    "",
    " \r\n ",
    "\uFEFF",
  ])("returns no output for blank input %j", (input) => {
    expect(csvToMarkdown(input).markdown).toBe("");
  });

  it.each([
    'a,b\n"bad,2',
    'a,b\na"b",2',
    'a,b\n"abc"def,2',
  ])("rejects malformed quotes in %j", (csv) => {
    expect(() => csvToMarkdown(csv)).toThrow("quote");
  });

  it("reports uneven rows without dropping extra data", () => {
    expect(() => csvToMarkdown("a,b\n1,2\n3,4,5")).toThrow(
      "Row 3 has 3 fields"
    );
  });

  it("limits the preview while keeping the full table in the output", () => {
    const header = Array.from({ length: 51 }, (_, i) => String(i)).join(",");
    const result = csvToMarkdown(new Array(102).fill(header).join("\n"));
    expect(result.preview).toHaveLength(50);
    expect(result.headers).toHaveLength(50);
    expect(result.rowCount).toBe(101);
    expect(result.markdown.split("\n")).toHaveLength(103);
    expect(result.markdown.endsWith("| 50 |")).toBe(true);
  });
});
