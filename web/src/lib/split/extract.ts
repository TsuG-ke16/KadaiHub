"use client";
// ブラウザ上で PDF / Word から「行」を取り出す。ファイルはアップロード前にここで解析する。

export async function extractLines(file: File): Promise<string[]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".docx")) return docxLines(await file.arrayBuffer());
  if (name.endsWith(".pdf")) return pdfLines(await file.arrayBuffer());
  throw new Error("PDF または Word(.docx) を選んでください");
}

async function docxLines(buf: ArrayBuffer): Promise<string[]> {
  const mammoth = await import("mammoth");
  const { value } = await mammoth.extractRawText({ arrayBuffer: buf });
  return value.split("\n");
}

async function pdfLines(buf: ArrayBuffer): Promise<string[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const pdf = await pdfjs.getDocument({ data: buf }).promise;
  const out: string[] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const content = await (await pdf.getPage(p)).getTextContent();
    // y座標(近いものは同じ行)でグループ化し、x順に並べて1行にする
    const rows: { y: number; items: { x: number; s: string }[] }[] = [];
    for (const it of content.items) {
      if (!("str" in it) || !it.str) continue;
      const [, , , , x, y] = it.transform as number[];
      const row = rows.find((r) => Math.abs(r.y - y) < 3);
      if (row) row.items.push({ x, s: it.str });
      else rows.push({ y, items: [{ x, s: it.str }] });
    }
    rows.sort((a, b) => b.y - a.y);
    for (const r of rows) out.push(r.items.sort((a, b) => a.x - b.x).map((i) => i.s).join(" "));
  }
  return out;
}
