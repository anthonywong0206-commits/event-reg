# 活動名單：一鍵清除報名資料

以「子活動撞期豁免／Telegram／個別名單修正」完整網站版本為基礎更新。

## 使用方法

1. 管理員登入，進入指定活動的「參加者名單」。
2. 點擊「清除本活動名單」。
3. 輸入清除密碼（預設為管理員指定的 1234），按「下一步」。
4. 完成第一次確認。
5. 完成第二次（最後）確認，後端才真正清除資料。

## 清除範圍

- **只會刪除當前活動**的全部 `registrations`：已確認、候補、已取消，以及所有子活動的報名。
- 報名資料中的出席／QR／電郵狀態會隨紀錄一併刪除；與這些報名關聯的 Telegram queue row 由既有外鍵 ON DELETE CASCADE 自動清除。
- 資料庫既有 confirmed-count trigger 會調整活動和每個時段的確認人數，釋出名額。
- 不會刪除活動、子活動、時段、自訂報名欄位設定或其他活動的資料。
- 刪除不可還原，建議管理員操作前先匯出 Excel 作備份。

## 安全性

- 只有通過 `assertAdminForApi()` 驗證的管理員可以存取此 API。
- 密碼只在伺服器驗證（預設碼的 SHA-256 比對），不寫入瀏覽器程式碼；可選用伺服器環境變數 `REGISTRATION_CLEAR_CODE` 覆寫預設碼。
- 伺服器同時驗證兩個確認值，未通過驗證不會執行刪除。
- 單一 Supabase DELETE statement 按 `event_id` 限制範圍，資料庫出錯時會回傳錯誤。

## 檔案

- 新增 `components/clear-event-registrations.tsx`
- 新增 `app/api/admin/events/[id]/registrations/clear/route.ts`
- 更新 `components/admin-registration-manager.tsx`
- 更新 `app/globals.css`

## 資料庫

無需 migration；沿用既有 trigger 及 Telegram queue 外鍵。

## 檢查

以上三個 TypeScript/TSX 相關檔案已執行 targeted TypeScript syntax transpilation。由於本環境未具備完整 node_modules，未完成 Next.js 完整 build／端對端測試，部署後應先以測試活動核實操作流程。
