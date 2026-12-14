import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import Base64Page from "@/app/(tools)/base64/page";
import JsonCsvPage from "@/app/(tools)/json-csv/page";
import JsonFormatterPage from "@/app/(tools)/json-formatter/page";
import URLParserPage from "@/app/(tools)/url-parser/page";
import { flushScheduledStorageWrites } from "@/lib/utils";

afterEach(() => {
  cleanup();
  flushScheduledStorageWrites();
  vi.unstubAllGlobals();
});

it("does not offer a stale Base64 result after an invalid edit", () => {
  vi.stubGlobal("localStorage", undefined);
  render(<Base64Page />);
  const encoded = screen.getByLabelText("Base64 encoded input");
  const plain = screen.getByLabelText<HTMLTextAreaElement>("Plain text input");
  fireEvent.change(encoded, { target: { value: "dGVzdA==" } });
  expect(plain.value).toBe("test");
  fireEvent.change(encoded, { target: { value: "invalid!" } });
  expect(plain.value).toBe("");
  expect(
    screen.getByLabelText<HTMLButtonElement>("Copy plain text").disabled
  ).toBe(true);
});

it.each([
  "false",
  "0",
  "null",
  '""',
])("formats and enables copying the JSON root %s", (value) => {
  vi.stubGlobal("localStorage", undefined);
  render(<JsonFormatterPage />);
  fireEvent.change(screen.getByLabelText("JSON input"), { target: { value } });
  expect(
    screen.getByLabelText<HTMLTextAreaElement>("Formatted JSON output").value
  ).toBe(value);
  expect(
    screen.getByLabelText<HTMLButtonElement>("Copy formatted").disabled
  ).toBe(false);
});

it("shows conversion errors and preserves unconverted input when switching modes", () => {
  vi.stubGlobal("localStorage", undefined);
  render(<JsonCsvPage />);
  const input = "a,a\n1,2";
  fireEvent.change(screen.getByLabelText("JSON input"), {
    target: { value: input },
  });
  fireEvent.click(screen.getByText("CSV → JSON"));
  expect(screen.getByLabelText<HTMLTextAreaElement>("CSV input").value).toBe(
    input
  );
  expect(
    screen.getByText("CSV column names must be unique.", { exact: false })
  ).toBeTruthy();
  expect(screen.queryByText("Valid CSV")).toBeNull();
});

it("keeps focus and pending rows while editing URL parameters", () => {
  vi.stubGlobal("localStorage", undefined);
  render(<URLParserPage />);
  const url = screen.getByLabelText<HTMLInputElement>("URL input");
  fireEvent.change(url, { target: { value: "https://example.com/?q=a#hash" } });
  fireEvent.click(screen.getByLabelText("Add parameter"));
  const field = screen.getByLabelText("Parameter 1 value");
  field.focus();
  fireEvent.change(field, { target: { value: "a b" } });
  expect(document.activeElement).toBe(field);
  expect(url.value).toBe("https://example.com/?q=a+b#hash");
  const key = screen.getByLabelText("Parameter 2 key");
  fireEvent.change(key, { target: { value: "tag" } });
  fireEvent.click(screen.getAllByLabelText("Remove parameter")[0]);
  expect(screen.getByLabelText("Parameter 1 key")).toBe(key);
  expect(url.value).toBe("https://example.com/?tag=#hash");
});
