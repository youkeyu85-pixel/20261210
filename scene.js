// 宣告全域變數以存放 Three.js 核心元件、玩家、集章點與動態物件陣列
let scene; // 3D 場景物件
let threeCamera; // 透視攝影機物件
let renderer; // WebGL 渲染器物件
let pedestrians = []; // 存放所有 NPC 走路或騎腳踏車公仔的陣列
let walkableMeshes = []; // 存放所有可點擊與可行走的平台與橋面網格（供 Raycaster 檢測）
let walkableBounds = []; // 存放所有可行走矩形區域邊界（防止玩家走入水面）
let staticObstacles = []; // 存放所有靜態障礙物（樹、長椅、路燈、小房屋）的圓形碰撞半徑
let stampSpots = []; // 存放 5 個集章點的資料、空心/實心橘色圓圈網格與數學考題陣列
let activeStamp = null; // 紀錄目前玩家正在作答的集章點物件（null 表示目前無彈出考題）
let playerObj = null; // 存放玩家角色狀態與 3D 模型的物件
let targetMarker = null; // 存放滑鼠點擊地面時顯示的目標光圈指示器
let gameStarted = false; // 標記玩家是否已完成開局設定並按下「開始玩」

let viewSize = 1.0; // 控制攝影機縮放的視圖倍率（由滾輪調整）
let cameraYaw = Math.PI / 4; // 攝影機水平旋轉角度（預設從右上方 45 度角俯視）
let cameraPitch = Math.PI / 4; // 攝影機垂直俯仰角度（預設 45 度往下看）
const baseDistance = 38; // 攝影機與場景中心的基礎距離

// 初始化 Three.js 3D 場景的主函式
function initThreeScene() { // 開始定義場景初始化函式
  scene = new THREE.Scene(); // 建立一個新的 Three.js 場景
  scene.background = new THREE.Color(0xd9f2ff); // 設定場景背景為清新的淡藍色天空色
  scene.fog = new THREE.FogExp2(0xd9f2ff, 0.008); // 加入淡藍色指數霧氣增加空間景深感

  const aspect = window.innerWidth / window.innerHeight; // 計算目前瀏覽器視窗的長寬比
  threeCamera = new THREE.PerspectiveCamera(45, aspect, 0.1, 1000); // 建立透視攝影機（初始視角 45 度）
  updateCameraPosition(); // 根據初始角度與距離更新攝影機位置

  renderer = new THREE.WebGLRenderer({ antialias: true }); // 建立開啟反鋸齒的 WebGL 渲染器
  renderer.setSize(window.innerWidth, window.innerHeight); // 設定渲染器畫布大小為全螢幕視窗尺寸
  renderer.setPixelRatio(window.devicePixelRatio); // 設定像素比以支援高解析度螢幕
  renderer.shadowMap.enabled = true; // 啟用渲染器的陰影貼圖功能
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; // 設定陰影類型為柔和陰影（PCFSoftShadowMap）

  // 將 Three.js 的 WebGL 畫布固定在最底層 (z-index: 1)，讓 p5.js 的透明 UI 畫布能疊加在上方
  renderer.domElement.style.position = 'fixed'; // 設定為固定定位
  renderer.domElement.style.top = '0px'; // 對齊頂部
  renderer.domElement.style.left = '0px'; // 對齊左側
  renderer.domElement.style.zIndex = '1'; // 層級設為 1（底層）
  document.body.appendChild(renderer.domElement); // 將 Three.js 畫布加入到網頁 body 中

  setupLights(); // 呼叫函式設定場景光源與陰影參數
  createWater(); // 呼叫函式建立淡藍色水面
  createPlatformsAndBridges(); // 呼叫函式建立 3 塊方形平台與黃色欄杆橋樑
  populateProps(); // 呼叫函式在平台上擺放多邊形樹、長椅、路燈與可愛小屋（並註冊碰撞半徑）
  createStampSpots(); // 呼叫函式在地圖上放置 5 個橘色集章點與數學選擇題
  createMovers(); // 呼叫函式建立多位不同造型的走路與騎腳踏車 NPC 公仔
  createTargetMarker(); // 建立點擊地面時的目標位置指示光圈
} // 結束場景初始化函式

// 設定環境光與產生柔和陰影的平行光
function setupLights() { // 開始定義光源設定函式
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.65); // 建立白色環境光，提供基礎柔和照明
  scene.add(ambientLight); // 將環境光加入場景中

  const dirLight = new THREE.DirectionalLight(0xfff8e7, 0.85); // 建立微暖白色的平行光模擬陽光
  dirLight.position.set(25, 45, 25); // 設定平行光的位置在右上方高處
  dirLight.castShadow = true; // 允許此平行光投射陰影
  dirLight.shadow.mapSize.width = 2048; // 設定陰影貼圖寬度解析度為 2048
  dirLight.shadow.mapSize.height = 2048; // 設定陰影貼圖高度解析度為 2048
  dirLight.shadow.camera.near = 5; // 設定陰影攝影機的最近計算距離
  dirLight.shadow.camera.far = 120; // 設定陰影攝影機的最遠計算距離
  const d = 32; // 定義陰影正交攝影機的涵蓋範圍半徑
  dirLight.shadow.camera.left = -d; // 設定陰影範圍左邊界
  dirLight.shadow.camera.right = d; // 設定陰影範圍右邊界
  dirLight.shadow.camera.top = d; // 設定陰影範圍上邊界
  dirLight.shadow.camera.bottom = -d; // 設定陰影範圍下邊界
  dirLight.shadow.bias = -0.0005; // 設定微小的陰影偏移量以避免產生陰影痤瘡波紋
  scene.add(dirLight); // 將平行光加入場景中
} // 結束光源設定函式

// 動態產生黃黑斜條紋畫布紋理（用於平台側面）
function createHazardStripeTexture() { // 開始定義黃黑斜條紋紋理函式
  const stripeCanvas = document.createElement('canvas'); // 建立一個離屏 HTML5 canvas 元素
  stripeCanvas.width = 256; // 設定紋理畫布寬度為 256 像素
  stripeCanvas.height = 256; // 設定紋理畫布高度為 256 像素
  const ctx = stripeCanvas.getContext('2d'); // 取得 2D 繪圖上下文

  ctx.fillStyle = '#facc15'; // 設定背景填充顏色為亮黃色
  ctx.fillRect(0, 0, 256, 256); // 將整張畫布填滿亮黃色

  ctx.fillStyle = '#1f2937'; // 設定斜條紋顏色為深炭黑色
  const stripeWidth = 32; // 設定每條斜線的寬度為 32 像素
  for (let i = -256; i < 512; i += stripeWidth * 2) { // 使用迴圈繪製等距排列的斜向條紋
    ctx.beginPath(); // 開始新的繪圖路徑
    ctx.moveTo(i, 0); // 移動畫筆到頂部起點
    ctx.lineTo(i + stripeWidth, 0); // 畫線到頂部終點
    ctx.lineTo(i + stripeWidth - 256, 256); // 斜向畫線到底部右點
    ctx.lineTo(i - 256, 256); // 畫線到底部左點
    ctx.closePath(); // 封閉四邊形路徑
    ctx.fill(); // 填滿深炭黑色形成斜條紋
  } // 結束斜條紋繪製迴圈

  const texture = new THREE.CanvasTexture(stripeCanvas); // 將畫布轉換為 Three.js 紋理物件
  texture.wrapS = THREE.RepeatWrapping; // 設定水平方向紋理重複平鋪
  texture.wrapT = THREE.RepeatWrapping; // 設定垂直方向紋理重複平鋪
  texture.repeat.set(6, 1); // 設定水平重複 6 次、垂直 1 次
  return texture; // 回傳製作完成的黃黑斜條紋紋理
} // 結束黃黑斜條紋紋理函式

// 建立淡藍色水面
function createWater() { // 開始定義水面建立函式
  const waterGeo = new THREE.PlaneGeometry(300, 300); // 建立 300x300 的大型平面幾何體作為水面
  const waterMat = new THREE.MeshStandardMaterial({ // 建立標準物理材質
    color: 0x7dd3fc, // 設定水面顏色為清澈的淡藍色
    roughness: 0.25, // 設定較低的粗糙度讓水面帶有微弱反光質感
    metalness: 0.1 // 設定輕微金屬感增加水波光澤
  }); // 結束水面材質設定
  const water = new THREE.Mesh(waterGeo, waterMat); // 結合幾何體與材質建立水面網格物件
  water.rotation.x = -Math.PI / 2; // 將平面旋轉 -90 度使其水平放置
  water.position.y = -0.8; // 將水面高度設在平台底部稍低處
  water.receiveShadow = true; // 允許水面接收來自平台與橋樑的柔和陰影
  scene.add(water); // 將水面加入場景中
} // 結束水面建立函式

