// biome-ignore-all lint/suspicious/noArrayIndexKey: read-only cells are identified by their position and can have duplicate values.
import type { MarkdownTable } from "@/lib/csv-to-markdown";

export const TablePreview = ({ table }: { table?: MarkdownTable }) => {
  if (!table?.markdown) {
    return (
      <p className="text-muted-foreground">Enter CSV to preview the table.</p>
    );
  }
  const { headers, preview, rowCount, columnCount } = table;
  return (
    <>
      <div className="max-h-96 overflow-auto border">
        <table
          aria-label="Table preview"
          className="w-full whitespace-pre-wrap text-left text-xs"
        >
          <thead className="sticky top-0 bg-muted">
            <tr>
              {headers.map((label, index) => (
                <th
                  className="border-r px-3 py-2 font-medium last:border-0"
                  key={index}
                  scope="col"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {preview.map((row, index) => (
              <tr className="border-t even:bg-muted/30" key={index}>
                {row.map((value, column) => (
                  <td
                    className="border-r px-3 py-2 align-top last:border-0"
                    key={column}
                  >
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(preview.length < rowCount || headers.length < columnCount) && (
        <p className="mt-2 text-muted-foreground">
          Showing the first {preview.length} rows and {headers.length} columns.
          Copy or download for the full table.
        </p>
      )}
    </>
  );
};
