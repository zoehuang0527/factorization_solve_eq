# 數學練習室

國中二年級的因式分解練習。每輪 12 題，涵蓋公因式、平方差、完全平方、移項與十字交乘。聖誕彩帶分成三關，每條彩帶四顆星，答對一題就點亮一顆。第四題是分步頭目題。每題提供提示與詳解，提示與重試都不扣分。

開啟新的練習頁或按「再玩一輪」會更換題目。重新整理同一分頁會保留本輪的題目、星星，以及所在的頭目題步驟。已通過的關卡會計入歷次通關紀錄。

## 本機預覽

在專案目錄啟動靜態伺服器。

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

開啟 [本機練習平台](http://127.0.0.1:8000)。本機預覽使用瀏覽器儲存本輪進度與歷次通關。

## 部署至 Firebase

1. 在 [Firebase Console](https://console.firebase.google.com/) 使用本專案關聯的 `factorization-practice-zoe`，或選擇另一個專用專案並建立 Web 應用程式。
2. 部署設定會啟用匿名登入，並在新專案將預設的 **Cloud Firestore** 資料庫建立於台灣區域。
3. 安裝 Firebase CLI 並完成登入後，將指令中的 `YOUR_PROJECT_ID` 改為你的專案 ID。

```sh
firebase login
firebase deploy --only hosting,firestore:rules,auth --project YOUR_PROJECT_ID
```

Firebase Hosting 會透過保留路徑 `/__/firebase/init.json` 提供網頁設定。正式站以 Firebase 匿名登入同步歷次通關紀錄。每輪取得的關卡記在使用者的 `roundResults` 子集合，安全規則只允許本人查詢與新增通關結果。原版題庫的答對紀錄會留在原本的使用者文件中，並顯示在「歷次通關」。匿名身分依附瀏覽器的登入狀態。

參考 [Firebase Hosting 網頁設定](https://firebase.google.com/docs/hosting/reserved-urls)與[匿名登入](https://firebase.google.com/docs/auth/web/anonymous-auth)。
