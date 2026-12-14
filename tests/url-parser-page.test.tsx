import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import URLParserPage from "@/app/(tools)/url-parser/page";

afterEach(cleanup);

it("retains focus and unfinished query rows during edits", () => {
  render(<URLParserPage />);
  const url = screen.getByLabelText<HTMLInputElement>("URL input");
  fireEvent.change(url, { target: { value: "https://example.org/?q=a#test" } });
  const input = screen.getByLabelText("Parameter 1 value");
  input.focus();
  for (const value of ["ab", "abc"]) {
    fireEvent.change(input, { target: { value } });
    expect(document.activeElement).toBe(input);
  }
  fireEvent.click(screen.getByLabelText("Add parameter"));
  fireEvent.change(screen.getByLabelText("Parameter 2 value"), {
    target: { value: "x y" },
  });
  fireEvent.change(screen.getByLabelText("Parameter 2 key"), {
    target: { value: "q" },
  });
  expect(url.value).toBe("https://example.org/?q=abc&q=x+y#test");
  fireEvent.click(screen.getAllByLabelText("Remove parameter")[0]);
  expect(url.value).toBe("https://example.org/?q=x+y#test");
});
