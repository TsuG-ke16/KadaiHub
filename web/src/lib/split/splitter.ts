// 設問分割(ルールベース)。入力は「行」の配列。DOM/Node非依存の純粋関数。
// prototype/splitter.py の移植。ルールで足りない場合は呼び出し側がAIに回す(confidence参照)。

const CIRCLED = "①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳";

export type Family = "問N" | "課題N" | "丸数字" | "●" | "ID「" | "QN" | "(N)" | "N.";

// 優先順位つき(同数のときは前にあるものを採用)
const FAMILIES: [Family, RegExp][] = [
  ["問N", /^\s*(大?問)\s*(\d+)/],
  ["課題N", new RegExp(`^\\s*課題\\s*[-－ー‐]?\\s*(\\d+|[${CIRCLED}])`)],
  // 「②まで作成したときの画面」などの説明文は設問ではない
  ["丸数字", new RegExp(`^\\s*[${CIRCLED}](?!\\s*(まで|の画面|から))`)],
  ["●", /^\s*●\s*\S/],
  ["ID「", /^\s*[A-Za-z]+\d+[A-Za-z]\d*\s*「/],
  ["QN", /^\s*Q\.?\s*(\d+)/i],
  ["(N)", /^\s*[(（](\d+)[)）]/],
  ["N.", /^\s*\d+\s*[.．、]\s*\S/],
];

// 親(見出し)レベル: 「J2Kad05「…」 課題－①」
const PARENT = new RegExp(`課題\\s*[-－ー‐]\\s*([${CIRCLED}]|\\d+)\\s*$`);

const MAX_PLAUSIBLE_HITS = 60; // これ以上当たる型はコード行などのノイズとみなす

export interface Question {
  label: string;
  body: string;
}

export interface SplitResult {
  family: Family | "none";
  questions: Question[];
  /** false のときはAI(またはユーザーの手修正)に回すべき */
  confident: boolean;
  reason: string;
}

export function splitQuestions(rawLines: string[]): SplitResult {
  const lines = rawLines.map((l) => l.replace(/\r$/, ""));
  // 判定用の行: 全角数字(１２３)だけ半角にする(NFKCは①を1にしてしまうので使わない)
  const norm = lines.map((l) => l.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)));
  const hits = FAMILIES.map(([name, rx]) => ({
    name,
    idx: norm.flatMap((l, i) => (rx.test(l) ? [i] : [])),
  }));

  const usable = hits.filter((h) => h.idx.length >= 2);
  const plausible = usable.filter((h) => h.idx.length <= MAX_PLAUSIBLE_HITS);
  const pool = plausible.length ? plausible : usable;
  // 最多ヒットの型。同数なら FAMILIES の順で先に来るものが勝つ(sortは安定)
  const best = [...pool].sort((a, b) => b.idx.length - a.idx.length)[0];

  if (!best) {
    return {
      family: "none",
      questions: [{ label: "全体", body: lines.join("\n").trim() }],
      confident: false,
      reason: "設問番号が見つからない",
    };
  }

  const parents = lines.flatMap((l, i) => (PARENT.test(l.trim()) ? [i] : []));
  const useParents = best.name === "丸数字" && parents.length >= 2;
  const parentLabel = (i: number) => {
    if (!useParents) return "";
    const p = [...parents].reverse().find((x) => x <= i);
    return p === undefined ? "" : (lines[p].trim().match(PARENT)?.[0] ?? "").replace(/\s/g, "");
  };

  const questions = best.idx.map((start, k) => {
    let end = best.idx[k + 1] ?? lines.length;
    if (useParents) {
      const nextParent = parents.find((p) => p > start);
      if (nextParent !== undefined) end = Math.min(end, nextParent);
    }
    const pl = parentLabel(start);
    return {
      label: `${pl ? pl + " " : ""}${lines[start].trim().slice(0, 12)}`,
      body: lines.slice(start, end).join("\n").trim(),
    };
  });

  return { family: best.name, questions, confident: true, reason: "ok" };
}
