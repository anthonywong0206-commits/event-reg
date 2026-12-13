"use client";

import { useState, type FormEvent } from "react";
import { AlertTriangle, LoaderCircle, Trash2, X } from "lucide-react";

type Step = "closed" | "password" | "confirm-one" | "confirm-two";

export function ClearEventRegistrations({
  eventId,
  eventTitle,
  registrationCount,
  onCleared,
}: {
  eventId: string;
  eventTitle: string;
  registrationCount: number;
  onCleared: () => void;
}) {
  const [step, setStep] = useState<Step>("closed");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  function close() {
    if (pending) return;
    setStep("closed");
    setPassword("");
    setError("");
  }

  function checkPasswordForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!password.trim()) {
      setError("請輸入清除密碼。");
      return;
    }
    setStep("confirm-one");
  }

  async function performClear() {
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/events/${encodeURIComponent(eventId)}/registrations/clear`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, confirmFirst: true, confirmSecond: true }),
        cache: "no-store",
      });
      const result: { error?: string; ok?: boolean } = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) {
        throw new Error(result.error || "清除失敗，請稍後再試。");
      }
      setStep("closed");
      setPassword("");
      onCleared();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "清除失敗，請稍後再試。");
      // Do not let an incorrect password proceed directly to the final confirmation again.
      setStep("password");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="button button-danger button-small"
        onClick={() => { setError(""); setStep("password"); }}
        disabled={registrationCount === 0}
        title={registrationCount === 0 ? "目前沒有報名資料" : "清除本活動所有報名資料"}
      >
        <Trash2 />清除本活動名單
      </button>
      {step !== "closed" && (
        <div className="admin-modal-backdrop" role="presentation">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="clear-registrations-title"
            className="admin-registration-modal clear-registrations-modal"
          >
            <header>
              <div>
                <p>永久刪除報名資料</p>
                <h2 id="clear-registrations-title">清除本活動參加者名單</h2>
              </div>
              <button type="button" className="icon-button" onClick={close} disabled={pending} aria-label="關閉">
                <X />
              </button>
            </header>
            <div className="clear-registrations-warning">
              <AlertTriangle />
              <div>
                <strong>{eventTitle}</strong>
                <p>將永久刪除此活動所有 {registrationCount} 筆報名（包括已確認、候補及已取消紀錄，亦包括所有子活動）。操作無法復原；其他活動及活動設定不受影響。</p>
              </div>
            </div>
            {step === "password" && (
              <form onSubmit={checkPasswordForm}>
                <label className="field field-full">
                  <span>請輸入清除密碼</span>
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="off"
                    autoFocus
                    required
                    maxLength={128}
                  />
                </label>
                {error && <p className="clear-registrations-error" role="alert">{error}</p>}
                <footer className="admin-modal-actions">
                  <button type="button" className="button button-secondary" onClick={close}>取消</button>
                  <button type="submit" className="button button-danger">下一步：第一次確認</button>
                </footer>
              </form>
            )}
            {step === "confirm-one" && (
              <div>
                <p className="clear-registrations-confirm-text"><strong>第一次確認：</strong>你確定要清除以上活動的全部報名資料嗎？</p>
                <footer className="admin-modal-actions">
                  <button type="button" className="button button-secondary" onClick={close}>取消</button>
                  <button type="button" className="button button-danger" onClick={() => setStep("confirm-two")}>確認，繼續下一步</button>
                </footer>
              </div>
            )}
            {step === "confirm-two" && (
              <div>
                <p className="clear-registrations-confirm-text"><strong>第二次（最後）確認：</strong>此操作不可還原。請確認你已備份所需 Excel 名單，並確定刪除本活動全部報名資料。</p>
                <footer className="admin-modal-actions">
                  <button type="button" className="button button-secondary" onClick={close} disabled={pending}>取消</button>
                  <button type="button" className="button button-danger" onClick={() => void performClear()} disabled={pending}>
                    {pending ? <><LoaderCircle className="spin" />清除中…</> : <><Trash2 />第二次確認，永久清除</>}
                  </button>
                </footer>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
