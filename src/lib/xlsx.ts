// Rows → .xlsx bytes, with no dependency. No "server-only" (it throws under plain Node), so `npm test` can load
// this file; node:zlib keeps it out of the browser anyway.
// shortcut: no styles/shared strings/column widths, add only if the office asks
import { crc32, deflateRawSync } from "node:zlib";

export const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

type Cell = string | number | null | undefined;

const esc = (s: unknown) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
const cell = (v: Cell) =>
  typeof v === "number" ? `<c><v>${v}</v></c>` : `<c t="inlineStr"><is><t xml:space="preserve">${esc(v ?? "")}</t></is></c>`;
const sheetXml = (rows: readonly (readonly Cell[])[]) =>
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows
    .map((r) => `<row>${r.map(cell).join("")}</row>`)
    .join("")}</sheetData></worksheet>`;

const PARTS = (sheet: string, sheetName: string): [string, string][] => [
  ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`],
  ["_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
  ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${esc(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
  ["xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`],
  ["xl/worksheets/sheet1.xml", sheet],
];

/** rows → .xlsx bytes: a deflate zip of five SpreadsheetML parts; no styles, strings inline, numbers as numbers. */
export function xlsx(rows: readonly (readonly Cell[])[], sheetName = "Ажлын явц"): Buffer {
  const local: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  const u16 = (n: number) => {
    const b = Buffer.alloc(2);
    b.writeUInt16LE(n);
    return b;
  };
  const u32 = (n: number) => {
    const b = Buffer.alloc(4);
    b.writeUInt32LE(n);
    return b;
  };
  for (const [name, xml] of PARTS(sheetXml(rows), sheetName)) {
    const data = Buffer.from(xml, "utf8");
    const zipped = deflateRawSync(data);
    const n = Buffer.from(name, "utf8");
    // version 20, flags 0x800 (UTF-8 names), deflate, time/date 0, crc, sizes, name length
    const meta = Buffer.concat([u16(20), u16(0x800), u16(8), u32(0), u32(crc32(data)), u32(zipped.length), u32(data.length), u16(n.length)]);
    local.push(Buffer.concat([u32(0x04034b50), meta, u16(0), n, zipped]));
    // central header: version made by, then the same fields, extra/comment/disk/attrs 0, local header offset
    central.push(Buffer.concat([u32(0x02014b50), u16(20), meta, u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset), n]));
    offset += local.at(-1)!.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.concat([u32(0x06054b50), u16(0), u16(0), u16(central.length), u16(central.length), u32(cd.length), u32(offset), u16(0)]);
  return Buffer.concat([...local, cd, end]);
}
