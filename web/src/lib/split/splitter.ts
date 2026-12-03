// 設問分割(ルールベース)。入力は「行」の配列。DOM/Node非依存の純粋関数。
// prototype/splitter.py の移植。ルールで足りない場合は呼び出し側がAIに回す(confidence参照)。

const CIRCLED = "①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳";

export type Family = "問N" | "課題N" | "ID「" | "丸数字" | "●" | "QN" | "(N)" | "N.";

// ID「: 数字を含む英数字のID(J2Kad20D, C1, JKad24D1 など)の直後に「題名」。
// 「・WIN「勝ち」」のような、数字のない単語+「」(箇条書きの引用)は設問にしない。先頭の記号は ● のみ許可
const ID_HEAD = /^\s*●?\s*(?=[A-Za-z0-9]*\d)[A-Za-z][A-Za-z0-9]*\s*「/;

// 優先順位つき(同数のときは前にあるものを採用)
const FAMILIES: [Family, RegExp][] = [
  ["問N", /^\s*(大?問)\s*(\d+)/],
  ["課題N", new RegExp(`^\\s*課題\\s*[-－ー‐]?\\s*(\\d+|[${CIRCLED}])`)],
  // 「②まで作成したときの画面」などの説明文は設問ではない
  // 「● J2Kad20D「スタックオーバーフロー！」」のように、英数字のID+「題名」で始まる設問(D, C1, A2, S, X など)。
  // 中の①②は、その設問の手順なので、設問の区切りにはしない(丸数字より優先)
  ["ID「", ID_HEAD],
  ["丸数字", new RegExp(`^\\s*[${CIRCLED}](?!\\s*(まで|の画面|から))`)],
  ["●", /^\s*●\s*\S/],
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
    // 「J2Kad20「…」 課題－①」のような見出し行は、設問ではなく親(見出し)
    idx: norm.flatMap((l, i) => (rx.test(l) && !(name === "ID「" && PARENT.test(l.trim())) ? [i] : [])),
  }));

  const usable = hits.filter((h) => h.idx.length >= 2);
  const plausible = usable.filter((h) => h.idx.length <= MAX_PLAUSIBLE_HITS);
  const pool = plausible.length ? plausible : usable;
  // 最多ヒットの型。同数なら FAMILIES の順で先に来るものが勝つ(sortは安定)
  // ID「 は階層の上位(中の①②より大きな単位)なので、2件以上あれば件数に関係なく優先する
  const idFamily = pool.find((h) => h.name === "ID「");
  const best = idFamily ?? [...pool].sort((a, b) => b.idx.length - a.idx.length)[0];

  if (!best) {
    return {
      family: "none",
      questions: [{ label: "全体", body: lines.join("\n").trim() }],
      confident: false,
      reason: "設問番号が見つからない",
    };
  }

  const parents = lines.flatMap((l, i) => (PARENT.test(l.trim()) ? [i] : []));
  const useParents = parents.length >= 2;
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
    const pl = best.name === "ID「" ? "" : parentLabel(start); // IDは単独で一意なので親は付けない
    const head = lines[start].trim();
    const idLabel = best.name === "ID「" ? head.replace(/^●\s*/, "").match(/^[A-Za-z][A-Za-z0-9]*\s*「[^」]*」?/)?.[0].replace(/\s+/g, "") : undefined;
    return {
      label: idLabel ?? `${pl ? pl + " " : ""}${head.slice(0, 12)}`,
      body: lines.slice(start, end).join("\n").trim(),
    };
  });

  return { family: best.name, questions, confident: true, reason: "ok" };
}