// 建立 3 塊方形平台與連接平台之間的黃色欄杆橋樑，並記錄可行走區域
function createPlatformsAndBridges() { // 開始定義平台與橋樑建立函式
  const stripeTex = createHazardStripeTexture(); // 呼叫函式取得黃黑斜條紋紋理
  const sideMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.6 }); // 建立平台四個側面的黃黑斜條紋材質
  const topMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 }); // 建立平台頂面的淺灰白色地面材質
  const bottomMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 }); // 建立平台底面的深灰色材質

  const platformMaterials = [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat]; // 組合 6 個面的材質陣列

  const platformConfigs = [ // 開始定義 3 塊平台設定陣列
    { x: -11, z: -8, size: 12, name: '左後島（1號平台）' }, // 平台 1
    { x: 11, z: -8, size: 12, name: '右後島（2號平台）' }, // 平台 2
    { x: 11, z: 12, size: 12, name: '右前島（3號平台）' } // 平台 3
  ]; // 結束平台設定陣列

  const margin = 0.45; // 平台邊緣安全內縮距離
  platformConfigs.forEach((cfg) => { // 逐一走訪每個平台設定
    const geo = new THREE.BoxGeometry(cfg.size, 1.6, cfg.size); // 建立方形平台幾何體
    const mesh = new THREE.Mesh(geo, platformMaterials); // 套用多面材質建立平台網格
    mesh.position.set(cfg.x, -0.8, cfg.z); // 設定平台中心位置（頂面剛好位於 y = 0）
    mesh.castShadow = true; // 允許平台投射陰影到水面上
    mesh.receiveShadow = true; // 允許平台接收樹、路燈與角色的陰影
    scene.add(mesh); // 將平台加入場景中
    walkableMeshes.push(mesh); // 將平台加入可點擊射線檢測清單

    const half = cfg.size / 2 - margin; // 計算扣除邊緣安全距離後的半寬
    walkableBounds.push({ // 加入可行走區域陣列
      minX: cfg.x - half, // 最小 X 邊界
      maxX: cfg.x + half, // 最大 X 邊界
      minZ: cfg.z - half, // 最小 Z 邊界
      maxZ: cfg.z + half, // 最大 Z 邊界
      areaName: cfg.name // 區域名稱
    }); // 結束矩形邊界註冊
  }); // 結束平台迴圈

  // 建立第一座橋樑：連接平台 1 (-11, -8) 與平台 2 (11, -8)
  createBridge(-5, -8, 5, -8, 10, 3.2, true, '東西向黃欄杆橋'); // 呼叫建橋函式

  // 建立第二座橋樑：連接平台 2 (11, -8) 與平台 3 (11, 12)
  createBridge(11, -2, 11, 6, 8, 3.2, false, '南北向黃欄杆橋'); // 呼叫建橋函式
} // 結束平台與橋樑建立函式

// 建立單座帶有黃色欄杆的橋樑輔助函式，並註冊橋面可行走範圍
function createBridge(x1, z1, x2, z2, length, width, isHorizontalX, areaName) { // 開始定義建橋函式
  const bridgeGroup = new THREE.Group(); // 建立橋樑群組
  const cx = (x1 + x2) / 2; // 計算橋樑中心 X 座標
  const cz = (z1 + z2) / 2; // 計算橋樑中心 Z 座標

  const deckGeo = isHorizontalX // 判斷橋樑方向以決定橋面長寬
    ? new THREE.BoxGeometry(length + 0.4, 0.3, width) // 若沿 X 軸則長度在 X 軸
    : new THREE.BoxGeometry(width, 0.3, length + 0.4); // 若沿 Z 軸則長度在 Z 軸
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 }); // 建立淺灰藍色橋面材質
  const deck = new THREE.Mesh(deckGeo, deckMat); // 建立橋面網格
  deck.position.set(cx, 0.05, cz); // 將橋面稍微高於平台頂面
  deck.castShadow = true; // 允許橋面投射陰影
  deck.receiveShadow = true; // 允許橋面接收陰影
  bridgeGroup.add(deck); // 將橋面加入橋樑群組
  walkableMeshes.push(deck); // 將橋面加入可點擊射線檢測清單

  const railPadding = 0.45; // 橋兩側欄杆內縮安全距離
  if (isHorizontalX) { // 若為水平 X 軸方向橋樑
    walkableBounds.push({ // 加入橋面可行走矩形
      minX: cx - (length / 2 + 0.6), // X 起點
      maxX: cx + (length / 2 + 0.6), // X 終點
      minZ: cz - (width / 2 - railPadding), // 橋面左側欄杆內緣
      maxZ: cz + (width / 2 - railPadding), // 橋面右側欄杆內緣
      areaName: areaName // 區域名稱
    }); // 結束水平橋面邊界註冊
  } else { // 若為垂直 Z 軸方向橋樑
    walkableBounds.push({ // 加入橋面可行走矩形
      minX: cx - (width / 2 - railPadding), // 橋面左側欄杆內緣
      maxX: cx + (width / 2 - railPadding), // 橋面右側欄杆內緣
      minZ: cz - (length / 2 + 0.6), // Z 起點
      maxZ: cz + (length / 2 + 0.6), // Z 終點
      areaName: areaName // 區域名稱
    }); // 結束垂直橋面邊界註冊
  } // 結束橋面邊界方向判斷

  const railMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }); // 建立亮黃色欄杆材質
  const postCount = 5; // 設定每側欄杆的垂直柱子數量

  for (let side of [-1, 1]) { // 迴圈處理橋樑的左右兩側
    const offset = side * (width / 2 - 0.15); // 計算欄杆距離橋樑中心線的側向偏移量

    const railGeo = isHorizontalX // 判斷方向建立扶手長條方塊
      ? new THREE.BoxGeometry(length, 0.12, 0.12) // X 軸向橫桿
      : new THREE.BoxGeometry(0.12, 0.12, length); // Z 軸向橫桿
    const topRail = new THREE.Mesh(railGeo, railMat); // 建立頂部黃色扶手網格
    topRail.position.set(isHorizontalX ? cx : cx + offset, 1.05, isHorizontalX ? cz + offset : cz); // 設定頂部扶手位置
    topRail.castShadow = true; // 允許扶手投射陰影
    bridgeGroup.add(topRail); // 將頂部扶手加入群組

    const midRail = new THREE.Mesh(railGeo, railMat); // 建立中層扶手
    midRail.position.set(isHorizontalX ? cx : cx + offset, 0.55, isHorizontalX ? cz + offset : cz); // 設定中層扶手位置
    midRail.castShadow = true; // 允許中層扶手投射陰影
    bridgeGroup.add(midRail); // 將中層扶手加入群組

    for (let i = 0; i < postCount; i++) { // 迴圈建立每根垂直支柱
      const t = (i / (postCount - 1)) - 0.5; // 計算標準化位置比例
      const posAlong = t * (length - 0.4); // 計算沿著橋樑方向的偏移座標
      const postGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.05, 8); // 建立八角圓柱形欄杆支柱
      const post = new THREE.Mesh(postGeo, railMat); // 建立支柱網格
      post.position.set(isHorizontalX ? cx + posAlong : cx + offset, 0.55, isHorizontalX ? cz + offset : cz + posAlong); // 設定支柱位置
      post.castShadow = true; // 允許支柱投射陰影
      bridgeGroup.add(post); // 將支柱加入橋樑群組
    } // 結束垂直支柱迴圈
  } // 結束左右兩側欄杆迴圈

  scene.add(bridgeGroup); // 將整座橋樑群組加入場景中
} // 結束建橋函式

// 建立多邊形的樹，並將樹幹加入靜態碰撞障礙物陣列
function createPolygonTree(x, z, isPurple = false, scale = 1.0) { // 開始定義多邊形樹建立函式
  const treeGroup = new THREE.Group(); // 建立樹木群組

  const trunkGeo = new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 1.6 * scale, 7); // 建立低多邊形圓柱樹幹
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }); // 建立深咖啡色樹皮材質
  const trunk = new THREE.Mesh(trunkGeo, trunkMat); // 建立樹幹網格
  trunk.position.y = 0.8 * scale; // 將樹幹底部對齊地面 y = 0
  trunk.castShadow = true; // 允許樹幹投射陰影
  trunk.receiveShadow = true; // 允許樹幹接收陰影
  treeGroup.add(trunk); // 將樹幹加入樹木群組

  const colors = isPurple // 判斷是否為紫色樹
    ? [0x9333ea, 0xa855f7, 0xc084fc] // 三種深淺不同的紫色系
    : [0x15803d, 0x22c55e, 0x4ade80]; // 三種深淺不同的綠色系

  const foliageSpecs = [ // 開始定義三顆多面體球設定
    { radius: 1.05 * scale, y: 2.0 * scale, ox: 0, oz: 0, color: colors[0] }, // 第一顆：最大主樹冠球
    { radius: 0.82 * scale, y: 2.75 * scale, ox: 0.25 * scale, oz: 0.2 * scale, color: colors[1] }, // 第二顆：中型樹冠球
    { radius: 0.62 * scale, y: 3.35 * scale, ox: -0.2 * scale, oz: -0.15 * scale, color: colors[2] } // 第三顆：最小頂部樹冠球
  ]; // 結束三顆多面體球設定

  foliageSpecs.forEach((spec) => { // 逐一建立三顆多面體球
    const icoGeo = new THREE.IcosahedronGeometry(spec.radius, 0); // 建立細分等級 0 的二十面體幾何體
    const icoMat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.75, flatShading: true }); // 建立平面著色材質
    const crown = new THREE.Mesh(icoGeo, icoMat); // 建立多面體球網格
    crown.position.set(spec.ox, spec.y, spec.oz); // 設定多面體球相對位置
    crown.rotation.set(Math.random() * 2, Math.random() * 2, 0); // 隨機旋轉角度
    crown.castShadow = true; // 允許樹冠投射陰影
    crown.receiveShadow = true; // 允許樹冠接收陰影
    treeGroup.add(crown); // 將多面體球加入樹木群組
  }); // 結束樹冠迴圈

  treeGroup.position.set(x, 0, z); // 設定整棵樹在平台上的世界座標
  scene.add(treeGroup); // 將樹木群組加入場景中

  staticObstacles.push({ x: x, z: z, radius: 0.45 * scale }); // 註冊樹木圓形碰撞半徑
} // 結束多邊形樹建立函式

