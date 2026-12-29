// A spreadsheet runs a cell starting like a formula: buyers' names and notes
// are neutralised.
function cell(value: unknown): string {
  if (typeof value === "number") return String(value)
  let text = value === null || value === undefined ? "" : String(value)
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\r\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** UTF-8 with its mark, so that spreadsheets read accents. */
export const toCsv = (header: string[], rows: unknown[][]) =>
  "\uFEFF" + [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n"
