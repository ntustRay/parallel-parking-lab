# 慢慢停 · 停車與低速駕駛練習

坐進駕駛座，用三面後視鏡練習停車、S 彎往返與迴轉。

繁體中文、免帳號，支援鍵盤、滑鼠與觸控。預設第一人稱，也能切換斜俯視、正上方與跟車視角，觀察車身和路緣的距離。成績與操作偏好儲存在目前的瀏覽器。

**[開始練習](https://ntustray.github.io/parallel-parking-lab/)** · [版本下載與更新紀錄](https://github.com/ntustRay/parallel-parking-lab/releases) · [畫面圖庫](https://ntustray.github.io/parallel-parking-lab/screenshots/)

[![第一人稱練習畫面](docs/screenshots/02-driver.webp)](docs/screenshots/02-driver.webp)

[練習設定](docs/screenshots/setup.webp) · [跟車視角](docs/screenshots/chase.webp) · [手機操作](docs/screenshots/mobile-reverse.webp) · [Blender Cycles 車模渲染圖](assets/sedan-studio.webp)

## 選車與換場地

1. 進入車庫，從四門房車或小型掀背開始。點選其他車可預覽車身、尺寸和解鎖條件。
2. 自己通過一個新項目，就依序解鎖雙門跑車、旅行車、休旅車、廂型車、雙廂皮卡。練習和測驗都算。同一課程換場地、重複通過或觀看示範不會增加解鎖數。同一瀏覽器仍保有的舊通關紀錄會自動帶入。
3. 駕駛中按左上角的場地名稱。切換考試場地、市區或鄉村會保留位置和本次進度。選另一關會從該站起點重新計分。各站保留獨立的駕駛範圍。

[實作需求](docs/driving-grounds.md) · [場地與關卡](docs/screenshots/map.webp) · [首次通關](docs/screenshots/reward.webp)

## 練習項目

| 課程 | 練習內容 |
| --- | --- |
| 路邊停車 | 車尾對齊起步，斜退入格、回正直退，再反打微調 |
| 倒車入庫 | 定位、倒退轉入 90° 車格，再對齊格線直退 |
| S 彎前進／倒退 | 前進通過兩個彎，在末端停穩換 R，沿原路倒回起點 |
| 雙線道迴轉 | 在 6.5 m 道路前進、倒退騰出空間，再轉入反向車道 |
| 四線道迴轉 | 在 13 m 道路完成大迴轉，沿反向車道停入終點 |

各課程支援左右鏡像、四階段教學與完整示範。可逐步暫停觀察，或調整示範播放速度；示範不計入個人成績。

練習模式提供教練、預測軌跡與即時數據；測驗模式收起輔助，要求全程零碰撞。完成時須車身完全入框、方向對齊、煞停並排 P，再提交成績。S 彎與迴轉另會檢查指定步驟是否完成。

## 開始練習

1. 選擇課程、難度與方向，初次操作可開啟低速練習。
2. 踩住煞車，選 D 前進或 R 倒車；放開煞車後車輛會緩慢蠕行。
3. 透過後視鏡與轉頭觀察控制距離。需要引導時按 T 展開教學、U 觀看示範。
4. 完成指定路線並停妥後排 P，按 E 提交。可查看成績、繼續調整或進入下一課。

左右與中央後視鏡在四種視角都可使用，點擊鏡面可放大。倒車鏡頭由 B 獨立開關，音效與音樂可在設定中調整。在「聲音與音樂」開啟「練習時朗讀教練步驟」後，每次進入新階段會念出教練標題。語音使用裝置語音服務，測驗、示範及全部靜音時均不播報。

## 操作

| 功能 | 操作方式 |
| --- | --- |
| 轉向 | ←／→ 或 A／D；也可拖曳方向盤 |
| 固定打滿／回正 | Z 左打滿、X 回正、V 右打滿 |
| 油門 | W／↑，前進與倒車皆相同 |
| 煞車 | S／↓／Space |
| 排檔 | F 前進、R 倒車、P 停車；停穩後 Q 切換 D／R |
| 轉頭 | 拖曳擋風玻璃；按住 J／L 向左／右看，K 看正前方 |
| 切換視角 | 1 駕駛座、2 斜俯視、3 正上方、4 跟車；C 依序切換 |
| 教學與軌跡 | T 收合教學、H 切換預測軌跡 |
| 示範與觀察 | U 開始／停止示範、I 暫停／繼續、按住 O 觀察參考點 |
| 倒車鏡頭 | B |
| 提交／重來／設定 | E／Backspace／G |
| 靜音／音樂／雙黃燈 | M／N／Y |
| 完整快捷鍵說明 | ?／F1 |

方向鍵約半秒從置中打滿，放開後快速回正；Z／V 的打滿輔助會固定轉角，按 X 回正。觸控裝置可使用畫面上的方向盤、排檔與踏板。

## 離線使用

從 [Releases](https://github.com/ntustRay/parallel-parking-lab/releases/latest) 的 Assets 下載單一 HTML 檔，用支援 WebGL 2 的瀏覽器開啟。3D 模組與樣式已內嵌，可離線練習。

也可以自行產生：

```sh
npm run build:offline
# 輸出 dist/parking-lab-v<version>.html
```

## 本機開發

需要 Node.js 22+，瀏覽器須支援 WebGL 2。Three.js 已隨專案放在 `vendor/`，啟動遊戲不需要安裝 npm 套件。

```sh
npm start
# http://127.0.0.1:4173
```

建立靜態網站：

```sh
npm run build
# 輸出 _site/
```

執行 unit tests（不需要瀏覽器）：

```sh
npm test
```

涵蓋車輛動態、轉向與快速回正、碰撞與入位評分、五項課程的左右物理示範，以及實際 GLB 的門板／底板遮蔽、窗戶開口、轉頭近裁切、模型節點與資源隔離。

需要目視核對時，才安裝擷取用瀏覽器：

```sh
npm install --no-save --package-lock=false playwright@1.56.1
npx playwright install chromium
npm run build
npm run screenshots
# 擷取前、左、右、後四張車內圖，輸出 _site/screenshots/
# npm run screenshots:full 可手動擷取完整操作流程
```

GitHub Actions 預設執行 unit tests、靜態／離線建置與 Pages 部署，不安裝瀏覽器或跑 E2E。需要截圖時，可手動執行 workflow 並勾選 `visual_review`，或在提交訊息加上 `[visual-check]`，額外擷取四張車內圖，並驗證各視角、課程切換與離線版零外部請求；這個獨立工作不影響正常部署。已核對的圖庫存於 `docs/screenshots/`，隨網站建置保留。

純文件或發佈流程更新會保留線上遊戲與圖庫。版本更新發布在 [Releases](https://github.com/ntustRay/parallel-parking-lab/releases)，以 [CHANGELOG.md](CHANGELOG.md) 作為發佈說明來源，並附上由對應 tag 建立的離線 HTML；重跑不覆寫既有 tag 或已上傳的檔案。

## 程式結構

| 模組 | 責任 |
| --- | --- |
| `fleet.js`、`progress.js`、`garage.js` | 車型尺寸、解鎖進度、選車和切站 |
| `vehicle-spec.js`、`physics.js`、`courses.js`、`simulation.js` | 共用尺寸、車輛動態、碰撞、課程進度與評分 |
| `assets/*.glb`、`model-assets.js` | 可替換的車內／車外模型與載入檢查 |
| `cockpit.js`、`vehicle-view.js` | 動態儀表、鏡面、方向盤、輪軸與車燈 |
| `grounds.js`、`scenery.js`、`scene.js`、`streetscape.js`、`renderer.js`、`camera-rig.js`、`render-layout.js` | 程序生成場地、單一渲染系統、相機與畫面配置 |
| `game.js`、`steering.js`、`training.js`、`lessons.js` | 操作、固定步長協調、示範與教學 |
| `models/`、`tools/` | 模型製作來源、GLB 建置、離線打包、截圖與發佈 |

場景每幀更新一次，再供主畫面與鏡面使用。車內外採 GLB，地面、車位與路線保留程序生成；可以替換造型而不修改操作、碰撞與評分。

可直接開啟 [Blender 車模](models/sedan.blend)。重新製作模型需安裝 Blender 4.3（本版使用 4.3.2），執行 `npm run build:models -- --save --studio` 產生 GLB、可編輯車模與設定頁主圖。一般遊戲啟動、測試和建置只讀取現成資產，不需要安裝 Blender；直接替換 GLB 時，依 [模型介面](assets/README.md) 保留尺寸與必要節點。詳見 [車模與渲染架構](docs/model-architecture.md)。

執行 `npm run build:fleet -- --studio` 重建另外六款車和車庫預覽圖，以 `npm run build:grounds` 重建場景物件。安裝 Playwright 和 Chromium 後，可用 `npx playwright test e2e/grounds.spec.js` 驗證實際操作解鎖、讀檔、換景和切關。

車輛採公尺尺度的低速近似模型，適合練習觀察與操作順序。七款外觀共用車艙，依車型調整視點與鏡面，尚未經實車標定。三種場地都是封閉練習區。

## 授權

程式碼採 [MIT License](LICENSE)。Three.js 的版權聲明保留於 [vendor/THREE-LICENSE.txt](vendor/THREE-LICENSE.txt)。