// 使用方塊與圓柱拼出公園長椅，並加入碰撞障礙物
function createBench(x, z, rotationY = 0) { // 開始定義長椅建立函式
  const benchGroup = new THREE.Group(); // 建立長椅群組
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 }); // 建立暖木頭色材質
  const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }); // 建立深鐵灰色椅腳材質

  const seatGeo = new THREE.BoxGeometry(1.8, 0.12, 0.65); // 建立長條方塊作為椅面
  const seat = new THREE.Mesh(seatGeo, woodMat); // 建立椅面網格
  seat.position.set(0, 0.45, 0); // 設定椅面高度
  seat.castShadow = true; // 允許椅面投射陰影
  seat.receiveShadow = true; // 允許椅面接收陰影
  benchGroup.add(seat); // 將椅面加入長椅群組

  const backGeo = new THREE.BoxGeometry(1.8, 0.5, 0.1); // 建立長條薄方塊作為椅背
  const back = new THREE.Mesh(backGeo, woodMat); // 建立椅背網格
  back.position.set(0, 0.78, -0.28); // 設定椅背位置
  back.rotation.x = -0.15; // 椅背微傾
  back.castShadow = true; // 允許椅背投射陰影
  benchGroup.add(back); // 將椅背加入長椅群組

  const legGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.45, 8); // 建立圓柱形椅腳
  const legPositions = [[-0.75, 0.225, 0.22], [0.75, 0.225, 0.22], [-0.75, 0.225, -0.22], [0.75, 0.225, -0.22]]; // 四隻腳座標
  legPositions.forEach((pos) => { // 迴圈建立四根椅腳
    const leg = new THREE.Mesh(legGeo, legMat); // 建立椅腳網格
    leg.position.set(pos[0], pos[1], pos[2]); // 設定椅腳位置
    leg.castShadow = true; // 允許椅腳投射陰影
    benchGroup.add(leg); // 將椅腳加入長椅群組
  }); // 結束椅腳迴圈

  benchGroup.position.set(x, 0, z); // 設定長椅座標
  benchGroup.rotation.y = rotationY; // 設定長椅朝向
  scene.add(benchGroup); // 將長椅加入場景中

  staticObstacles.push({ x: x, z: z, radius: 0.85 }); // 註冊長椅碰撞半徑
} // 結束長椅建立函式

// 使用圓柱、方塊與球體拼出路燈，並加入碰撞障礙物
function createStreetLamp(x, z) { // 開始定義路燈建立函式
  const lampGroup = new THREE.Group(); // 建立路燈群組
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.5 }); // 建立深鐵灰金屬燈柱材質

  const baseGeo = new THREE.CylinderGeometry(0.22, 0.28, 0.25, 8); // 建立八角圓柱底座
  const base = new THREE.Mesh(baseGeo, poleMat); // 建立底座網格
  base.position.y = 0.125; // 設定底座高度
  base.castShadow = true; // 允許底座投射陰影
  lampGroup.add(base); // 將底座加入路燈群組

  const poleGeo = new THREE.CylinderGeometry(0.07, 0.1, 3.2, 8); // 建立垂直圓柱燈桿
  const pole = new THREE.Mesh(poleGeo, poleMat); // 建立燈桿網格
  pole.position.y = 1.6; // 設定燈桿中心高度
  pole.castShadow = true; // 允許燈桿投射陰影
  lampGroup.add(pole); // 將燈桿加入路燈群組

  const armGeo = new THREE.BoxGeometry(0.7, 0.08, 0.08); // 建立小方塊橫向懸臂
  const arm = new THREE.Mesh(armGeo, poleMat); // 建立懸臂網格
  arm.position.set(0.28, 3.15, 0); // 設定懸臂位置
  arm.castShadow = true; // 允許懸臂投射陰影
  lampGroup.add(arm); // 將懸臂加入路燈群組

  const bulbGeo = new THREE.SphereGeometry(0.24, 12, 12); // 建立球體燈罩
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.8, roughness: 0.2 }); // 建立發光材質
  const bulb = new THREE.Mesh(bulbGeo, bulbMat); // 建立球體燈泡網格
  bulb.position.set(0.55, 2.98, 0); // 設定燈泡位置
  lampGroup.add(bulb); // 將燈泡加入路燈群組

  lampGroup.position.set(x, 0, z); // 設定路燈座標
  scene.add(lampGroup); // 將路燈加入場景中

  staticObstacles.push({ x: x, z: z, radius: 0.35 }); // 註冊路燈底座碰撞半徑
} // 結束路燈建立函式

// 建立可愛低多邊形小房屋（方塊屋身 + 四角錐斜屋頂），並加入碰撞障礙物
function createHouse(x, z, wallColor = 0xfef3c7, roofColor = 0xef4444, rotationY = 0) { // 開始定義小房屋建立函式
  const houseGroup = new THREE.Group(); // 建立房屋群組
  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.7 }); // 建立牆壁材質
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.6, flatShading: true }); // 建立斜屋頂材質
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }); // 建立木門材質
  const winMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.3 }); // 建立微發光窗戶材質

  const bodyGeo = new THREE.BoxGeometry(2.4, 1.8, 2.2); // 建立方塊屋身主體
  const body = new THREE.Mesh(bodyGeo, wallMat); // 建立屋身網格
  body.position.y = 0.9; // 將屋身底部對齊地面
  body.castShadow = true; // 允許屋身投射陰影
  body.receiveShadow = true; // 允許屋身接收陰影
  houseGroup.add(body); // 將屋身加入房屋群組

  const roofGeo = new THREE.ConeGeometry(2.05, 1.2, 4); // 建立四角錐屋頂
  const roof = new THREE.Mesh(roofGeo, roofMat); // 建立屋頂網格
  roof.position.y = 2.4; // 放置在屋身正上方
  roof.rotation.y = Math.PI / 4; // 旋轉 45 度對齊方形屋身
  roof.castShadow = true; // 允許屋頂投射陰影
  houseGroup.add(roof); // 將屋頂加入房屋群組

  const doorGeo = new THREE.BoxGeometry(0.55, 0.95, 0.1); // 建立門板幾何體
  const door = new THREE.Mesh(doorGeo, doorMat); // 建立門板網格
  door.position.set(0, 0.475, 1.11); // 貼在房屋正面牆壁上
  houseGroup.add(door); // 將木門加入房屋群組

  const winGeo = new THREE.BoxGeometry(0.42, 0.42, 0.1); // 建立窗戶幾何體
  const leftWin = new THREE.Mesh(winGeo, winMat); // 建立左窗
  leftWin.position.set(-0.68, 1.05, 1.11); // 設定左窗位置
  houseGroup.add(leftWin); // 加入左窗
  const rightWin = new THREE.Mesh(winGeo, winMat); // 建立右窗
  rightWin.position.set(0.68, 1.05, 1.11); // 設定右窗位置
  houseGroup.add(rightWin); // 加入右窗

  houseGroup.position.set(x, 0, z); // 設定小房屋座標
  houseGroup.rotation.y = rotationY; // 設定房屋朝向角度
  scene.add(houseGroup); // 將小房屋加入場景中

  staticObstacles.push({ x: x, z: z, radius: 1.55 }); // 註冊房屋碰撞半徑
} // 結束小房屋建立函式

// 在 3 塊方形平台上配置多邊形樹、長椅、路燈與可愛小房屋
function populateProps() { // 開始定義場景物件配置函式
  // 平台 1（中心 -11, -8）上的物件配置
  createHouse(-13.8, -11.2, 0xfef3c7, 0xef4444, Math.PI / 6); // 左後角放置紅頂黃牆可愛小屋
  createPolygonTree(-14.5, -4.5, true, 0.95); // 左前角放置紫色多邊形樹
  createPolygonTree(-7.5, -12.0, false, 0.85); // 右後角放置小型綠色多邊形樹
  createBench(-10.2, -11.5, 0); // 後方放置一張長椅
  createStreetLamp(-7.2, -5.8); // 靠近第一座橋口放置一盞路燈

  // 平台 2（中心 11, -8）上的物件配置
  createHouse(13.8, -11.0, 0xe0f2fe, 0x2563eb, -Math.PI / 5); // 右後角放置藍頂白牆可愛小屋
  createPolygonTree(7.5, -11.8, false, 0.95); // 左後角放置綠色多邊形樹
  createPolygonTree(14.8, -5.0, false, 1.0); // 右側放置標準綠色多邊形樹
  createBench(10.0, -11.6, 0); // 後方放置一張長椅
  createStreetLamp(7.2, -5.8); // 靠近第一座橋口放置一盞路燈
  createStreetLamp(13.2, -3.5); // 靠近第二座橋口放置一盞路燈

  // 平台 3（中心 11, 12）上的物件配置
  createPolygonTree(14.5, 15.2, false, 1.15); // 右前角放置大型綠色多邊形樹
  createPolygonTree(7.5, 15.0, true, 1.05); // 左前角放置紫色多邊形樹
  createPolygonTree(7.2, 8.8, false, 0.85); // 左後角放置小型綠色多邊形樹
  createBench(14.2, 11.5, -Math.PI / 2); // 右側放置一張長椅
  createStreetLamp(8.8, 7.5); // 靠近第二座橋口放置一盞路燈
} // 結束場景物件配置函式

