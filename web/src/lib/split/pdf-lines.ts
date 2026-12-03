// PDFのテキスト片(位置つき)を「行」にまとめる純粋関数。
export interface PdfTextItem {
  str: string;
  x: number;
  y: number;
  width: number;
}

/**
 * y座標が近い片を同じ行とし、x順につなぐ。
 * 片は「J2Kad20」「D」「「題名」」のように細かく分かれることが多いので、
 * 隣り合う片の隙間が小さいときは、空白を入れずにそのままつなぐ(空白は片自体に含まれている)。
 */
export function itemsToLines(items: PdfTextItem[]): string[] {
  const rows: { y: number; items: PdfTextItem[] }[] = [];
  for (const it of items) {
    if (!it.str) continue;
    const row = rows.find((r) => Math.abs(r.y - it.y) < 3);
    if (row) row.items.push(it);
    else rows.push({ y: it.y, items: [it] });
  }
  rows.sort((a, b) => b.y - a.y);
  return rows.map((r) => {
    const sorted = r.items.sort((a, b) => a.x - b.x);
    let line = "";
    let prevEnd = 0;
    sorted.forEach((it, i) => {
      // 隙間が大きく、前後どちらにも空白が無いときだけ空白を補う(表の列区切りなど)
      if (i > 0 && it.x - prevEnd > 4 && !/\s$/.test(line) && !/^\s/.test(it.str)) line += " ";
      line += it.str;
      prevEnd = it.x + it.width;
    });
    return line;
  });
}
