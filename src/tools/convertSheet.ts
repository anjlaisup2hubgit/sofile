import * as XLSX from 'xlsx';

// Converts between spreadsheet files: Excel (.xlsx/.xls), CSV and JSON.
// Only the first sheet of an Excel file is used for CSV and JSON.
export async function convertSheet(file: File, to: 'xlsx' | 'csv' | 'json'): Promise<Blob> {
  const book = file.name.toLowerCase().endsWith('.json')
    ? jsonToBook(await file.text())
    : XLSX.read(await file.arrayBuffer());
  const firstSheet = book.Sheets[book.SheetNames[0]];

  if (to === 'csv') return new Blob([XLSX.utils.sheet_to_csv(firstSheet)], { type: 'text/csv' });
  if (to === 'json') {
    const rows = XLSX.utils.sheet_to_json(firstSheet);
    return new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' });
  }
  const bytes = XLSX.write(book, { type: 'array', bookType: 'xlsx' });
  return new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

// A JSON file must be a list of objects, like [{"name": "A", "age": 3}].
function jsonToBook(text: string): XLSX.WorkBook {
  const rows = JSON.parse(text);
  if (!Array.isArray(rows)) throw new Error('The JSON file must contain a list of rows.');
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(rows), 'Sheet1');
  return book;
}
