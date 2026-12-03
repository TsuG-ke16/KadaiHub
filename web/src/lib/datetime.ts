// 日時の表示は、サーバー(UTC)でもブラウザでも、常に日本時間(JST)に固定する。
// 以前はサーバー側の表示がUTCのままで、期限が9時間ずれて見えていた。
const TZ = "Asia/Tokyo";

const full = new Intl.DateTimeFormat("ja-JP", { timeZone: TZ, year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
const short = new Intl.DateTimeFormat("ja-JP", { timeZone: TZ, month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });

/** 2026/12/3 18:00 */
export const formatDateTime = (iso: string) => full.format(new Date(iso));
/** 12/3 18:00 */
export const formatShort = (iso: string) => short.format(new Date(iso));

/** 日本時間の「いまの年-月-日T時:分」。datetime-local の初期値や比較に使う */
export function toJstInput(iso: string | null): string {
  if (!iso) return "";
  const p = Object.fromEntries(new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** datetime-local の値(日本時間として入力された)を、正しいUTCのISO文字列にする */
export const fromJstInput = (v: string) => new Date(`${v}:00+09:00`).toISOString();
