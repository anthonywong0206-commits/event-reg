# 更新：多日子／多時段及子活動彈性截止報名

以 `event-reg-main-clear-registration-list-confirmed.zip` 為基礎更新。

## 後台設定

進入一般多時段活動或子活動模式，勾選「啟用彈性截止報名」，可以：

- 全部時段批量套用：活動開始前 1 日、12 小時、6 小時、自訂提前小時，或沿用統一截止。
- 普通多時段：按活動日期套用同一套規則或為該日直接輸入指定截止日期時間。
- 子活動：按單一子活動、單一日期批量套用；亦可分別指定日期時間。
- 每個時段可獨立覆蓋截止規則，並輸入確切的截止日期及時間。

自訂提前時間以小時計，支援 0.25 小時（15 分鐘）等小數。所有時間按香港時間顯示／輸入。

## 前台及伺服器

- 各時段顯示自己的截止時間；截止時段不再提供報名選項。
- 活動詳情列出各時段截止時間。
- 後端 SQL RPC 會重新核對每個已選時段（子活動一次揀多項時逐一核對），不能靠繞過前端報名。
- 未啟用時沿用單一截止時間，不變更一般活動、外部連結、邀請碼、名額、候補、Excel、QR、Telegram 和清除名單流程。
- `flexible_default_deadline` 用來保存後台原本輸入的統一截止；既有資料庫 `valid_registration_deadline` 約束要求活動層截止不遲於最早開始時間，因此內部 `registration_deadline` 必要時會取兩者較早值，時段的獨立截止仍獨立生效。

## 資料庫

正式 Supabase 專案 `jciqwdzuptvmwdmmqdaj` 已成功套用欄位及 RPC 更新，**不必再手動執行 SQL**。

對另一個未更新的環境，請先套用根目錄 `202612140001_flexible_session_registration_deadlines.sql`，然後部署網站程式。

新增 `events.flexible_deadline_enabled`、`events.flexible_default_deadline`，以及兩類時段的 `registration_cutoff_at`、`deadline_rule`、`deadline_offset_hours`。

## 檢查紀錄

- 已完成所有改動 TS/TSX 檔案的 TypeScript 語法轉譯檢查。
- 資料庫回滾測試：普通多時段、子活動獨立儲存 RPC 均成功。
- 資料庫回滾測試：兩種模式個別截止已過均回傳 `REGISTRATION_CLOSED`。
- 所有回滾測試均無留下測試報名，舊活動目前全部保持 `flexible_deadline_enabled=false`。
- 由於執行環境缺少完整 npm dependencies（離線快取亦缺少 zod），**未能完成完整 npm run build**。
