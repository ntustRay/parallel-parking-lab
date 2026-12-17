# 慢慢停 專案架構

慢慢停的即時操作以 [game.js](../../game.js) 的 `frame()` 為入口。[bootstrap.js](../../bootstrap.js) 載入它並在首幀完成後隱藏載入畫面。

## 選車與練習場

[車型](../../fleet.js) 同時供 Blender、物理和駕駛視點使用。[車庫](../../garage.js) 依[各關最高通關分數](../../progress.js) 開放車型。[五站配置](../../grounds.js) 對應 [Three.js 場地](../../scenery.js)。game.js 的 startCourse 會重新開始該關，單獨切換場地會沿用本次練習。

## 一幀駕駛如何更新

1. `game.js` 讀取排檔、方向、油門及煞車，將輸入、車況、場景與時間步長交給 [advanceSimulation](../../simulation.js)。
2. [physics.js](../../physics.js) 的 `step()` 算出候選車況。碰撞時停止車輛並鎖住這次碰撞；未碰撞時由 [courses.js](../../courses.js) 的 `advanceCourse()` 更新課程進度。模擬回傳車況和統計，聲音與畫面由呼叫端處理。
3. [renderer.js](../../renderer.js) 提供主畫面與後視鏡視窗，`game.js` 在每一幀共用場景。提交成績時才呼叫 `result()` 評分，個人紀錄儲存在瀏覽器。

改行車手感先看 [車輛參數](../../vehicle-spec.js) 與 [物理測試](../../tests/physics.test.js)；改車艙或鏡頭時看[車模文件](../../docs/model-architecture.md)並實際看四向視角。跑 `npm test`、`npm run build`；涉及模型或離線分發時另跑 `npm run build:offline`。

迭代紀錄和未完成項目集中在[唯一的課程待辦](../../docs/TODO.md)。
