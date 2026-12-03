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
});