// 建立地圖上的 5 個集章點（初始為空心橘色圓圈，答對後轉為實心橘色圓圈）與數學選擇題庫
function createStampSpots() { // 開始定義集章點建立函式
  // 定義 5 個集章點的安全空地座標與四選一數學選擇題
  const spotConfigs = [ // 開始定義集章點設定陣列
    { // 集章點 1：位於平台 1 前方空地
      id: 1, // 編號 1
      title: '集章點 1（左後島南側）', // 地點名稱
      x: -11.2, // X 座標
      z: -4.2, // Z 座標
      question: '小島上有 3 棵綠樹和 2 棵紫樹，每棵樹有 3 顆樹冠球，請問總共有幾顆樹冠球？', // 數學題目
      options: ['12 顆', '15 顆', '18 顆', '9 顆'], // 四個選項
      correctIndex: 1 // 正確答案索引（15 顆）
    }, // 結束集章點 1
    { // 集章點 2：位於平台 1 東側靠近第一座橋口
      id: 2, // 編號 2
      title: '集章點 2（左後島橋口）', // 地點名稱
      x: -7.5, // X 座標
      z: -8.8, // Z 座標
      question: '一條橋長 10 公尺，公仔每秒走 2.5 公尺，請問走完這座橋需要幾秒鐘？', // 數學題目
      options: ['3 秒', '4 秒', '5 秒', '6 秒'], // 四個選項
      correctIndex: 1 // 正確答案索引（4 秒）
    }, // 結束集章點 2
    { // 集章點 3：位於平台 2 中央廣場
      id: 3, // 編號 3
      title: '集章點 3（右後島廣場）', // 地點名稱
      x: 11.0, // X 座標
      z: -8.0, // Z 座標
      question: '計算算式： 24 ÷ 3 + 7 × 2 = ？', // 數學題目
      options: ['30', '22', '18', '26'], // 四個選項
      correctIndex: 1 // 正確答案索引（22）
    }, // 結束集章點 3
    { // 集章點 4：位於平台 3 中央廣場
      id: 4, // 編號 4
      title: '集章點 4（右前島中央）', // 地點名稱
      x: 11.0, // X 座標
      z: 11.5, // Z 座標
      question: '一個正方形平台的邊長是 12 公尺，請問它的周長是多少公尺？', // 數學題目
      options: ['36 公尺', '48 公尺', '144 公尺', '24 公尺'], // 四個選項
      correctIndex: 1 // 正確答案索引（48 公尺）
    }, // 結束集章點 4
    { // 集章點 5：位於平台 3 南側空地
      id: 5, // 編號 5
      title: '集章點 5（右前島南側）', // 地點名稱
      x: 11.0, // X 座標
      z: 15.2, // Z 座標
      question: '如果 3x + 5 = 20，請問 x 等於多少？', // 數學題目
      options: ['3', '4', '5', '6'], // 四個選項
      correctIndex: 2 // 正確答案索引（5）
    } // 結束集章點 5
  ]; // 結束集章點設定陣列

  const orangeMat = new THREE.MeshBasicMaterial({ // 建立亮橘色材質（空心與實心共用）
    color: 0xf97316, // 鮮明橘色 (#f97316)
    side: THREE.DoubleSide // 雙面渲染確保從任何角度都清晰可見
  }); // 結束橘色材質設定

  spotConfigs.forEach((cfg) => { // 逐一建立 5 個集章點的 3D 標記
    const spotGroup = new THREE.Group(); // 建立集章點群組
    spotGroup.position.set(cfg.x, 0.04, cfg.z); // 貼齊平台頂面稍上方 y = 0.04

    // 1. 建立初始的「空心橘色圓圈」（外半徑 0.85、內半徑 0.62 的圓環）
    const hollowGeo = new THREE.RingGeometry(0.62, 0.85, 32); // 建立圓環幾何體
    hollowGeo.rotateX(-Math.PI / 2); // 水平貼平地面
    const hollowMesh = new THREE.Mesh(hollowGeo, orangeMat); // 建立空心橘色圓圈網格
    spotGroup.add(hollowMesh); // 加入群組（初始顯示）

    // 2. 建立答對後切換顯示的「實心橘色圓圈」（半徑 0.85 的實心圓盤）
    const solidGeo = new THREE.CircleGeometry(0.85, 32); // 建立實心圓盤幾何體
    solidGeo.rotateX(-Math.PI / 2); // 水平貼平地面
    const solidMesh = new THREE.Mesh(solidGeo, orangeMat); // 建立實心橘色圓圈網格
    solidMesh.visible = false; // 初始隱藏，等玩家答對該題後才顯示為實心橘色圓圈
    spotGroup.add(solidMesh); // 加入群組

    scene.add(spotGroup); // 將集章點標記加入 3D 場景

    stampSpots.push({ // 將集章點完整資料存入全域陣列
      ...cfg, // 展開 id, title, x, z, question, options, correctIndex
      group: spotGroup, // 儲存 3D 群組
      hollowMesh: hollowMesh, // 儲存空心橘色圓圈參考
      solidMesh: solidMesh, // 儲存實心橘色圓圈參考
      solved: false, // 標記此集章點是否已答對完成（初始 false）
      cooldown: false // 防止剛關閉或剛離開時重複瞬間彈窗的冷卻旗標
    }); // 結束集章點資料推入
  }); // 結束集章點迴圈
} // 結束集章點建立函式

// 標記指定集章點為「已答對」，並將原本的空心橘色圓圈切換為實心橘色圓圈
function markStampAsSolved(spot) { // 開始定義集章完成處理函式
  if (!spot) return; // 安全防呆檢查
  spot.solved = true; // 標記為已答對
  if (spot.hollowMesh) spot.hollowMesh.visible = false; // 隱藏原本的空心橘色圓圈
  if (spot.solidMesh) spot.solidMesh.visible = true; // 顯示實心的橘色圓圈
} // 結束集章完成處理函式

// 取得目前已完成集章的數量與是否全部完成
function getStampProgressInfo() { // 開始定義集章進度查詢函式
  const solvedCount = stampSpots.filter((s) => s.solved).length; // 計算已答對的集章點數量
  const totalCount = stampSpots.length; // 總集章點數量（5 個）
  return { // 回傳進度統計物件
    solvedCount: solvedCount, // 已完成數
    totalCount: totalCount, // 總數
    allCompleted: totalCount > 0 && solvedCount === totalCount // 是否全部答對完成
  }; // 結束回傳物件
} // 結束集章進度查詢函式

// 建立漂浮在玩家頭頂的 3D 暱稱精靈標籤（Sprite）
function createNameTagSprite(nickname) { // 開始定義頭頂暱稱標籤函式
  const canvas = document.createElement('canvas'); // 建立 2D 畫布繪製文字
  canvas.width = 256; // 設定畫布寬度
  canvas.height = 64; // 設定畫布高度
  const ctx = canvas.getContext('2d'); // 取得 2D 繪圖上下文

  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)'; // 設定深藍灰半透明底色
  ctx.beginPath(); // 開始繪製路徑
  if (ctx.roundRect) { // 檢查瀏覽器是否支援 roundRect
    ctx.roundRect(16, 10, 224, 44, 22); // 繪製圓角矩形底框
  } else { // 若不支援則使用一般矩形作為相容後備
    ctx.rect(16, 10, 224, 44); // 繪製矩形底框
  } // 結束圓角相容判斷
  ctx.fill(); // 填滿底框

  ctx.font = 'bold 26px "Microsoft JhengHei", sans-serif'; // 設定粗體字型與大小
  ctx.fillStyle = '#ffffff'; // 設定純白文字顏色
  ctx.textAlign = 'center'; // 文字水平置中
  ctx.textBaseline = 'middle'; // 文字垂直置中
  ctx.fillText(nickname || '玩家', 128, 33); // 在底框正中央繪製暱稱

  const texture = new THREE.CanvasTexture(canvas); // 將畫布轉為 Three.js 紋理
  const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true }); // 建立永遠面向攝影機的精靈材質
  const sprite = new THREE.Sprite(spriteMat); // 建立精靈物件
  sprite.scale.set(2.2, 0.55, 1); // 設定精靈在 3D 空間中的寬高比例
  return sprite; // 回傳頭頂暱稱標籤精靈
} // 結束頭頂暱稱標籤函式

// 建立可愛小寵物模型（陪伴在角色身旁）
function createPetMesh(petColor) { // 開始定義小寵物建立函式
  const petGroup = new THREE.Group(); // 建立寵物群組
  const bodyMat = new THREE.MeshStandardMaterial({ color: petColor, roughness: 0.6 }); // 建立寵物毛色材質
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }); // 建立深色眼睛與鼻子材質

  const bodyGeo = new THREE.CapsuleGeometry(0.11, 0.16, 6, 10); // 建立迷你膠囊身體
  bodyGeo.rotateX(Math.PI / 2); // 將膠囊轉為水平方向
  const body = new THREE.Mesh(bodyGeo, bodyMat); // 建立寵物身體網格
  body.position.set(0, 0.16, 0); // 設定身體離地高度
  body.castShadow = true; // 允許寵物投射陰影
  petGroup.add(body); // 將身體加入寵物群組

  const headGeo = new THREE.SphereGeometry(0.13, 12, 12); // 建立比例較大的可愛寵物圓頭
  const head = new THREE.Mesh(headGeo, bodyMat); // 建立寵物頭部網格
  head.position.set(0, 0.27, 0.14); // 設定頭部在身體前上方
  head.castShadow = true; // 允許寵物頭部投射陰影
  petGroup.add(head); // 將頭部加入寵物群組

  const earGeo = new THREE.SphereGeometry(0.05, 8, 8); // 建立小耳朵球體
  const leftEar = new THREE.Mesh(earGeo, bodyMat); // 建立左耳網格
  leftEar.position.set(-0.09, 0.37, 0.12); // 設定左耳位置
  petGroup.add(leftEar); // 將左耳加入群組
  const rightEar = new THREE.Mesh(earGeo, bodyMat); // 建立右耳網格
  rightEar.position.set(0.09, 0.37, 0.12); // 設定右耳位置
  petGroup.add(rightEar); // 將右耳加入群組

  const noseGeo = new THREE.SphereGeometry(0.025, 8, 8); // 建立小球體鼻子
  const nose = new THREE.Mesh(noseGeo, darkMat); // 建立鼻子網格
  nose.position.set(0, 0.26, 0.26); // 設定鼻子位於臉部最前方
  petGroup.add(nose); // 將鼻子加入群組

  const legGeo = new THREE.CapsuleGeometry(0.03, 0.06, 4, 6); // 建立迷你膠囊小短腿
  const legOffsets = [[-0.06, 0.07, 0.09], [0.06, 0.07, 0.09], [-0.06, 0.07, -0.09], [0.06, 0.07, -0.09]]; // 四隻腳相對座標
  legOffsets.forEach((pos) => { // 迴圈建立四隻短腿
    const leg = new THREE.Mesh(legGeo, bodyMat); // 建立短腿網格
    leg.position.set(pos[0], pos[1], pos[2]); // 設定短腿位置
    petGroup.add(leg); // 將短腿加入群組
  }); // 結束四隻短腿迴圈

  return petGroup; // 回傳可愛寵物模型群組
} // 結束小寵物建立函式

