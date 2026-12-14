import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import UuidGeneratorPage from "@/app/(tools)/uuid-generator/page";

const UUID = /^[a-f0-9-]{36}$/;
const COMPACT_UUID = /^[A-F0-9]{32}$/;

afterEach(cleanup);

it("formats the same ID and preserves the selected format on regeneration", () => {
  render(<UuidGeneratorPage />);
  const original = screen.getByText(UUID).textContent;
  fireEvent.click(screen.getByLabelText("Uppercase"));
  expect(screen.getByText(original.toUpperCase())).toBeTruthy();
  fireEvent.click(screen.getByRole("switch"));
  const compact = original.toUpperCase().replaceAll("-", "");
  expect(screen.getByText(compact)).toBeTruthy();
  fireEvent.click(screen.getByLabelText("Generate new IDs"));
  expect(screen.getByText(COMPACT_UUID).textContent).not.toBe(compact);
});
