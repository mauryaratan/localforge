import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { useStoredInput } from "@/hooks/use-stored-input";
import { flushScheduledStorageWrites } from "@/lib/utils";

const Draft = () => {
  const [text, setText] = useStoredInput("draft");
  return (
    <button onClick={() => setText("edited")} type="button">
      {text || "empty"}
    </button>
  );
};

afterEach(() => {
  cleanup();
  flushScheduledStorageWrites();
  vi.unstubAllGlobals();
});

it("restores saved input after hydration without replacing the server markup", () => {
  vi.stubGlobal("localStorage", { getItem: () => "saved" });
  const container = document.createElement("div");
  container.innerHTML = renderToString(<Draft />);
  const original = container.firstChild;
  expect(original?.textContent).toBe("empty");
  render(<Draft />, { container, hydrate: true });
  expect(container.firstChild).toBe(original);
  expect(original?.textContent).toBe("saved");
});

it("keeps inputs editable when storage is unavailable", () => {
  vi.stubGlobal("localStorage", undefined);
  render(<Draft />);
  fireEvent.click(screen.getByText("empty"));
  expect(screen.getByText("edited")).toBeTruthy();
});
