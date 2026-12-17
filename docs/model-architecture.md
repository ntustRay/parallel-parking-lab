# 車模與渲染架構

遊戲使用同一組公尺尺寸計算行駛、碰撞與車模。美術形狀可替換，碰撞仍由模擬層的車身輪廓決定。

| 模組 | 責任 |
| --- | --- |
| vehicle-spec.js | 車身尺寸、駕駛眼點、車艙範圍與模型節點名稱 |
| physics.js、courses.js、simulation.js | 低速車輛、碰撞、課程進度；不讀取 DOM 或 Three.js 場景 |
| assets/*.glb、model-assets.js | 靜態車內／車外資產、載入與規格檢查 |
| cockpit.js、vehicle-view.js | 將模擬狀態套用到方向盤、儀表、輪軸與車燈 |
| camera-rig.js | 各視角位置與投影；由呼叫端提供畫面邊界 |
| render-layout.js | DOM 尺寸、俯視安全區、可拖曳方向盤的位置 |
| renderer.js | 明確建立一個 RenderSystem，共用 WebGL context 與鏡面 render targets |
| scene.js、streetscape.js | 依課程程序生成道路、車位、障礙物與軌跡 |
| game.js | 操作、示範、介面與固定時間步長的協調 |

## 車庫與場地

- fleet.js 同時提供 Blender 和物理層車型參數。七款獨立車外 GLB 共用一個車艙基底。cabinFor 依車寬和車長縮放水平尺寸，按車高調整駕駛眼點、鏡面與方向盤。
- grounds.js 定義各站的世界座標。scene.js 讓五站共用同一個場景，將選定站平移到物理原點。切站時沿用其他道路，只有版面、停車區焦點或方向改變時才重建對應的區域。
- scenery.js 建立三組場景，用相同的場地物件重複排列。切換場地只改可見性、環境和陰影。起點、碰撞、計時和課程狀態由遊戲持有。
- tools/asset-files.mjs 列出所有模型與預覽圖。線上版使用雜湊檔名，離線版直接內嵌。新增車種時一起核對兩種建置與 tests/grounds.test.js。

## 每幀的順序

1. 遊戲以 120 Hz 固定步長推進模擬；輸入與物理行為沿用原本設定。
2. 有畫面變化且達到原本 40 ms 繪圖間隔時，呼叫 beginFrame。
3. 場景、車輛、儀表與陰影排程更新一次。
4. 左、中央、右鏡與需要時的倒車顯影共用該場景；各自設定相機與 render target。
5. 主視角繪圖，再以 GPU 合成鏡面。軌跡僅顯示於符合輔助設定的主視角。
6. endFrame 記錄繪圖統計；靜止且無變化時不持續提交 GPU 工作。

在瀏覽器 Console 讀取 window.parkingDiagnostics，可取得 frames、worldUpdates、views、calls、triangles 與 cpuFrameMs。cpuFrameMs 是 CPU 提交繪圖的時間，不能當成 GPU 執行時間或實測 FPS。

## 幾何成本

v2.3.0 的車艙 GLB 有 23 個 mesh、21,428 個三角形，另由遊戲加上三個動態顯示面。車外 GLB 有 29 個 mesh、15,712 個三角形。兩者合計約 0.82 MB。實際數字見 [model-budget.json](../assets/model-budget.json)。

街道遠端的停車不參與碰撞。它們共用車身與玻璃網格，車輪與靜態燈組合併為一個帶頂點色彩的網格。每輛遠車共三個 mesh，另加接地陰影。玩家和相鄰車保留完整細節。這些數字不等於 GPU 實測 FPS。

## 模型資源的所有權

車輛共用 GLB geometry；每台車擁有自己的車漆與動態車燈 material。移除障礙物只釋放該車私有的 material 與接地陰影 geometry，避免把其他車仍在使用的網格一起 dispose。

靜態車艙以相同材質合併網格；方向盤保留獨立 pivot，儀表和鏡面透過具名 anchor 接上。`tools/build-model.mjs` 將車輛規格及收角輪廓交給 `models/sedan.py`，由 Blender 匯出。建置網站時直接使用 repo 中的資產。

## 替換模型

1. 參考 assets/README.md，保留尺寸、座標、metadata 與必要節點。
2. 替換 assets/sedan-cabin.glb 或 assets/sedan-exterior.glb。
3. 執行 npm test、npm run build、npm run build:offline。
4. 需要目視確認時，執行 npm run screenshots，核對前、左、右、後四張圖。

若要使用程式化製作來源重新產生模型，先執行 npm run build:models。此指令會覆蓋兩個 GLB；直接修改 GLB 的美術工作流不需要執行它。

預設 CI 維持 unit tests 與建置。只有手動 visual_review 或 [visual-check] 提交才啟動瀏覽器，擷取四向畫面並驗證換視角、換課程、場景更新次數與離線 HTML 零外部請求。

v2.3.0 的瀏覽器驗收與 CPU 提交時間紀錄見 [runtime-review.json](screenshots/runtime-review.json)。
