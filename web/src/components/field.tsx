// 常時表示のラベル付き入力欄。エラーはその欄の下に日本語で出す
import { useId } from "react";

export default function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => React.ReactNode }) {
  const id = useId();
  const msgId = `${id}-msg`;
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      {children({ id, "aria-invalid": !!error, "aria-describedby": error || hint ? msgId : undefined })}
      {error ? <p id={msgId} className="mt-1 text-xs text-red-700">{error}</p> : hint ? <p id={msgId} className="hint">{hint}</p> : null}
    </div>
  );
}
