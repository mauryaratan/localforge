"use client";

import {
  Download01Icon,
  FileEditIcon,
  FileUploadIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type ChangeEvent, useRef, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { ExampleButton } from "@/components/example-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useCopiedState } from "@/hooks/use-copied-state";
import { delimiterOptions, exampleCsv } from "@/lib/json-csv";
import { TablePreview } from "./table-preview";
import { useMarkdownTable } from "./use-markdown-table";

const delimiters = [
  { value: "auto", label: "Auto-detect" },
  ...delimiterOptions,
];
const fileExtension = /\.[^.]+$/;

const CsvToMarkdownPage = () => {
  const picker = useRef<HTMLInputElement>(null);
  const readVersion = useRef(0);
  const [input, setInput] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState("");
  const [delimiter, setDelimiter] = useState("auto");
  const [hasHeader, setHasHeader] = useState(true);
  const result = useMarkdownTable({ input, delimiter, hasHeader });
  const table = fileError ? undefined : result?.table;
  const markdown = table?.markdown ?? "";
  const { copied, handleCopy } = useCopiedState();

  const handleInput = (text: string, name = "") => {
    readVersion.current++;
    setInput(text);
    setFileName(name);
    setFileError("");
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    const version = ++readVersion.current;
    if (file.size > 10 * 1024 * 1024) {
      setFileError("Choose a CSV file up to 10 MB.");
      return;
    }
    try {
      const bytes = await file.arrayBuffer();
      if (readVersion.current !== version) {
        return;
      }
      const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      if (!text.trim() || text.includes("\0")) {
        setFileError("Choose a non-empty UTF-8 CSV file.");
        return;
      }
      handleInput(text, file.name);
    } catch {
      if (readVersion.current === version) {
        setFileError(
          "Could not read this file. Save it as UTF-8 CSV and try again."
        );
      }
    }
  };

  const handleExample = (csv: string) => {
    setDelimiter("auto");
    setHasHeader(true);
    handleInput(csv);
  };

  const handleDownload = () => {
    const url = URL.createObjectURL(
      new Blob([markdown], { type: "text/markdown;charset=utf-8" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileName.replace(fileExtension, "") || "table"}.md`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <div className="flex min-w-0 max-w-4xl flex-1 flex-col gap-6">
        <div>
          <h1 className="font-medium text-lg">CSV to Markdown</h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Paste CSV or open a UTF-8 file up to 10 MB. Your data stays in this
            tab.
          </p>
        </div>

        <Card>
          <CardHeader className="border-b">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>CSV input</CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  className="cursor-pointer"
                  disabled={!(input || fileError)}
                  onClick={() => handleInput("")}
                  size="sm"
                  variant="ghost"
                >
                  Clear
                </Button>
                <input
                  accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values"
                  aria-label="CSV file"
                  hidden
                  onChange={handleFile}
                  ref={picker}
                  type="file"
                />
                <Button
                  className="cursor-pointer"
                  onClick={() => picker.current?.click()}
                  size="sm"
                  variant="outline"
                >
                  <HugeiconsIcon icon={FileUploadIcon} />
                  Open file
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {fileName && (
              <p className="truncate text-muted-foreground">{fileName}</p>
            )}
            <Textarea
              aria-describedby={result?.error ? "csv-error" : undefined}
              aria-invalid={!!result?.error}
              aria-label="CSV input"
              className="field-sizing-fixed h-44 resize-y font-mono text-sm md:text-sm"
              onChange={(event) => handleInput(event.target.value)}
              placeholder={
                "Name,Role,City\nMaya,Designer,London\nAri,Developer,Tokyo"
              }
              spellCheck={false}
              value={input}
              wrap="off"
            />
            {(fileError || result?.error) && (
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-destructive" id="csv-error" role="alert">
                  {fileError || result?.error}
                </p>
                {fileError && input && (
                  <Button
                    onClick={() => setFileError("")}
                    size="sm"
                    variant="outline"
                  >
                    Keep current input
                  </Button>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="flex items-center gap-2">
                <FieldLabel htmlFor="delimiter">Delimiter</FieldLabel>
                <Select
                  items={delimiters}
                  onValueChange={(value) => value && setDelimiter(value)}
                  value={delimiter}
                >
                  <SelectTrigger className="w-36 cursor-pointer" id="delimiter">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {delimiters.map(({ value, label }) => (
                      <SelectItem
                        className="cursor-pointer"
                        key={value}
                        value={value}
                      >
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={hasHeader}
                  className="cursor-pointer"
                  id="header"
                  onCheckedChange={setHasHeader}
                />
                <FieldLabel className="cursor-pointer" htmlFor="header">
                  First row is a header
                </FieldLabel>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <Tabs className="gap-4" defaultValue="markdown">
            <CardHeader className="border-b">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <TabsList aria-label="Output format" variant="line">
                  <TabsTrigger value="markdown">Markdown</TabsTrigger>
                  <TabsTrigger value="preview">Preview</TabsTrigger>
                </TabsList>
                <div className="flex items-center gap-2">
                  <Button
                    aria-label="Download Markdown"
                    className="cursor-pointer"
                    disabled={!markdown}
                    onClick={handleDownload}
                    size="sm"
                    variant="outline"
                  >
                    <HugeiconsIcon icon={Download01Icon} />
                    .md
                  </Button>
                  <CopyButton
                    copied={copied.markdown}
                    disabled={!markdown}
                    label="Copy Markdown"
                    onCopy={() => handleCopy(markdown, "markdown")}
                    size="icon-sm"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <TabsContent value="markdown">
                <Textarea
                  aria-label="Markdown output"
                  className="field-sizing-fixed h-52 resize-y bg-muted/30 font-mono text-sm md:text-sm"
                  placeholder="Your Markdown table will appear here."
                  readOnly
                  spellCheck={false}
                  value={markdown}
                  wrap="off"
                />
              </TabsContent>
              <TabsContent value="preview">
                {table && <TablePreview table={table} />}
              </TabsContent>
              <div aria-live="polite" className="text-muted-foreground">
                {!result && <p className="mt-3">Converting…</p>}
                {table?.markdown && (
                  <p className="mt-3">
                    {table.rowCount.toLocaleString()} data{" "}
                    {table.rowCount === 1 ? "row" : "rows"} ·{" "}
                    {table.columnCount.toLocaleString()}{" "}
                    {table.columnCount === 1 ? "column" : "columns"}
                  </p>
                )}
              </div>
            </CardContent>
          </Tabs>
        </Card>
      </div>
      <aside className="shrink-0 lg:w-64">
        <Card>
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2">
              <HugeiconsIcon icon={FileEditIcon} size={14} />
              CSV examples
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <ExampleButton
              label="Contacts"
              onClick={() => handleExample(exampleCsv.simple)}
            />
            <ExampleButton
              label="Quoted and multiline fields"
              onClick={() => handleExample(exampleCsv.quoted)}
            />
            <ExampleButton
              label="Semicolon delimiter"
              onClick={() => handleExample(exampleCsv.semicolon)}
            />
          </CardContent>
        </Card>
      </aside>
    </div>
  );
};

export default CsvToMarkdownPage;
