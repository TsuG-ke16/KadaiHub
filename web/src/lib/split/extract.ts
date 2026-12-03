"use client";
import { itemsToLines } from "./pdf-lines";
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
    const items = content.items.flatMap((it) =>
      "str" in it && it.str ? [{ str: it.str, x: it.transform[4], y: it.transform[5], width: it.width }] : [],
    );
    out.push(...itemsToLines(items));
  }
  return out;
}