// 建立大頭可愛公仔角色（頭身比約 1 : 1.5，球當頭、膠囊當身體與手腳，支援暱稱牌與配件）
function createChibiCharacter(options) { // 開始定義可愛公仔建立函式
  const { // 解構讀取公仔外觀客製化選項
    nickname = '', // 玩家暱稱
    shirtColor = 0xef4444, // 上衣顏色
    pantsColor = 0x334155, // 褲子顏色
    hairColor = 0x3b2f2f, // 頭髮顏色
    hasHat = false, // 是否戴帽子
    hatColor = 0xfacc15, // 帽子顏色
    hasBackpack = false, // 是否背背包
    backpackColor = 0x0ea5e9, // 背包顏色
    hasPet = false, // 是否帶著寵物
    petColor = 0xf59e0b, // 寵物毛色
    hasBike = false, // 是否騎腳踏車
    bikeColor = 0xe11d48 // 腳踏車車架顏色
  } = options; // 結束選項解構

  const rootGroup = new THREE.Group(); // 建立公仔最外層根群組（正面朝向 +Z 軸）
  const bodyRig = new THREE.Group(); // 建立公仔本體骨架群組
  rootGroup.add(bodyRig); // 將本體骨架加入根群組

  const headRadius = 0.36; // 頭部球體半徑 0.36（頭身比約 1 : 1.5）
  const torsoRadius = 0.21; // 膠囊軀幹半徑 0.21
  const torsoLength = 0.24; // 膠囊軀幹中段高度 0.24
  const legRadius = 0.085; // 膠囊腿部半徑 0.085
  const legLength = 0.25; // 膠囊腿部中段高度 0.25
  const armRadius = 0.072; // 膠囊手臂半徑 0.072
  const armLength = 0.26; // 膠囊手臂中段高度 0.26

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.55 }); // 建立粉嫩膚色材質
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 }); // 建立指定上衣顏色材質
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.75 }); // 建立褲子材質
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.8 }); // 建立指定頭髮顏色材質
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 }); // 建立亮晶晶黑眼睛材質
  const blushMat = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.6 }); // 建立可愛腮紅材質

  // 1. 建立大球體頭部（Head）
  const headGroup = new THREE.Group(); // 建立頭部群組
  headGroup.position.set(0, 1.38, 0); // 將頭部中心置於 y = 1.38
  bodyRig.add(headGroup); // 將頭部群組加入本體骨架

  const headGeo = new THREE.SphereGeometry(headRadius, 20, 20); // 建立圓滑大球體頭部
  const headMesh = new THREE.Mesh(headGeo, skinMat); // 建立頭部網格
  headMesh.castShadow = true; // 允許頭部投射陰影
  headMesh.receiveShadow = true; // 允許頭部接收陰影
  headGroup.add(headMesh); // 將頭球加入頭部群組

  const eyeGeo = new THREE.SphereGeometry(0.036, 10, 10); // 建立小球體眼睛
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat); // 建立左眼
  leftEye.position.set(-0.12, 0.02, 0.33); // 設定左眼位置
  headGroup.add(leftEye); // 加入左眼
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat); // 建立右眼
  rightEye.position.set(0.12, 0.02, 0.33); // 設定右眼位置
  headGroup.add(rightEye); // 加入右眼

  const blushGeo = new THREE.SphereGeometry(0.042, 10, 10); // 建立腮紅小球
  blushGeo.scale(1.2, 0.7, 0.5); // 壓扁成橢圓形腮紅
  const leftBlush = new THREE.Mesh(blushGeo, blushMat); // 建立左臉腮紅
  leftBlush.position.set(-0.19, -0.04, 0.30); // 設定左腮紅位置
  headGroup.add(leftBlush); // 加入左腮紅
  const rightBlush = new THREE.Mesh(blushGeo, blushMat); // 建立右臉腮紅
  rightBlush.position.set(0.19, -0.04, 0.30); // 設定右腮紅位置
  headGroup.add(rightBlush); // 加入右腮紅

  const hairGeo = new THREE.SphereGeometry(headRadius * 1.04, 20, 20, 0, Math.PI * 2, 0, Math.PI * 0.62); // 建立頭髮幾何體
  const hairMesh = new THREE.Mesh(hairGeo, hairMat); // 建立頭髮網格
  hairMesh.rotation.x = -0.32; // 稍微往後腦勺傾斜
  hairMesh.castShadow = true; // 允許頭髮投射陰影
  headGroup.add(hairMesh); // 將頭髮加入頭部群組

  const hairBunGeo = new THREE.SphereGeometry(0.13, 12, 12); // 建立髮髻球體
  const hairBun = new THREE.Mesh(hairBunGeo, hairMat); // 建立髮髻網格
  hairBun.position.set(0, 0.28, -0.24); // 放在後腦勺上方
  headGroup.add(hairBun); // 加入髮髻

  if (hasHat) { // 若此角色需要戴帽子
    const hatGroup = new THREE.Group(); // 建立帽子群組
    const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.5 }); // 建立帽子材質
    const crownGeo = new THREE.CylinderGeometry(0.24, 0.29, 0.2, 16); // 建立圓頂帽冠
    const crown = new THREE.Mesh(crownGeo, hatMat); // 建立帽冠網格
    crown.position.y = 0.08; // 設定帽冠高度
    crown.castShadow = true; // 允許帽冠投射陰影
    hatGroup.add(crown); // 將帽冠加入帽子群組

    const brimGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.03, 18); // 建立寬帽簷圓盤
    const brim = new THREE.Mesh(brimGeo, hatMat); // 建立帽簷網格
    brim.castShadow = true; // 允許帽簷投射陰影
    hatGroup.add(brim); // 將帽簷加入帽子群組

    hatGroup.position.set(0, 0.30, -0.03); // 將帽子戴在頭頂上方
    hatGroup.rotation.x = -0.12; // 稍微往後仰戴
    headGroup.add(hatGroup); // 將帽子加入頭部群組
  } // 結束帽子建立判斷

  if (nickname) { // 若有設定玩家暱稱，在頭頂上方加入漂浮暱稱標籤
    const nameSprite = createNameTagSprite(nickname); // 建立暱稱精靈標籤
    nameSprite.position.set(0, hasHat ? 0.85 : 0.68, 0); // 根據是否有戴帽子調整標籤高度
    headGroup.add(nameSprite); // 將暱稱標籤加入頭部群組
  } // 結束暱稱標籤判斷

  // 2. 建立膠囊軀幹（Torso）
  const torsoGeo = new THREE.CapsuleGeometry(torsoRadius, torsoLength, 8, 16); // 使用 CapsuleGeometry 建立圓潤膠囊身體
  const torsoMesh = new THREE.Mesh(torsoGeo, shirtMat); // 建立軀幹網格
  torsoMesh.position.set(0, 0.72, 0); // 設定軀幹中心高度
  torsoMesh.castShadow = true; // 允許軀幹投射陰影
  torsoMesh.receiveShadow = true; // 允許軀幹接收陰影
  bodyRig.add(torsoMesh); // 將軀幹加入本體骨架

  if (hasBackpack) { // 若此角色需要背背包
    const packMat = new THREE.MeshStandardMaterial({ color: backpackColor, roughness: 0.6 }); // 建立背包材質
    const packGeo = new THREE.CapsuleGeometry(0.15, 0.16, 6, 12); // 建立圓潤的膠囊小背包
    packGeo.scale(1.1, 1.0, 0.75); // 稍微壓扁前後厚度使其貼合背部
    const backpack = new THREE.Mesh(packGeo, packMat); // 建立背包網格
    backpack.position.set(0, 0.74, -0.23); // 將背包貼在軀幹正後方
    backpack.castShadow = true; // 允許背包投射陰影
    bodyRig.add(backpack); // 將背包加入本體骨架
  } // 結束背包建立判斷

  // 3. 建立以「肩膀」為旋轉中心（Pivot）的左右膠囊手臂
  const armGeo = new THREE.CapsuleGeometry(armRadius, armLength, 6, 12); // 建立膠囊手臂幾何體
  armGeo.translate(0, -(armLength / 2 + armRadius * 0.4), 0); // 將幾何體頂端（肩膀關節）對齊原點

  const leftShoulderPivot = new THREE.Group(); // 建立左肩關節旋轉軸心群組
  leftShoulderPivot.position.set(-0.26, 0.94, 0); // 設定左肩位置
  const leftArmMesh = new THREE.Mesh(armGeo, shirtMat); // 建立左膠囊手臂網格
  leftArmMesh.castShadow = true; // 允許左手臂投射陰影
  leftShoulderPivot.add(leftArmMesh); // 將左手臂掛在左肩關節下
  bodyRig.add(leftShoulderPivot); // 將左肩關節加入本體骨架

  const rightShoulderPivot = new THREE.Group(); // 建立右肩關節旋轉軸心群組
  rightShoulderPivot.position.set(0.26, 0.94, 0); // 設定右肩位置
  const rightArmMesh = new THREE.Mesh(armGeo, shirtMat); // 建立右膠囊手臂網格
  rightArmMesh.castShadow = true; // 允許右手臂投射陰影
  rightShoulderPivot.add(rightArmMesh); // 將右手臂掛在右肩關節下
  bodyRig.add(rightShoulderPivot); // 將右肩關節加入本體骨架

  // 4. 建立以「髖關節」為旋轉中心（Pivot）的左右膠囊腿部
  const legGeo = new THREE.CapsuleGeometry(legRadius, legLength, 6, 12); // 建立膠囊腿部幾何體
  legGeo.translate(0, -(legLength / 2 + legRadius * 0.6), 0); // 將幾何體頂端（髖關節）對齊原點

  const leftHipPivot = new THREE.Group(); // 建立左髖關節旋轉軸心群組
  leftHipPivot.position.set(-0.11, 0.42, 0); // 設定左髖位置
  const leftLegMesh = new THREE.Mesh(legGeo, pantsMat); // 建立左膠囊腿網格
  leftLegMesh.castShadow = true; // 允許左腿投射陰影
  leftHipPivot.add(leftLegMesh); // 將左腿掛在左髖關節下
  bodyRig.add(leftHipPivot); // 將左髖關節加入本體骨架

  const rightHipPivot = new THREE.Group(); // 建立右髖關節旋轉軸心群組
  rightHipPivot.position.set(0.11, 0.42, 0); // 設定右髖位置
  const rightLegMesh = new THREE.Mesh(legGeo, pantsMat); // 建立右膠囊腿網格
  rightLegMesh.castShadow = true; // 允許右腿投射陰影
  rightHipPivot.add(rightLegMesh); // 將右腿掛在右髖關節下
  bodyRig.add(rightHipPivot); // 將右髖關節加入本體骨架

  rootGroup.userData.bodyRig = bodyRig; // 存入本體骨架參考
  rootGroup.userData.leftShoulder = leftShoulderPivot; // 存入左肩軸心
  rootGroup.userData.rightShoulder = rightShoulderPivot; // 存入右肩軸心
  rootGroup.userData.leftHip = leftHipPivot; // 存入左髖軸心
  rootGroup.userData.rightHip = rightHipPivot; // 存入右髖軸心

  // 5. 若此角色騎腳踏車：建立腳踏車並讓公仔坐在車座上、雙手往前握把手
  if (hasBike) { // 判斷是否為腳踏車騎士
    bodyRig.position.set(0, 0.36, -0.05); // 將公仔整體抬高坐上車座

    const frameMat = new THREE.MeshStandardMaterial({ color: bikeColor, metalness: 0.35, roughness: 0.4 }); // 建立腳踏車車架材質
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 }); // 建立黑色輪胎材質
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.3 }); // 建立金屬把手材質

    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16); // 建立車輪圓柱
    wheelGeo.rotateZ(Math.PI / 2); // 側放車輪

    const frontWheel = new THREE.Mesh(wheelGeo, wheelMat); // 建立前輪
    frontWheel.position.set(0, 0.32, 0.56); // 設定前輪位置
    frontWheel.castShadow = true; // 允許前輪投射陰影
    rootGroup.add(frontWheel); // 加入前輪

    const backWheel = new THREE.Mesh(wheelGeo, wheelMat); // 建立後輪
    backWheel.position.set(0, 0.32, -0.52); // 設定後輪位置
    backWheel.castShadow = true; // 允許後輪投射陰影
    rootGroup.add(backWheel); // 加入後輪

    const frameGeo = new THREE.BoxGeometry(0.08, 0.1, 1.08); // 建立車架主梁
    const frame = new THREE.Mesh(frameGeo, frameMat); // 建立車架網格
    frame.position.set(0, 0.52, 0.02); // 設定車架高度
    frame.castShadow = true; // 允許車架投射陰影
    rootGroup.add(frame); // 加入車架

    const seatPostGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.35, 8); // 建立座管圓柱
    const seatPost = new THREE.Mesh(seatPostGeo, metalMat); // 建立座管網格
    seatPost.position.set(0, 0.65, -0.08); // 設定座管位置
    rootGroup.add(seatPost); // 加入座管

    const saddleGeo = new THREE.CapsuleGeometry(0.08, 0.12, 4, 8); // 建立膠囊形坐墊
    saddleGeo.rotateX(Math.PI / 2); // 水平放置坐墊
    const saddle = new THREE.Mesh(saddleGeo, wheelMat); // 建立坐墊網格
    saddle.position.set(0, 0.80, -0.08); // 設定坐墊高度
    rootGroup.add(saddle); // 加入坐墊

    const stemGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.62, 8); // 建立龍頭立管
    const stem = new THREE.Mesh(stemGeo, metalMat); // 建立龍頭立管網格
    stem.position.set(0, 0.72, 0.44); // 設定龍頭位置
    stem.rotation.x = -0.25; // 稍微往後傾斜
    rootGroup.add(stem); // 加入龍頭立管

    const handleGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.58, 10); // 建立橫向把手圓柱
    handleGeo.rotateZ(Math.PI / 2); // 橫向旋轉把手
    const handlebar = new THREE.Mesh(handleGeo, metalMat); // 建立把手網格
    handlebar.position.set(0, 1.02, 0.37); // 設定把手位置
    handlebar.castShadow = true; // 允許把手投射陰影
    rootGroup.add(handlebar); // 加入把手

    leftShoulderPivot.rotation.x = -1.15; // 左手往前伸直握住左把手
    leftShoulderPivot.rotation.z = -0.08; // 微微內收
    rightShoulderPivot.rotation.x = -1.15; // 右手往前伸直握住右把手
    rightShoulderPivot.rotation.z = 0.08; // 微微內收
  } // 結束腳踏車設定

  if (hasPet) { // 若此角色帶著寵物
    const petMesh = createPetMesh(petColor); // 建立指定毛色的小寵物
    petMesh.position.set(0.58, 0, -0.35); // 讓寵物跟隨在角色右後方腳邊
    rootGroup.add(petMesh); // 將寵物加入根群組一起移動
    rootGroup.userData.petMesh = petMesh; // 存入寵物參考供彈跳動畫使用
  } // 結束寵物加入判斷

  scene.add(rootGroup); // 將整個公仔群組加入 3D 場景中
  return rootGroup; // 回傳建立完成的可愛公仔群組
} // 結束可愛公仔建立函式

