import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import CsvToMarkdownPage from "@/app/(tools)/csv-to-markdown/page";

afterEach(cleanup);

describe("CSV to Markdown page", () => {
  it("converts edits and clears stale output on invalid input", () => {
    render(<CsvToMarkdownPage />);
    const input = screen.getByLabelText("CSV input");
    const output =
      screen.getByLabelText<HTMLTextAreaElement>("Markdown output");
    fireEvent.change(input, { target: { value: "Name,City\nAri,Tokyo" } });
    expect(output.value).toBe(
      "| Name | City |\n| --- | --- |\n| Ari | Tokyo |"
    );
    fireEvent.click(screen.getByRole("switch"));
    expect(output.value).toContain("| Column 1 | Column 2 |");
    fireEvent.change(input, { target: { value: 'Name,City\nAri,"Tokyo' } });
    expect(screen.getByRole("alert").textContent).toContain("closing quote");
    expect(output.value).toBe("");
    expect(
      screen.getByLabelText<HTMLButtonElement>("Copy Markdown").disabled
    ).toBe(true);
  });

  it("opens a file as editable CSV and previews the table", async () => {
    render(<CsvToMarkdownPage />);
    const csv = 'Name;City\n"Ari, J.";Tokyo';
    const file = new File([csv], "contacts.csv", { type: "text/csv" });
    fireEvent.change(screen.getByLabelText("CSV file"), {
      target: { files: [file] },
    });
    await screen.findByText("contacts.csv");
    expect(screen.getByLabelText<HTMLTextAreaElement>("CSV input").value).toBe(
      csv
    );
    expect(
      screen.getByLabelText<HTMLTextAreaElement>("Markdown output").value
    ).toContain("| Ari, J. | Tokyo |");
    fireEvent.click(screen.getByRole("tab", { name: "Preview" }));
    expect(screen.getByRole("cell", { name: "Ari, J." })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("keeps the current input when a file cannot be decoded", async () => {
    render(<CsvToMarkdownPage />);
    const input = screen.getByLabelText<HTMLTextAreaElement>("CSV input");
    fireEvent.change(input, { target: { value: "id,name" } });
    const file = new File([new Uint8Array([0xff, 0xff])], "invalid.csv");
    fireEvent.change(screen.getByLabelText("CSV file"), {
      target: { files: [file] },
    });
    expect((await screen.findByRole("alert")).textContent).toContain("UTF-8");
    expect(input.value).toBe("id,name");
    const download =
      screen.getByLabelText<HTMLButtonElement>("Download Markdown");
    expect(download.disabled).toBe(true);
    expect(
      screen.getByLabelText<HTMLButtonElement>("Copy Markdown").disabled
    ).toBe(true);
    fireEvent.click(screen.getByText("Keep current input"));
    expect(download.disabled).toBe(false);
  });
});
