import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import JsonFormatterPage from "@/app/(tools)/json-formatter/page";

afterEach(cleanup);

it.each(["0", "false", "null", '""'])("formats the JSON scalar %s", (value) => {
  render(<JsonFormatterPage />);
  fireEvent.change(screen.getByLabelText("JSON input"), { target: { value } });
  expect(
    screen.getByLabelText<HTMLTextAreaElement>("Formatted JSON output").value
  ).toBe(value);
});
