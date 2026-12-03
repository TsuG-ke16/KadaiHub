import { describe, expect, it } from "vitest";
import { splitQuestions } from "./splitter";

describe("splitQuestions", () => {
  it("問N形式を分割する", () => {
    const r = splitQuestions(["課題3", "問１：チーズを調べる", "条件あり", "問２：追加する", "問３：更新する"]);
    expect(r.family).toBe("問N");
    expect(r.questions.map((q) => q.label)).toEqual(["問１：チーズを調べる", "問２：追加する", "問３：更新する"]);
    expect(r.questions[0].body).toContain("条件あり");
    expect(r.confident).toBe(true);
  });

  it("丸数字で分割し、「②まで作成したときの画面」は設問にしない", () => {
    const r = splitQuestions([
      "① インスタンスを生成せよ。",
      "② クラスを継承せよ。",
      "②まで作成したときの画面",
      "出力例",
    ]);
    expect(r.questions).toHaveLength(2);
    expect(r.questions[1].body).toContain("②まで作成したときの画面");
  });

  it("「課題－①」の親子関係を保つ", () => {
    const r = splitQuestions([
      "J2Kad05「継承」 課題－①",
      "① Aを作れ",
      "② Bを作れ",
      "J2Kad05「継承」 課題－②",
      "① Cを作れ",
      "② Dを作れ",
    ]);
    expect(r.questions.map((q) => q.label)).toEqual([
      "課題－① ① Aを作れ",
      "課題－① ② Bを作れ",
      "課題－② ① Cを作れ",
      "課題－② ② Dを作れ",
    ]);
    // 親見出し行は直前の設問の本文に混ざらない
    expect(r.questions[1].body).toBe("② Bを作れ");
  });

  it("設問が見つからなければ全体を1設問にして confident=false", () => {
    const r = splitQuestions(["自由に感想を書いてください。"]);
    expect(r.family).toBe("none");
    expect(r.questions).toHaveLength(1);
    expect(r.confident).toBe(false);
  });

  it("(N) と N. の混在では多い方を採用", () => {
    const r = splitQuestions(["(1) a", "(2) b", "(3) c", "1. x"]);
    expect(r.family).toBe("(N)");
    expect(r.questions).toHaveLength(3);
  });

  it("英数字ID(D, C1, A2, S1, X…)の設問に分け、中の①②では分けない", () => {
    const r = splitQuestions([
      "J2Kad20「メモリ管理」 課題－①",
      "● J2Kad20D「スタックオーバーフロー！」（実践編P.79）",
      "① overflowメソッドを作れ",
      "② mainから呼べ",
      "課題完成時の画面",
      "J2Kad20「メモリ管理」 課題－②",
      "● J2Kad20C1「アウト・オブ・メモリ！！」",
      "① 配列を作れ",
      "J2Kad20「メモリ管理」 課題－⑤",
      "● J2Kad20B1「コレクションと拡張for文」",
      "① 表示せよ",
      "● J2Kad20B2「forEachメソッドとラムダ式」",
      "① 書き換えよ",
    ]);
    expect(r.family).toBe("ID「");
    expect(r.questions.map((q) => q.label)).toEqual([
      "J2Kad20D「スタックオーバーフロー！」",
      "J2Kad20C1「アウト・オブ・メモリ！！」",
      "J2Kad20B1「コレクションと拡張for文」",
      "J2Kad20B2「forEachメソッドとラムダ式」",
    ]);
    // ①②は設問の本文に残り、親の見出し行は混ざらない
    expect(r.questions[0].body).toContain("② mainから呼べ");
    expect(r.questions[0].body).not.toContain("課題－②");
    expect(r.questions[2].body).not.toContain("B2");
  });

  it("「・WIN「勝ち」」のような数字なしの箇条書きは設問にしない", () => {
    const r = splitQuestions([
      "● J2Kad12S1「じゃんけん（列挙型Resultの導入）」",
      "① 列挙型 Result を作れ",
      "・WIN「あなたの勝ちです！」",
      "・LOSE「あなたの負けです！」",
      "・DRAW「引き分けです！」",
      "● J2Kad12S2「じゃんけん（列挙型Handの導入）」",
      "① 列挙型 Hand を作れ",
    ]);
    expect(r.family).toBe("ID「");
    expect(r.questions.map((q) => q.label)).toEqual(["J2Kad12S1「じゃんけん（列挙型Resultの導入）」", "J2Kad12S2「じゃんけん（列挙型Handの導入）」"]);
    expect(r.questions[0].body).toContain("・DRAW「引き分けです！」");
  });
});