// 根據 p5.js 開局設定視窗的參數建立玩家可控角色，並儲存完整設定供右上角資訊框顯示
function spawnPlayer(config) { // 開始定義玩家生成函式
  if (playerObj && playerObj.mesh) { // 若場上已有舊的玩家模型則先移除
    scene.remove(playerObj.mesh); // 從場景中移除舊模型
  } // 結束舊模型清理

  const playerMesh = createChibiCharacter({ // 根據玩家選擇的外觀參數建立角色
    nickname: config.nickname, // 玩家輸入的暱稱
    shirtColor: config.shirtColor, // 玩家選擇的上衣顏色
    pantsColor: 0x1e293b, // 深色長褲
    hairColor: config.hairColor, // 玩家選擇的頭髮顏色
    hasHat: config.hasHat, // 是否戴帽子
    hatColor: 0xfacc15, // 亮黃色遮陽帽
    hasBackpack: config.hasBackpack, // 是否背背包
    backpackColor: 0x0ea5e9, // 天藍色背包
    hasPet: config.hasPet, // 是否帶著寵物
    petColor: 0xf59e0b, // 焦糖橘色可愛小寵物
    hasBike: false // 玩家角色為步行探險模式
  }); // 結束玩家角色建立

  const startPos = new THREE.Vector3(-10.5, 0, -7.5); // 設定玩家初始出生點於平台 1 空曠處
  playerMesh.position.copy(startPos); // 將玩家模型移至出生點

  playerObj = { // 初始化玩家狀態與設定紀錄物件
    mesh: playerMesh, // 綁定玩家 3D 模型
    config: { // 儲存玩家角色設定細節（供右上角資訊框即時讀取顯示）
      nickname: config.nickname, // 暱稱
      shirtColor: config.shirtColor, // 上衣顏色色碼
      hairColor: config.hairColor, // 頭髮顏色色碼
      hasHat: config.hasHat, // 是否戴帽子
      hasBackpack: config.hasBackpack, // 是否背背包
      hasPet: config.hasPet // 是否帶著寵物
    }, // 結束設定細節儲存
    pos: startPos.clone(), // 玩家當前 3D 座標
    targetPos: startPos.clone(), // 玩家點擊移動的目標 3D 座標
    isMoving: false, // 標記目前是否正在移動中
    speed: 4.5, // 玩家移動速度（每秒移動的世界距離單位）
    radius: 0.42 // 玩家角色的圓形碰撞半徑
  }; // 結束玩家狀態物件

  gameStarted = true; // 標記玩家已按下「開始玩」，正式進入場景移動模式
} // 結束玩家生成函式

// 取得玩家目前所在的平台或橋樑名稱（供右上角資訊框顯示）
function getPlayerCurrentAreaName() { // 開始定義取得所在區域名稱函式
  if (!playerObj) return '尚未進入場景'; // 若玩家尚未建立則回傳預設文字
  const x = playerObj.pos.x; // 取得玩家 X 座標
  const z = playerObj.pos.z; // 取得玩家 Z 座標
  for (let b of walkableBounds) { // 檢查玩家座標落在哪一個平台或橋樑矩形內
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) { // 符合邊界
      return b.areaName; // 回傳該平台或橋樑名稱
    } // 結束比對
  } // 結束迴圈
  return '平台邊緣'; // 預設回傳
} // 結束取得所在區域名稱函式

// 建立滑鼠點擊地面時的目標光圈指示器
function createTargetMarker() { // 開始定義目標指示光圈函式
  const ringGeo = new THREE.RingGeometry(0.25, 0.42, 24); // 建立圓環幾何體
  ringGeo.rotateX(-Math.PI / 2); // 水平貼齊地面
  const ringMat = new THREE.MeshBasicMaterial({ // 建立亮藍色發光材質
    color: 0x0ea5e9, // 天藍色指示圈
    side: THREE.DoubleSide, // 雙面可見
    transparent: true, // 啟用透明度
    opacity: 0.85 // 設定透明度
  }); // 結束材質設定
  targetMarker = new THREE.Mesh(ringGeo, ringMat); // 建立指示光圈網格
  targetMarker.position.y = 0.06; // 稍微高於地面避免閃爍
  targetMarker.visible = false; // 預設隱藏，點擊移動時才顯示
  scene.add(targetMarker); // 將指示光圈加入場景中
} // 結束目標指示光圈函式

