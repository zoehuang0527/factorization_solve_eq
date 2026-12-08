# 數學練習室

國中二年級數學練習平台，主題為用因式分解解一元二次方程式。共有 12 題，涵蓋公因式、平方差、完全平方、移項與十字交乘。闖關地圖分成三關，答對會點亮題目格。每關最後一題依序練習整理方程式、因式分解與求解。每題提供提示、即時對答案與解題過程，使用提示與重試都不扣分。

## 本機預覽

在專案目錄啟動靜態伺服器。

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

開啟 [本機練習平台](http://127.0.0.1:8000)。本機預覽使用瀏覽器儲存答對進度。

## 部署至 Firebase

1. 在 [Firebase Console](https://console.firebase.google.com/) 使用本專案關聯的 `factorization-practice-zoe`，或選擇另一個專用專案並建立 Web 應用程式。
2. 部署設定會啟用匿名登入，並在新專案將預設的 **Cloud Firestore** 資料庫建立於台灣區域。
3. 安裝 Firebase CLI 並完成登入後，將指令中的 `YOUR_PROJECT_ID` 改為你的專案 ID。

```sh
firebase login
firebase deploy --only hosting,firestore:rules,auth --project YOUR_PROJECT_ID
```

Firebase Hosting 會透過保留路徑 `/__/firebase/init.json` 提供網頁設定。正式站使用匿名登入，並將已答對的題號儲存在該匿名使用者的 Firestore 文件。安全規則只允許此使用者讀寫自己的進度。匿名身分依附瀏覽器的登入狀態，換裝置、換瀏覽器或清除網站資料後會建立新身分。

新增題目時請一起更新 `public/questions.mjs` 和 `firestore.rules` 中允許的題號清單與題數上限。

參考 [Firebase Hosting 網頁設定](https://firebase.google.com/docs/hosting/reserved-urls)與[匿名登入](https://firebase.google.com/docs/auth/web/anonymous-auth)。
