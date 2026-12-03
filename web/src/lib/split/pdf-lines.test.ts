import { describe, expect, it } from "vitest";
import { itemsToLines } from "./pdf-lines";
import { splitQuestions } from "./splitter";

const t = (str: string, x: number, y: number, width = 10) => ({ str, x, y, width });

describe("itemsToLines(PDFの細かい文字片をつなぐ)", () => {
  it("「J2Kad20」「D」「「題名」」のように分かれた片を、空白なしでつなぐ", () => {
    const lines = itemsToLines([
      t("●", 43, 750, 12), t(" ", 55, 750, 6), t("J2Kad20", 61, 750, 47), t("D", 107, 750, 9),
      t("「スタックオーバーフロー！」", 115, 750, 157),
    ]);
    expect(lines).toEqual(["● J2Kad20D「スタックオーバーフロー！」"]);
  });

  it("y座標の近い片は同じ行、上から順に並べる", () => {
    const lines = itemsToLines([t("下", 10, 100), t("上", 10, 200), t("右", 20, 200)]);
    expect(lines).toEqual(["上右", "下"]);
  });

  it("隙間が大きい(表の列区切り)ときだけ空白を補う", () => {
    expect(itemsToLines([t("メソッド", 108, 626, 37), t("仕様", 352, 626, 19)])).toEqual(["メソッド 仕様"]);
  });

  it("片が分かれていても、英数字IDの設問として分割できる(実PDFの形)", () => {
    const items = [
      t("J2Kad20", 43, 785, 58), t("「メモリ管理」", 101, 785, 267), t("課題", 497, 785, 28), t("－①", 525, 785, 28),
      t("●", 43, 750, 12), t(" ", 55, 750, 6), t("J2Kad20", 61, 750, 47), t("D", 107, 750, 9), t("「スタック」", 115, 750, 100),
      t("①", 43, 685, 11), t(" ", 53, 685, 11), t("overflowを作れ", 65, 685, 100),
      t("②", 43, 670, 11), t(" ", 53, 670, 11), t("mainで捕まえよ", 65, 670, 100),
      t("J2Kad20", 43, 600, 58), t("「メモリ管理」", 101, 600, 267), t("課題", 497, 600, 28), t("－②", 525, 600, 28),
      t("●", 43, 570, 12), t(" ", 55, 570, 6), t("J2Kad20", 61, 570, 47), t("C1", 107, 570, 14), t("「アウト」", 121, 570, 80),
      t("①", 43, 540, 11), t(" ", 53, 540, 11), t("配列を作れ", 65, 540, 100),
    ];
    const r = splitQuestions(itemsToLines(items));
    expect(r.family).toBe("ID「");
    expect(r.questions.map((q) => q.label)).toEqual(["J2Kad20D「スタック」", "J2Kad20C1「アウト」"]);
    expect(r.questions[0].body).toContain("② main");
  });
});