// 檢查指定 (x, z) 座標是否位於可行走的平台或橋面上（防止走入水面）
function isPointOnWalkableSurface(x, z) { // 開始定義可行走地面檢查函式
  for (let b of walkableBounds) { // 逐一檢查所有平台與橋面的可行走矩形邊界
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) { // 若座標落在任一可行走矩形內
      return true; // 回傳 true 表示此處是安全的陸地或橋面
    } // 結束邊界比對
  } // 結束可行走邊界迴圈
  return false; // 若不在任何平台或橋面上（即為水面），回傳 false
} // 結束可行走地面檢查函式

// 檢查指定 (x, z) 座標是否與靜態障礙物（樹、長椅、路燈、房屋）或動態 NPC（路人、腳踏車）發生碰撞
function isCollidingWithObstacles(x, z, playerRadius) { // 開始定義障礙物碰撞檢查函式
  for (let obs of staticObstacles) { // 逐一走訪所有靜態障礙物
    const dx = x - obs.x; // 計算 X 軸距離差
    const dz = z - obs.z; // 計算 Z 軸距離差
    const minDist = playerRadius + obs.radius; // 計算兩者中心允許的最短安全距離
    if (dx * dx + dz * dz < minDist * minDist) { // 若實際距離小於安全距離
      return true; // 回傳 true 表示發生碰撞
    } // 結束距離判斷
  } // 結束靜態障礙物迴圈

  for (let npc of pedestrians) { // 逐一走訪所有動態 NPC
    const npcPos = npc.mesh.position; // 取得 NPC 當前 3D 座標
    const dx = x - npcPos.x; // 計算 X 軸距離差
    const dz = z - npcPos.z; // 計算 Z 軸距離差
    const npcRadius = npc.isBike ? 0.65 : 0.42; // 騎腳踏車的 NPC 碰撞半徑較大
    const minDist = playerRadius + npcRadius; // 計算安全距離
    if (dx * dx + dz * dz < minDist * minDist) { // 若與 NPC 距離過近
      return true; // 回傳 true 表示發生碰撞
    } // 結束距離判斷
  } // 結束動態 NPC 迴圈

  return false; // 未與任何物體碰撞，回傳 false
} // 結束障礙物碰撞檢查函式

// 處理玩家滑鼠左鍵點擊場景，透過射線檢測設定新移動目標點
function handleSceneClick(mouseX, mouseY) { // 開始定義場景點擊處理函式
  if (!gameStarted || !playerObj || !threeCamera || activeStamp !== null) return; // 若未開始或正在答題中則忽略點擊

  const ndcX = (mouseX / window.innerWidth) * 2 - 1; // 計算標準化 X 座標
  const ndcY = -(mouseY / window.innerHeight) * 2 + 1; // 計算標準化 Y 座標

  const raycaster = new THREE.Raycaster(); // 建立 Three.js 射線投射器
  raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), threeCamera); // 從攝影機穿過滑鼠游標發射射線

  const intersects = raycaster.intersectObjects(walkableMeshes, false); // 僅針對可行走的平台與橋面網格檢測交點

  if (intersects.length > 0) { // 若玩家確實點擊在平台或橋面上
    const hitPoint = intersects[0].point; // 取得第一個交點的 3D 世界座標

    if (isPointOnWalkableSurface(hitPoint.x, hitPoint.z)) { // 確認落點不是水面邊緣外
      playerObj.targetPos.set(hitPoint.x, 0, hitPoint.z); // 設定玩家新的移動目標點
      playerObj.isMoving = true; // 啟動玩家移動狀態

      if (targetMarker) { // 顯示並移動地面目標指示光圈
        targetMarker.position.set(hitPoint.x, 0.06, hitPoint.z); // 將光圈移至點擊位置
        targetMarker.visible = true; // 顯示光圈
      } // 結束光圈顯示設定
    } // 結束可行走落點確認
  } // 結束射線交點判斷
} // 結束場景點擊處理函式

// 建立多位不同外觀與行為（多點巡迴走路 / 騎腳踏車）的 NPC 可愛公仔
function createMovers() { // 開始定義 NPC 動態角色建立函式
  const walker1 = createChibiCharacter({ // 建立第一位 NPC 走路公仔
    shirtColor: 0xef4444, pantsColor: 0x1e3a8a, hairColor: 0x451a03, // 上衣、褲子與髮色
    hasHat: true, hatColor: 0xfacc15, hasBackpack: true, backpackColor: 0x0284c7, // 帽子與背包
    hasPet: true, petColor: 0xf59e0b, hasBike: false // 寵物與步行模式
  }); // 結束 NPC 1 外觀設定
  pedestrians.push({ // 將 NPC 1 加入陣列
    mesh: walker1, isBike: false, // 綁定模型
    waypoints: [ // 定義多點路徑陣列
      new THREE.Vector3(-12.5, 0, -9.0), new THREE.Vector3(-7.0, 0, -8.0), // 平台 1 到橋口
      new THREE.Vector3(7.0, 0, -8.0), new THREE.Vector3(12.5, 0, -8.5), // 過橋到平台 2
      new THREE.Vector3(7.0, 0, -8.0), new THREE.Vector3(-7.0, 0, -8.0) // 折返回平台 1
    ], // 結束路徑點
    currentIdx: 0, progress: 0, speed: 2.2 // 初始索引、進度與速度
  }); // 結束 NPC 1 設定

  const walker2 = createChibiCharacter({ // 建立第二位 NPC 走路公仔
    shirtColor: 0xa855f7, pantsColor: 0x334155, hairColor: 0xfbbf24, // 上衣、褲子與髮色
    hasHat: false, hasBackpack: true, backpackColor: 0xf43f5e, // 無帽有背包
    hasPet: false, hasBike: false // 無寵物步行模式
  }); // 結束 NPC 2 外觀設定
  pedestrians.push({ // 將 NPC 2 加入陣列
    mesh: walker2, isBike: false, // 綁定模型
    waypoints: [ // 定義平台 2 到平台 3 散步路線
      new THREE.Vector3(13.0, 0, -5.5), new THREE.Vector3(11.0, 0, -2.0), // 平台 2 到第二座橋
      new THREE.Vector3(11.0, 0, 6.5), new THREE.Vector3(13.5, 0, 13.5), // 過橋到平台 3
      new THREE.Vector3(8.5, 0, 13.5), new THREE.Vector3(11.0, 0, 6.5), new THREE.Vector3(11.0, 0, -2.0) // 巡迴返回
    ], // 結束路徑點
    currentIdx: 0, progress: 0.2, speed: 2.0 // 初始索引、進度與速度
  }); // 結束 NPC 2 設定

  const cyclist1 = createChibiCharacter({ // 建立第一位 NPC 騎腳踏車公仔
    shirtColor: 0x3b82f6, pantsColor: 0x1e293b, hairColor: 0xea580c, // 上衣、褲子與髮色
    hasHat: false, hasBackpack: true, backpackColor: 0xfacc15, // 有背包
    hasPet: false, hasBike: true, bikeColor: 0xe11d48 // 紅色腳踏車
  }); // 結束 NPC 3 外觀設定
  pedestrians.push({ // 將 NPC 3 加入陣列
    mesh: cyclist1, isBike: true, // 綁定模型
    waypoints: [new THREE.Vector3(-13.0, 0, -7.2), new THREE.Vector3(13.0, 0, -7.2)], // 橫跨第一座橋
    currentIdx: 0, progress: 0.3, speed: 4.0 // 初始索引、進度與速度
  }); // 結束 NPC 3 設定

  const cyclist2 = createChibiCharacter({ // 建立第二位 NPC 騎腳踏車公仔
    shirtColor: 0xf59e0b, pantsColor: 0x0f172a, hairColor: 0x3b2f2f, // 上衣、褲子與髮色
    hasHat: true, hatColor: 0x0284c7, hasBackpack: false, // 戴藍帽子
    hasPet: false, hasBike: true, bikeColor: 0x10b981 // 綠色腳踏車
  }); // 結束 NPC 4 外觀設定
  pedestrians.push({ // 將 NPC 4 加入陣列
    mesh: cyclist2, isBike: true, // 綁定模型
    waypoints: [new THREE.Vector3(10.2, 0, -9.0), new THREE.Vector3(10.2, 0, 14.0)], // 橫跨第二座橋
    currentIdx: 0, progress: 0.6, speed: 4.2 // 初始索引、進度與速度
  }); // 結束 NPC 4 設定
} // 結束 NPC 動態角色建立函式

// 紀錄上一幀的時間（用於計算精確的 deltaTime 實現等速移動）
let lastAnimTime = 0; // 上一幀時間戳（秒）

