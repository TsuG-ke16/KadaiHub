import { describe, expect, it } from "vitest";
import { formatDateTime, formatShort, fromJstInput, toJstInput } from "./datetime";

// サーバーのタイムゾーン(Vercelは UTC)に関係なく、常に日本時間で扱えること
describe("日本時間での日時の扱い", () => {
  it("日本時間18:00の入力は、UTC 09:00として保存される", () => {
    expect(fromJstInput("2026-12-03T18:00")).toBe("2026-12-03T09:00:00.000Z");
  });
  it("UTC 09:00 は、日本時間 18:00 と表示される(9時間ずれない)", () => {
    expect(formatDateTime("2026-12-03T09:00:00.000Z")).toContain("18:00");
    expect(formatShort("2026-12-03T09:00:00.000Z")).toBe("12/3 18:00");
  });
  it("日付をまたぐ場合も正しい(UTC 20:00 は日本時間の翌日 05:00)", () => {
    expect(formatShort("2026-12-03T20:00:00.000Z")).toBe("12/4 05:00");
  });
  it("入力欄の値→保存→入力欄の値、で元に戻る", () => {
    expect(toJstInput(fromJstInput("2026-12-03T23:30"))).toBe("2026-12-03T23:30");
    expect(toJstInput(null)).toBe("");
  });
});
