// Supabase のエラーメッセージ(英語)を、利用者向けの日本語にする
export function authErrorMessage(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "メールアドレスまたはパスワードが違います。";
  if (m.includes("email not confirmed")) return "メールアドレスの確認が済んでいません。届いた確認メールのリンクを開いてください。";
  if (m.includes("already registered") || m.includes("already been registered")) return "このメールアドレスはすでに登録されています。ログインしてください。";
  if (m.includes("password") && (m.includes("at least") || m.includes("weak") || m.includes("short"))) return "パスワードは8文字以上にしてください。";
  if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes")) return "短時間に操作が続いたため、一時的に制限されています。しばらく待ってからもう一度お試しください。";
  if (m.includes("invalid") && m.includes("email")) return "メールアドレスの形式が正しくありません。";
  if (m.includes("same password") || m.includes("different from the old")) return "今のパスワードとは別のパスワードにしてください。";
  if (m.includes("expired") || m.includes("invalid") && m.includes("token")) return "リンクの有効期限が切れています。もう一度、最初からやり直してください。";
  if (m.includes("network") || m.includes("fetch")) return "通信に失敗しました。接続を確認して、もう一度お試しください。";
  return "うまくいきませんでした。もう一度お試しください。";
}

export type FieldErrors = Record<string, string>;
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