// 更新玩家移動（含水面邊界、障礙物滑動碰撞、集章點靠近觸發）及所有 NPC 動畫
function updateSceneAnimation(timeSec) { // 開始定義場景動畫更新函式
  const dt = lastAnimTime === 0 ? 0.016 : Math.min(timeSec - lastAnimTime, 0.1); // 計算兩幀之間的時間差（秒）
  lastAnimTime = timeSec; // 更新上一幀時間戳

  // 1. 更新 NPC 路人與腳踏車動畫
  pedestrians.forEach((p, idx) => { // 逐一更新每一位 NPC
    const pts = p.waypoints; // 取得此 NPC 的路徑點陣列
    const startPt = pts[p.currentIdx]; // 取得目前起點
    const endPt = pts[(p.currentIdx + 1) % pts.length]; // 取得目前終點

    const segmentDist = startPt.distanceTo(endPt); // 計算起點到終點距離
    const stepProgress = segmentDist > 0 ? (p.speed * dt) / segmentDist : 1; // 計算本幀推進比例
    p.progress += stepProgress; // 累加路徑進度

    if (p.progress >= 1.0) { // 若已走到目前目標點
      p.progress = 0.0; // 重置進度
      p.currentIdx = (p.currentIdx + 1) % pts.length; // 切換到下一個路徑點
    } // 結束路徑點切換

    const currStart = pts[p.currentIdx]; // 目前起點
    const currEnd = pts[(p.currentIdx + 1) % pts.length]; // 目前終點
    p.mesh.position.lerpVectors(currStart, currEnd, p.progress); // 線性插值更新 NPC 座標
    p.mesh.lookAt(currEnd); // 讓 NPC 面向前進方向

    const { leftShoulder, rightShoulder, leftHip, rightHip, bodyRig, petMesh } = p.mesh.userData; // 解構關節參考

    if (p.isBike) { // 若為騎腳踏車 NPC
      const pedalPhase = timeSec * 10 + idx; // 計算踩踏週期
      leftShoulder.rotation.x = -1.15 + Math.sin(pedalPhase) * 0.03; // 左手穩握把手
      rightShoulder.rotation.x = -1.15 - Math.sin(pedalPhase) * 0.03; // 右手穩握把手
      const pedalAngle = Math.sin(pedalPhase) * 0.55; // 踩踏擺動角
      leftHip.rotation.x = -0.65 + pedalAngle; // 左腳踩踏
      rightHip.rotation.x = -0.65 - pedalAngle; // 右腳交替踩踏
    } else { // 若為步行 NPC
      const walkPhase = timeSec * 8.5 + idx * 1.3; // 計算走路擺動週期
      const swingAngle = Math.sin(walkPhase) * 0.65; // 擺動角度
      leftHip.rotation.x = swingAngle; // 左腳擺動
      rightHip.rotation.x = -swingAngle; // 右腳正負相反
      leftShoulder.rotation.x = -swingAngle; // 左手與左腳相反
      rightShoulder.rotation.x = swingAngle; // 右手與右腳相反
      bodyRig.position.y = Math.abs(Math.sin(walkPhase)) * 0.05; // 身體微幅起伏
      if (petMesh) { // 若有小寵物
        petMesh.position.y = Math.abs(Math.sin(walkPhase * 1.2)) * 0.06; // 寵物小跑步起伏
      } // 結束寵物動畫
    } // 結束 NPC 動畫分支
  }); // 結束所有 NPC 迴圈

  // 2. 更新玩家移動、碰撞檢測與集章點觸發（若正在回答考題 activeStamp !== null，則暫停移動）
  if (gameStarted && playerObj && playerObj.mesh) { // 確認已按下開始玩且玩家角色已生成
    const { leftShoulder, rightShoulder, leftHip, rightHip, bodyRig, petMesh } = playerObj.mesh.userData; // 取得玩家關節參考

    if (playerObj.isMoving && activeStamp === null) { // 若玩家正在前往目標點且未在答題中
      const toTarget = new THREE.Vector3().subVectors(playerObj.targetPos, playerObj.pos); // 計算指向目標點的向量
      toTarget.y = 0; // 忽略高度差
      const dist = toTarget.length(); // 計算距離目標點的剩餘長度

      if (dist <= 0.08) { // 若已非常接近目標點
        playerObj.isMoving = false; // 停止移動
        if (targetMarker) targetMarker.visible = false; // 隱藏地面指示光圈
      } else { // 尚未抵達目標點，計算下一步位移
        const moveStep = Math.min(playerObj.speed * dt, dist); // 計算本幀移動步長
        const dir = toTarget.clone().normalize(); // 取得單位方向向量

        const lookTarget = new THREE.Vector3(playerObj.pos.x + dir.x, 0, playerObj.pos.z + dir.z); // 計算朝向點
        playerObj.mesh.lookAt(lookTarget); // 轉向目標方向

        const nextX = playerObj.pos.x + dir.x * moveStep; // 預估下一步 X 座標
        const nextZ = playerObj.pos.z + dir.z * moveStep; // 預估下一步 Z 座標

        let movedAny = false; // 標記本幀是否成功移動

        // 嘗試更新 X 軸位置（確認不落水且不撞到樹、人、物品、房屋）
        if (isPointOnWalkableSurface(nextX, playerObj.pos.z) && !isCollidingWithObstacles(nextX, playerObj.pos.z, playerObj.radius)) { // 檢查 X 方向合法性
          playerObj.pos.x = nextX; // 更新玩家 X 座標
          movedAny = true; // 標記有移動
        } // 結束 X 軸檢測

        // 嘗試更新 Z 軸位置（確認不落水且不撞到樹、人、物品、房屋）
        if (isPointOnWalkableSurface(playerObj.pos.x, nextZ) && !isCollidingWithObstacles(playerObj.pos.x, nextZ, playerObj.radius)) { // 檢查 Z 方向合法性
          playerObj.pos.z = nextZ; // 更新玩家 Z 座標
          movedAny = true; // 標記有移動
        } // 結束 Z 軸檢測

        playerObj.mesh.position.copy(playerObj.pos); // 同步更新玩家 3D 模型座標

        if (!movedAny) { // 若前方完全被水面邊界或障礙物擋住無法前進
          playerObj.isMoving = false; // 自動停下腳步避免原地空走
          if (targetMarker) targetMarker.visible = false; // 隱藏目標光圈
        } else { // 成功前進時播放自然走路擺動動畫
          const walkPhase = timeSec * 11; // 計算玩家走路擺動相位
          const swingAngle = Math.sin(walkPhase) * 0.7; // 計算四肢擺動角度
          leftHip.rotation.x = swingAngle; // 左腳前後擺動
          rightHip.rotation.x = -swingAngle; // 右腳正負相反
          leftShoulder.rotation.x = -swingAngle; // 左手與左腳相反
          rightShoulder.rotation.x = swingAngle; // 右手與右腳相反
          bodyRig.position.y = Math.abs(Math.sin(walkPhase)) * 0.06; // 身體輕微上下彈跳
          if (petMesh) { // 若玩家有帶著小寵物
            petMesh.position.y = Math.abs(Math.sin(walkPhase * 1.2)) * 0.07; // 寵物開心小跑步
          } // 結束寵物彈跳
        } // 結束移動與動畫判斷
      } // 結束抵達與前進判斷
    } else { // 當玩家站立靜止或答題中，平滑將四肢歸零恢復自然站姿
      leftHip.rotation.x *= 0.82; // 左腳平滑回正
      rightHip.rotation.x *= 0.82; // 右腳平滑回正
      leftShoulder.rotation.x *= 0.82; // 左手平滑回正
      rightShoulder.rotation.x *= 0.82; // 右手平滑回正
      bodyRig.position.y *= 0.82; // 身體高度平滑回正
      if (petMesh) petMesh.position.y *= 0.82; // 寵物高度平滑回正
    } // 結束玩家靜止回正判斷

    // 3. 檢查玩家是否走進任何尚未完成的「空心橘色集章點」範圍內（半徑 0.95 內）
    stampSpots.forEach((spot) => { // 逐一檢查 5 個集章點
      const dx = playerObj.pos.x - spot.x; // 計算玩家與集章點 X 距離差
      const dz = playerObj.pos.z - spot.z; // 計算玩家與集章點 Z 距離差
      const distSq = dx * dx + dz * dz; // 計算距離平方

      if (distSq < 0.95 * 0.95) { // 若玩家已踩進集章點圓圈範圍內
        if (!spot.solved && !spot.cooldown && activeStamp === null) { // 尚未答對、無冷卻且目前無開啟考題
          playerObj.isMoving = false; // 讓玩家停下腳步專心答題
          if (targetMarker) targetMarker.visible = false; // 隱藏移動光圈
          if (typeof openMathQuizModal === 'function') { // 呼叫 sketch.js 的彈出數學選擇題方框函式
            openMathQuizModal(spot); // 開啟此集章點的四選一數學題
          } // 結束函式存在檢查
        } // 結束觸發條件判斷
      } else if (distSq > 1.35 * 1.35) { // 當玩家離開該集章點一段距離後
        spot.cooldown = false; // 解除冷卻狀態（下次再踩進來時可再次觸發題目）
      } // 結束距離判斷
    }); // 結束集章點檢測迴圈
  } // 結束玩家狀態更新

  if (targetMarker && targetMarker.visible) { // 讓目標指示光圈產生呼吸縮放微動畫
    const pulse = 1 + Math.sin(timeSec * 8) * 0.15; // 計算縮放倍率
    targetMarker.scale.set(pulse, pulse, 1); // 套用縮放效果
  } // 結束光圈動畫
} // 結束場景動畫更新函式

// 根據目前的旋轉角度（cameraYaw, cameraPitch）與縮放倍率（viewSize）更新透視攝影機
function updateCameraPosition() { // 開始定義攝影機位置更新函式
  if (!threeCamera) return; // 若攝影機尚未建立則直接返回
  const dist = baseDistance / viewSize; // 根據滾輪調整的 viewSize 計算實際攝影機距離
  const horizontalDist = dist * Math.cos(cameraPitch); // 計算攝影機在水平面上的投影半徑
  threeCamera.position.x = horizontalDist * Math.sin(cameraYaw); // 計算攝影機 X 座標
  threeCamera.position.y = dist * Math.sin(cameraPitch); // 計算攝影機 Y 高度
  threeCamera.position.z = horizontalDist * Math.cos(cameraYaw); // 計算攝影機 Z 座標
  threeCamera.lookAt(2, 0, 0); // 讓攝影機始終對準三座平台的視覺中心點 (2, 0, 0)
} // 結束攝影機位置更新函式

// 渲染 3D 場景的畫面函式（由 sketch.js 的 draw 呼叫）
function renderThreeScene() { // 開始定義場景渲染函式
  if (renderer && scene && threeCamera) { // 確認渲染器、場景與攝影機皆已就緒
    renderer.render(scene, threeCamera); // 執行 Three.js 畫面渲染
  } // 結束狀態確認
} // 結束場景渲染函式