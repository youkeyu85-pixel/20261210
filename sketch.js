// 宣告紀錄滑鼠按下與前一次座標的變數（用於區分「點擊移動」與「拖曳旋轉」）
let prevMouseX = 0; // 紀錄上一幀滑鼠的 X 座標
let prevMouseY = 0; // 紀錄上一幀滑鼠的 Y 座標
let pressMouseX = 0; // 紀錄滑鼠剛按下瞬間的 X 座標
let pressMouseY = 0; // 紀錄滑鼠剛按下瞬間的 Y 座標
let isDraggingCamera = false; // 標記本次滑鼠按下是否已進入拖曳旋轉模式

// 宣告 p5.js 開局角色設定介面控制項變數
let p5Canvas; // p5.js 透明覆蓋層 2D 畫布
let nameInput; // 玩家暱稱輸入框
let shirtPicker; // 上衣顏色選擇器
let hairPicker; // 頭髮顏色選擇器
let hatCheckbox; // 是否戴帽子勾選框
let backpackCheckbox; // 是否背背包勾選框
let petCheckbox; // 是否帶著寵物勾選框
let startButton; // 「開始玩」按鈕
let reEditButton; // 右上角資訊框內的「重新設定」小按鈕

// 宣告多人聊天室原生 DOM 參考與訊息紀錄陣列
let chatBoxEl = null; // 聊天室整體外框元素
let chatHeaderEl = null; // 聊天室標題列元素
let chatLogEl = null; // 可捲動的歷史對話紀錄元素
let chatInputEl = null; // 多人聊天輸入框元素
let chatSendBtnEl = null; // 多人聊天送出按鈕元素
let chatMessages = []; // 儲存多人聊天室歷史訊息陣列（最多保留 30 則）
let lastIncomingSig = ''; // 防止同一則訊息被重複推播兩次

// 宣告數學選擇題彈窗控制項與答題狀態變數
let quizOptionButtons = []; // 存放 4 個選擇題選項按鈕的陣列
let quizCloseButton; // 考題視窗關閉／繼續前進按鈕
let quizFeedbackState = 'none'; // 答題回饋狀態：'none'、'correct'、'wrong'
let celebrationDismissed = false; // 標記玩家是否已關閉「全部答對完成訊息」慶祝視窗
let closeCelebrationBtn; // 關閉全部完成慶祝視窗的按鈕

// 宣告多人連線狀態變數（使用 mp.js）
let mpConnected = false; // 標記是否已呼叫 MP.connect
let mpStatusText = '連線中...'; // 顯示多人連線狀態文字
let onlinePlayerCount = 1; // 目前在線人數（含自己至少 1 人）
let latestMpMessage = ''; // 儲存最近收到的訊息摘要

// 將一則訊息加入左下角多人聊天室視窗並自動捲動到最底部
function appendChatRoomMessage(sender, text, isSystem = false, dedupKey = '') { // 開始定義新增聊天訊息函式
  if (dedupKey) { // 若有提供去重鍵值
    if (dedupKey === lastIncomingSig) return; // 略過重複推送的同一則訊息
    lastIncomingSig = dedupKey; // 更新最近一筆鍵值
  } // 結束去重判斷

  const timeStr = new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }); // 取得時:分時間戳
  chatMessages.push({ sender, text, timeStr, isSystem }); // 推入訊息紀錄陣列
  if (chatMessages.length > 30) { // 最多保留最近 30 則訊息
    chatMessages.shift(); // 移除最舊一則
  } // 結束數量上限判斷

  latestMpMessage = isSystem ? text : `${sender}：${text}`; // 同步更新最新訊息摘要

  if (!chatLogEl) return; // 若聊天室 DOM 尚未建立則先返回

  const lineEl = document.createElement('div'); // 建立單則訊息列
  lineEl.style.marginBottom = '6px'; // 底部間距
  lineEl.style.lineHeight = '1.4'; // 行高
  lineEl.style.wordBreak = 'break-word'; // 自動換行避免長字溢出

  if (isSystem) { // 系統或連線通知樣式
    lineEl.style.color = '#0284c7'; // 亮藍色文字
    lineEl.style.fontWeight = 'bold'; // 粗體
    lineEl.textContent = `[${timeStr}] ${text}`; // 填入系統文字
  } else { // 一般玩家聊天訊息樣式
    const nameSpan = document.createElement('span'); // 暱稱標籤
    nameSpan.style.fontWeight = 'bold'; // 粗體
    nameSpan.style.color = '#0f172a'; // 深炭灰
    nameSpan.textContent = `${sender} `; // 暱稱

    const timeSpan = document.createElement('span'); // 時間標籤
    timeSpan.style.fontSize = '11px'; // 小字體
    timeSpan.style.color = '#94a3b8'; // 淺灰色
    timeSpan.textContent = `(${timeStr})：`; // 時間格式

    const msgSpan = document.createElement('span'); // 訊息內容標籤
    msgSpan.style.color = '#334155'; // 內文深灰
    msgSpan.textContent = text; // 安全填入純文字

    lineEl.appendChild(nameSpan); // 加入暱稱
    lineEl.appendChild(timeSpan); // 加入時間
    lineEl.appendChild(msgSpan); // 加入訊息內容
  } // 結束樣式分支

  chatLogEl.appendChild(lineEl); // 加入聊天紀錄容器
  while (chatLogEl.childNodes.length > 30) { // 同步限制 DOM 節點數量
    chatLogEl.removeChild(chatLogEl.firstChild); // 移除最舊節點
  } // 結束 DOM 節點清理
  chatLogEl.scrollTop = chatLogEl.scrollHeight; // 自動捲動到最新訊息底部
} // 結束新增聊天訊息函式

// 更新聊天室標題列的在線人數與連線狀態
function updateChatHeaderStatus() { // 開始定義更新聊天室標題列函式
  if (!chatHeaderEl) return; // 安全防呆
  chatHeaderEl.textContent = `💬 多人聊天室（${mpStatusText}｜在線 ${onlinePlayerCount} 人）`; // 更新標題文字
} // 結束更新聊天室標題列函式

// 連線至全班共用伺服器（使用 MP.connect、MP.on('players')、MP.on('chat')、MP.onMessage）
function initMultiplayer(playerProfile = null) { // 開始定義多人連線初始化函式
  try { // 包覆連線與事件註冊避免任何外部函式庫例外中斷畫面
    if (typeof MP === 'undefined') { // 若 mp.js 尚未載入
      mpStatusText = '未載入 mp.js'; // 更新狀態文字
      updateChatHeaderStatus(); // 同步更新聊天室標題
      appendChatRoomMessage('系統', '找不到 mp.js，請確認網路或伺服器憑證狀態。', true); // 顯示提示
      return; // 直接返回
    } // 結束 mp.js 存在檢查

    const payload = playerProfile // 若有提供角色設定則一併帶入
      ? {
          nickname: playerProfile.nickname,
          shirtColor: playerProfile.shirtColor,
          hairColor: playerProfile.hairColor,
          hasHat: playerProfile.hasHat,
          hasBackpack: playerProfile.hasBackpack,
          hasPet: playerProfile.hasPet
        }
      : { nickname: '小島探險家' };

    if (!mpConnected && typeof MP.connect === 'function') { // 首次呼叫 MP.connect
      MP.connect(SERVER_URL, payload); // 連線至全班共用伺服器
      mpConnected = true; // 標記已連線
      mpStatusText = '已連線'; // 更新狀態
      updateChatHeaderStatus(); // 更新聊天室標題
      appendChatRoomMessage('系統', '已連線至全班共用伺服器，歡迎聊天！', true); // 顯示連線成功訊息

      if (typeof MP.on === 'function') { // 註冊 players 與 chat 事件監聽
        MP.on('players', (playersData) => { // 收到全班玩家列表更新
          const selfId = MP.id || MP.selfId || null; // 嘗試取得本機 ID
          if (typeof syncRemotePlayers === 'function') { // 同步 3D 場景中的其他同學角色
            syncRemotePlayers(playersData, selfId); // 更新遠端玩家
          } // 結束場景同步

          if (Array.isArray(playersData)) { // 若為陣列
            onlinePlayerCount = Math.max(1, playersData.length); // 更新人數
          } else if (playersData && typeof playersData === 'object') { // 若為物件字典
            onlinePlayerCount = Math.max(1, Object.keys(playersData).length); // 更新人數
          } // 結束人數統計
          updateChatHeaderStatus(); // 更新聊天室標題人數
        }); // 結束 MP.on('players')

        MP.on('chat', (data) => { // 監聽 chat 事件
          if (!data) return; // 忽略空資料
          if (typeof data === 'string') { // 純字串
            const parts = data.split('：'); // 拆出暱稱與內容
            if (parts.length >= 2) {
              appendChatRoomMessage(parts[0], parts.slice(1).join('：'), false, `chat:${data}`);
            } else {
              appendChatRoomMessage('同學', data, false, `chat:${data}`);
            }
          } else if (data.text || data.message) { // 物件格式
            const sender = data.sender || data.nickname || data.name || '同學';
            const content = data.text || data.message;
            appendChatRoomMessage(sender, content, false, `chat:${sender}:${content}`);
          } // 結束格式判斷
        }); // 結束 MP.on('chat')
      } // 結束 MP.on 註冊

      if (typeof MP.onMessage === 'function') { // 註冊自訂訊息監聽
        MP.onMessage((msg) => { // 收到其他同學訊息
          if (!msg) return; // 忽略空訊息
          if (typeof msg === 'string') { // 字串訊息
            appendChatRoomMessage('同學', msg, false, `msg:${msg}`);
          } else if (msg.type === 'chat' && msg.text) { // 聊天事件
            appendChatRoomMessage(msg.sender || '同學', msg.text, false, `msg:${msg.sender || '同學'}:${msg.text}`);
          } else if (msg.type === 'stamp_solved') { // 集章完成廣播
            appendChatRoomMessage(
              '系統',
              `🎉 ${msg.nickname || '同學'} 完成了第 ${msg.spotId} 個集章點（${msg.solvedCount}/${msg.totalCount}）！`,
              true,
              `stamp:${msg.nickname}:${msg.spotId}:${msg.solvedCount}`
            );
          } else if (msg.text) { // 其他含 text 的訊息
            appendChatRoomMessage(msg.sender || '同學', msg.text, false, `msg:${msg.sender || '同學'}:${msg.text}`);
          } // 結束訊息格式判斷
        }); // 結束 MP.onMessage
      } // 結束 MP.onMessage 註冊
    } else if (playerProfile && typeof MP.progress === 'function') { // 已連線後更新玩家設定與進度
      const progressInfo = typeof getStampProgressInfo === 'function'
        ? getStampProgressInfo()
        : { solvedCount: 0, totalCount: 5, allCompleted: false };

      MP.progress({ // 同步角色設定與集章進度
        profile: payload,
        solvedCount: progressInfo.solvedCount,
        totalCount: progressInfo.totalCount,
        allCompleted: progressInfo.allCompleted
      }); // 結束 MP.progress
    } // 結束連線分支
  } catch (err) { // 捕捉連線異常不影響畫面渲染
    mpStatusText = '連線待確認'; // 更新狀態文字
    updateChatHeaderStatus(); // 更新標題
    appendChatRoomMessage('系統', '多人連線初始化遇到狀況，可先體驗單機或檢查主控台。', true); // 提示文字
  } // 結束 try...catch
} // 結束多人連線初始化函式

// 上報集章進度與廣播完成事件（使用 MP.progress、MP.send、MP.chat）
function syncMultiplayerProgress(spot = null) { // 開始定義集章進度同步函式
  try { // 包覆同步呼叫
    if (typeof MP === 'undefined') return; // 確認 MP 存在
    const progressInfo = typeof getStampProgressInfo === 'function'
      ? getStampProgressInfo()
      : { solvedCount: 0, totalCount: 5, allCompleted: false };

    const nick = (playerObj && playerObj.config && playerObj.config.nickname) || (nameInput && nameInput.value().trim()) || '小島探險家'; // 取得玩家暱稱

    if (typeof MP.progress === 'function') { // 呼叫 MP.progress 上報進度
      MP.progress({ // 傳送集章進度資料
        solvedCount: progressInfo.solvedCount,
        totalCount: progressInfo.totalCount,
        allCompleted: progressInfo.allCompleted,
        lastSpotId: spot ? spot.id : null
      }); // 結束 MP.progress
    } // 結束 MP.progress 呼叫

    if (spot && typeof MP.send === 'function') { // 呼叫 MP.send 傳送集章事件
      MP.send({ // 廣播答對集章點事件
        type: 'stamp_solved',
        nickname: nick,
        spotId: spot.id,
        solvedCount: progressInfo.solvedCount,
        totalCount: progressInfo.totalCount
      }); // 結束 MP.send
    } // 結束 MP.send 呼叫

    if (progressInfo.allCompleted) { // 全部完成時發送慶祝聊天訊息
      const cheerText = '已經完成全部 5 個集章挑戰！';
      appendChatRoomMessage('系統', `🏆 恭喜 ${nick} ${cheerText}`, true);
      if (typeof MP.chat === 'function') {
        MP.chat(`${nick}：${cheerText}`); // 呼叫 MP.chat 發送訊息
      }
    } // 結束全部完成廣播
  } catch (err) { // 忽略同步錯誤
  } // 結束 try...catch
} // 結束集章進度同步函式

// p5.js 的初始化設定函式（程式啟動時執行一次）
function setup() { // 開始定義 p5.js setup 函式
  p5Canvas = createCanvas(windowWidth, windowHeight); // 建立全螢幕 p5.js 畫布
  p5Canvas.position(0, 0); // 將畫布固定在視窗左上角 (0, 0)
  p5Canvas.style('z-index', '10'); // 設定層級為 10，使其疊加在 Three.js 3D 畫布上方
  p5Canvas.style('pointer-events', 'none'); // 讓畫布本身不阻擋滑鼠穿透，控制項則單獨開啟互動

  initThreeScene(); // 初始化 Three.js 3D 場景、平台、房屋、樹木、5 個集章點與 NPC 公仔
  createSetupBoxWidgets(); // 建立開局角色設定圓弧方框內的 p5.js 輸入控制項
  createChatRoomWidgets(); // 建立左下角完整多人聊天室視窗
  createQuizWidgets(); // 建立數學選擇題圓弧方框內的 4 個選項按鈕與關閉按鈕
  layoutAllWidgets(); // 計算並定位所有介面控制項的位置
  initMultiplayer(); // 啟動 mp.js 連線至全班共用伺服器
} // 結束 setup 函式

// 建立左下角完整多人聊天室視窗（原生 DOM 結構，確保穩定顯示與捲動）
function createChatRoomWidgets() { // 開始定義聊天室建立函式
  if (chatBoxEl && chatBoxEl.parentNode) { // 若已存在則先移除避免重複建立
    chatBoxEl.parentNode.removeChild(chatBoxEl); // 移除舊元素
  } // 結束清理

  chatBoxEl = document.createElement('div'); // 建立聊天室最外層容器
  chatBoxEl.style.position = 'fixed'; // 固定定位
  chatBoxEl.style.left = '20px'; // 左邊距 20px
  chatBoxEl.style.bottom = '20px'; // 下邊距 20px
  chatBoxEl.style.width = '310px'; // 寬度 310px
  chatBoxEl.style.height = '230px'; // 高度 230px
  chatBoxEl.style.background = 'rgba(255, 255, 255, 0.94)'; // 潔白微透明底色
  chatBoxEl.style.border = '2px solid #7dd3fc'; // 天藍色邊框
  chatBoxEl.style.borderRadius = '16px'; // 圓角卡片
  chatBoxEl.style.boxShadow = '0 6px 18px rgba(15, 23, 42, 0.16)'; // 柔和陰影
  chatBoxEl.style.display = 'flex'; // 垂直彈性排版
  chatBoxEl.style.flexDirection = 'column'; // 縱向排列標題、訊息列表、輸入列
  chatBoxEl.style.overflow = 'hidden'; // 裁切圓角超出部分
  chatBoxEl.style.zIndex = '25'; // 顯示在 3D 畫布與 HUD 上層

  chatHeaderEl = document.createElement('div'); // 建立標題列
  chatHeaderEl.textContent = `💬 多人聊天室（${mpStatusText}｜在線 ${onlinePlayerCount} 人）`; // 初始標題
  chatHeaderEl.style.fontFamily = '"Microsoft JhengHei", sans-serif'; // 字型
  chatHeaderEl.style.fontSize = '13.5px'; // 字體大小
  chatHeaderEl.style.fontWeight = 'bold'; // 粗體
  chatHeaderEl.style.color = '#0f172a'; // 深色文字
  chatHeaderEl.style.background = '#e0f2fe'; // 淺藍標題底色
  chatHeaderEl.style.padding = '8px 12px'; // 內邊距
  chatHeaderEl.style.borderBottom = '1px solid #bae6fd'; // 底部分隔線
  chatBoxEl.appendChild(chatHeaderEl); // 加入外框

  chatLogEl = document.createElement('div'); // 建立可捲動的歷史訊息區塊
  chatLogEl.style.flex = '1'; // 佔滿剩餘高度
  chatLogEl.style.overflowY = 'auto'; // 訊息過多時顯示垂直捲軸
  chatLogEl.style.padding = '8px 12px'; // 內邊距
  chatLogEl.style.fontFamily = '"Microsoft JhengHei", sans-serif'; // 字型
  chatLogEl.style.fontSize = '13px'; // 訊息字體大小
  chatLogEl.style.background = 'rgba(248, 250, 252, 0.85)'; // 淡灰白訊息背景
  chatBoxEl.appendChild(chatLogEl); // 加入外框

  const inputRowEl = document.createElement('div'); // 建立底部輸入列容器
  inputRowEl.style.display = 'flex'; // 水平彈性排版
  inputRowEl.style.gap = '6px'; // 輸入框與按鈕間距
  inputRowEl.style.padding = '8px'; // 內邊距
  inputRowEl.style.background = '#ffffff'; // 白底
  inputRowEl.style.borderTop = '1px solid #e2e8f0'; // 頂部分隔線

  chatInputEl = document.createElement('input'); // 建立聊天輸入框
  chatInputEl.type = 'text'; // 文字輸入
  chatInputEl.placeholder = '輸入訊息按 Enter 發送...'; // 提示文字
  chatInputEl.style.flex = '1'; // 自動填滿寬度
  chatInputEl.style.minWidth = '0'; // 防止 flex 項目撐破寬度
  chatInputEl.style.fontFamily = '"Microsoft JhengHei", sans-serif'; // 字型
  chatInputEl.style.fontSize = '13px'; // 字體大小
  chatInputEl.style.padding = '6px 10px'; // 內邊距
  chatInputEl.style.border = '1.5px solid #cbd5e1'; // 淺灰邊框
  chatInputEl.style.borderRadius = '8px'; // 圓角
  chatInputEl.style.outline = 'none'; // 移除預設聚焦框

  chatSendBtnEl = document.createElement('button'); // 建立送出按鈕
  chatSendBtnEl.type = 'button'; // 按鈕類型
  chatSendBtnEl.textContent = '送出'; // 按鈕文字
  chatSendBtnEl.style.fontFamily = '"Microsoft JhengHei", sans-serif'; // 字型
  chatSendBtnEl.style.fontSize = '13px'; // 字體大小
  chatSendBtnEl.style.fontWeight = 'bold'; // 粗體
  chatSendBtnEl.style.color = '#ffffff'; // 白字
  chatSendBtnEl.style.background = '#0284c7'; // 亮藍底色
  chatSendBtnEl.style.border = 'none'; // 無邊框
  chatSendBtnEl.style.borderRadius = '8px'; // 圓角
  chatSendBtnEl.style.padding = '0 14px'; // 左右內距
  chatSendBtnEl.style.cursor = 'pointer'; // 手形游標

  const sendChatMessage = () => { // 發送聊天訊息處理函式
    const text = chatInputEl.value.trim(); // 取得輸入內容並去頭尾空白
    if (!text) return; // 空訊息不送出
    const nick = (playerObj && playerObj.config && playerObj.config.nickname) || (nameInput && nameInput.value().trim()) || '小島探險家'; // 取得目前暱稱

    appendChatRoomMessage(nick, text, false); // 立即顯示在自己的聊天室紀錄中

    try { // 安全呼叫 mp.js 方法
      if (typeof MP !== 'undefined' && typeof MP.chat === 'function') { // 呼叫 mp.js 的 MP.chat
        MP.chat(`${nick}：${text}`); // 發送聊天訊息至全班頻道
      } // 結束 MP.chat 呼叫
      if (typeof MP !== 'undefined' && typeof MP.send === 'function') { // 同步透過 MP.send 廣播結構化訊息
        MP.send({ type: 'chat', sender: nick, text: text }); // 傳送訊息事件
      } // 結束 MP.send
    } catch (err) { // 忽略發送例外
    } // 結束 try...catch

    chatInputEl.value = ''; // 清空輸入框
  }; // 結束發送處理

  chatSendBtnEl.addEventListener('click', sendChatMessage); // 點擊送出按鈕發送
  chatInputEl.addEventListener('keydown', (e) => { // 監聽 Enter 鍵
    if (e.key === 'Enter') { // 按下 Enter
      e.preventDefault(); // 防止預設行為
      sendChatMessage(); // 發送訊息
    } // 結束 Enter 判斷
  }); // 結束鍵盤事件

  inputRowEl.appendChild(chatInputEl); // 加入輸入框
  inputRowEl.appendChild(chatSendBtnEl); // 加入送出按鈕
  chatBoxEl.appendChild(inputRowEl); // 加入輸入列
  document.body.appendChild(chatBoxEl); // 掛載到 body
} // 結束聊天室建立函式

// 建立開局設定圓弧方框內的 p5.js 表單控制項
function createSetupBoxWidgets() { // 開始定義開局控制項建立函式
  nameInput = createInput('小島探險家'); // 建立預設文字為「小島探險家」的輸入框
  nameInput.attribute('maxlength', '12'); // 限制最多輸入 12 個字元
  nameInput.style('font-family', '"Microsoft JhengHei", sans-serif'); // 設定繁體中文字型
  nameInput.style('font-size', '14px'); // 設定字體大小
  nameInput.style('padding', '6px 10px'); // 設定內邊距
  nameInput.style('border', '2px solid #cbd5e1'); // 設定淺灰邊框
  nameInput.style('border-radius', '8px'); // 設定圓角邊框
  nameInput.style('outline', 'none'); // 移除聚焦外框
  nameInput.style('z-index', '20'); // 確保顯示在畫布最上層

  shirtPicker = createColorPicker('#ff6b6b'); // 建立預設珊瑚紅色的上衣顏色選擇器
  shirtPicker.style('border', 'none'); // 移除預設邊框
  shirtPicker.style('background', 'transparent'); // 透明背景
  shirtPicker.style('cursor', 'pointer'); // 手形游標
  shirtPicker.style('z-index', '20'); // 顯示在最上層

  hairPicker = createColorPicker('#3b2f2f'); // 建立預設深棕色的頭髮顏色選擇器
  hairPicker.style('border', 'none'); // 移除預設邊框
  hairPicker.style('background', 'transparent'); // 透明背景
  hairPicker.style('cursor', 'pointer'); // 手形游標
  hairPicker.style('z-index', '20'); // 顯示在最上層

  hatCheckbox = createCheckbox(' 戴遮陽帽', true); // 預設勾選戴帽子
  hatCheckbox.style('font-family', '"Microsoft JhengHei", sans-serif'); // 設定字型
  hatCheckbox.style('font-size', '14px'); // 設定字體大小
  hatCheckbox.style('color', '#1e293b'); // 設定深色文字
  hatCheckbox.style('cursor', 'pointer'); // 手形游標
  hatCheckbox.style('z-index', '20'); // 顯示在最上層

  backpackCheckbox = createCheckbox(' 背小背包', true); // 預設勾選背背包
  backpackCheckbox.style('font-family', '"Microsoft JhengHei", sans-serif'); // 設定字型
  backpackCheckbox.style('font-size', '14px'); // 設定字體大小
  backpackCheckbox.style('color', '#1e293b'); // 設定深色文字
  backpackCheckbox.style('cursor', 'pointer'); // 手形游標
  backpackCheckbox.style('z-index', '20'); // 顯示在最上層

  petCheckbox = createCheckbox(' 帶小寵物', true); // 預設勾選帶寵物
  petCheckbox.style('font-family', '"Microsoft JhengHei", sans-serif'); // 設定字型
  petCheckbox.style('font-size', '14px'); // 設定字體大小
  petCheckbox.style('color', '#1e293b'); // 設定深色文字
  petCheckbox.style('cursor', 'pointer'); // 手形游標
  petCheckbox.style('z-index', '20'); // 顯示在最上層

  startButton = createButton('開始玩'); // 建立按鈕並顯示「開始玩」
  startButton.style('font-family', '"Microsoft JhengHei", sans-serif'); // 設定字型
  startButton.style('font-size', '16px'); // 設定字體大小
  startButton.style('font-weight', 'bold'); // 設定粗體字
  startButton.style('color', '#ffffff'); // 設定白色文字
  startButton.style('background', '#0284c7'); // 設定亮藍色按鈕底色
  startButton.style('border', 'none'); // 無邊框
  startButton.style('border-radius', '12px'); // 圓角按鈕
  startButton.style('cursor', 'pointer'); // 手形游標
  startButton.style('box-shadow', '0 4px 10px rgba(2, 132, 199, 0.35)'); // 柔和陰影
  startButton.style('z-index', '20'); // 顯示在最上層
  startButton.mousePressed(onStartPlayClicked); // 綁定按下「開始玩」的處理函式

  reEditButton = createButton('重新設定角色'); // 建立右上角資訊框內的重新設定按鈕
  reEditButton.style('font-family', '"Microsoft JhengHei", sans-serif'); // 設定字型
  reEditButton.style('font-size', '12px'); // 設定小字體
  reEditButton.style('font-weight', 'bold'); // 粗體
  reEditButton.style('color', '#0284c7'); // 藍色文字
  reEditButton.style('background', '#e0f2fe'); // 淺藍底色
  reEditButton.style('border', '1px solid #7dd3fc'); // 淺藍邊框
  reEditButton.style('border-radius', '8px'); // 圓角
  reEditButton.style('padding', '4px 10px'); // 內邊距
  reEditButton.style('cursor', 'pointer'); // 手形游標
  reEditButton.style('z-index', '20'); // 顯示在最上層
  reEditButton.hide(); // 開局設定階段先隱藏
  reEditButton.mousePressed(onReEditClicked); // 綁定點擊事件
} // 結束開局控制項建立函式

// 建立集章點數學選擇題圓弧方框的 4 個選項按鈕與關閉按鈕
function createQuizWidgets() { // 開始定義考題按鈕建立函式
  for (let i = 0; i < 4; i++) { // 迴圈建立 4 個選項按鈕
    const btn = createButton(''); // 建立按鈕
    btn.style('font-family', '"Microsoft JhengHei", sans-serif'); // 設定繁體中文字型
    btn.style('font-size', '15px'); // 設定字體大小
    btn.style('font-weight', 'bold'); // 粗體字
    btn.style('color', '#1e293b'); // 深炭灰色文字
    btn.style('background', '#f8fafc'); // 淺灰白底色
    btn.style('border', '2px solid #cbd5e1'); // 淺灰邊框
    btn.style('border-radius', '12px'); // 圓角按鈕
    btn.style('cursor', 'pointer'); // 手形游標
    btn.style('text-align', 'left'); // 文字靠左對齊
    btn.style('padding', '0 16px'); // 左右內距
    btn.style('z-index', '30'); // 顯示在最上層
    btn.hide(); // 預設隱藏，踩到集章點時才顯示
    btn.mousePressed(() => onSelectQuizOption(i)); // 綁定選擇第 i 個選項的處理函式
    quizOptionButtons.push(btn); // 加入選項按鈕陣列
  } // 結束 4 個選項按鈕建立迴圈

  quizCloseButton = createButton('繼續探索'); // 建立關閉按鈕
  quizCloseButton.style('font-family', '"Microsoft JhengHei", sans-serif'); // 設定字型
  quizCloseButton.style('font-size', '14px'); // 設定字體大小
  quizCloseButton.style('font-weight', 'bold'); // 粗體
  quizCloseButton.style('color', '#ffffff'); // 白色文字
  quizCloseButton.style('background', '#64748b'); // 灰藍色底色
  quizCloseButton.style('border', 'none'); // 無邊框
  quizCloseButton.style('border-radius', '10px'); // 圓角
  quizCloseButton.style('cursor', 'pointer'); // 手形游標
  quizCloseButton.style('z-index', '30'); // 顯示在最上層
  quizCloseButton.hide(); // 預設隱藏
  quizCloseButton.mousePressed(closeMathQuizModal); // 綁定關閉考題視窗函式

  closeCelebrationBtn = createButton('太棒了！繼續逛逛'); // 建立慶祝視窗關閉按鈕
  closeCelebrationBtn.style('font-family', '"Microsoft JhengHei", sans-serif'); // 設定字型
  closeCelebrationBtn.style('font-size', '15px'); // 設定字體大小
  closeCelebrationBtn.style('font-weight', 'bold'); // 粗體
  closeCelebrationBtn.style('color', '#ffffff'); // 白色文字
  closeCelebrationBtn.style('background', '#f97316'); // 亮橘色底色
  closeCelebrationBtn.style('border', 'none'); // 無邊框
  closeCelebrationBtn.style('border-radius', '12px'); // 圓角
  closeCelebrationBtn.style('cursor', 'pointer'); // 手形游標
  closeCelebrationBtn.style('z-index', '35'); // 顯示在最上層
  closeCelebrationBtn.hide(); // 預設隱藏
  closeCelebrationBtn.mousePressed(() => { // 綁定點擊關閉慶祝視窗
    celebrationDismissed = true; // 標記玩家已關閉慶祝視窗
    closeCelebrationBtn.hide(); // 隱藏按鈕
  }); // 結束慶祝按鈕事件
} // 結束考題按鈕建立函式

// 動態計算並對齊所有 UI 圓弧方框內部控制項的位置
function layoutAllWidgets() { // 開始定義控制項排版函式
  const boxW = 360; // 開局設定圓弧方框寬度
  const boxH = 385; // 開局設定圓弧方框高度
  const boxX = (width - boxW) / 2; // 水平置中 X 座標
  const boxY = (height - boxH) / 2; // 垂直置中 Y 座標

  if (nameInput) { nameInput.position(boxX + 125, boxY + 74); nameInput.size(195, 24); }
  if (shirtPicker) { shirtPicker.position(boxX + 125, boxY + 124); shirtPicker.size(65, 32); }
  if (hairPicker) { hairPicker.position(boxX + 255, boxY + 124); hairPicker.size(65, 32); }
  if (hatCheckbox) hatCheckbox.position(boxX + 36, boxY + 185);
  if (backpackCheckbox) backpackCheckbox.position(boxX + 142, boxY + 185);
  if (petCheckbox) petCheckbox.position(boxX + 248, boxY + 185);
  if (startButton) { startButton.position(boxX + 36, boxY + 312); startButton.size(boxW - 72, 44); }

  if (reEditButton) {
    const hudW = 285;
    const hudX = width - hudW - 20;
    const hudY = 20;
    reEditButton.position(hudX + hudW - 110, hudY + 14);
  }

  const qW = 420;
  const qH = 420;
  const qX = (width - qW) / 2;
  const qY = (height - qH) / 2;

  for (let i = 0; i < quizOptionButtons.length; i++) {
    const btn = quizOptionButtons[i];
    btn.position(qX + 32, qY + 150 + i * 48);
    btn.size(qW - 64, 40);
  }

  if (quizCloseButton) {
    quizCloseButton.position(qX + (qW - 140) / 2, qY + 362);
    quizCloseButton.size(140, 38);
  }

  if (closeCelebrationBtn) {
    const cW = 360;
    const cH = 220;
    const cX = (width - cW) / 2;
    const cY = (height - cH) / 2;
    closeCelebrationBtn.position(cX + (cW - 180) / 2, cY + 156);
    closeCelebrationBtn.size(180, 42);
  }
} // 結束所有控制項排版函式

// 開啟集章點數學選擇題圓弧方框（由 scene.js 在玩家踩到空心橘色圓圈時呼叫）
function openMathQuizModal(spot) { // 開始定義開啟考題方框函式
  activeStamp = spot; // 設定目前正在作答的集章點
  quizFeedbackState = 'none'; // 重置答題回饋為未作答狀態
  layoutAllWidgets(); // 確保按鈕位置對齊視窗中央

  const optionPrefixes = ['A. ', 'B. ', 'C. ', 'D. ']; // 四個選項前綴字母
  for (let i = 0; i < 4; i++) { // 更新並顯示 4 個選項按鈕文字與樣式
    const btn = quizOptionButtons[i]; // 取得第 i 個按鈕
    btn.html(optionPrefixes[i] + spot.options[i]); // 填入選項文字
    btn.style('background', '#f8fafc'); // 恢復預設淺灰白底色
    btn.style('border', '2px solid #cbd5e1'); // 恢復預設邊框
    btn.style('color', '#1e293b'); // 恢復深色文字
    btn.removeAttribute('disabled'); // 解除停用狀態允許點擊
    btn.show(); // 顯示選項按鈕
  } // 結束選項按鈕設定

  quizCloseButton.html('稍後再答'); // 設定底部關閉按鈕文字
  quizCloseButton.style('background', '#64748b'); // 灰藍色底色
  quizCloseButton.show(); // 顯示關閉按鈕
} // 結束開啟考題方框函式

// 當玩家點擊四個數學選項之一時執行判斷（答對顯示打勾並把圓圈變實心橘色，答錯顯示打叉）
function onSelectQuizOption(selectedIndex) { // 開始定義選項點擊判斷函式
  if (!activeStamp || quizFeedbackState === 'correct') return; // 若已答對則不再重複觸發

  if (selectedIndex === activeStamp.correctIndex) { // 1. 玩家答對了！
    quizFeedbackState = 'correct'; // 切換狀態為答對
    markStampAsSolved(activeStamp); // 將該地點的空心橘色圓圈改畫為實心橘色圓圈
    syncMultiplayerProgress(activeStamp); // 透過 mp.js 同步集章進度與廣播

    for (let i = 0; i < 4; i++) { // 走訪四個選項按鈕
      const btn = quizOptionButtons[i]; // 取得按鈕
      btn.attribute('disabled', ''); // 鎖定按鈕避免重複點擊
      if (i === selectedIndex) { // 正確選項顯示亮綠色
        btn.style('background', '#dcfce7'); // 淺綠底色
        btn.style('border', '2px solid #16a34a'); // 深綠邊框
        btn.style('color', '#15803d'); // 深綠文字
      } // 結束正確選項樣式
    } // 結束選項樣式更新

    quizCloseButton.html('完成集章！繼續前進'); // 更新底部按鈕文字
    quizCloseButton.style('background', '#16a34a'); // 改為綠色確認按鈕
  } else { // 2. 玩家答錯了！
    quizFeedbackState = 'wrong'; // 切換狀態為答錯
    const wrongBtn = quizOptionButtons[selectedIndex]; // 取得答錯的選項按鈕
    wrongBtn.style('background', '#fee2e2'); // 淺紅底色
    wrongBtn.style('border', '2px solid #dc2626'); // 紅色邊框
    wrongBtn.style('color', '#b91c1c'); // 紅色文字
  } // 結束答對與答錯判斷
} // 結束選項點擊判斷函式

// 關閉數學選擇題圓弧方框並恢復玩家自由移動
function closeMathQuizModal() { // 開始定義關閉考題方框函式
  if (activeStamp) { // 若有開啟中的集章點
    activeStamp.cooldown = true; // 設定短暫冷卻避免站在原地立刻又彈出視窗
  } // 結束冷卻設定
  activeStamp = null; // 清除目前考題狀態
  quizFeedbackState = 'none'; // 重置回饋狀態

  for (let btn of quizOptionButtons) { // 隱藏所有 4 個選項按鈕
    btn.hide(); // 隱藏按鈕
  } // 結束隱藏選項迴圈
  if (quizCloseButton) quizCloseButton.hide(); // 隱藏底部關閉按鈕

  const progressInfo = getStampProgressInfo(); // 取得目前集章進度
  if (progressInfo.allCompleted && !celebrationDismissed && closeCelebrationBtn) { // 全部答對且尚未關閉過
    layoutAllWidgets(); // 對齊按鈕位置
    closeCelebrationBtn.show(); // 顯示慶祝視窗關閉按鈕
  } // 結束全部完成按鈕顯示
} // 結束關閉考題方框函式

// 當玩家按下「開始玩」按鈕時執行：建立玩家角色、連線同步設定並進入場景移動模式
function onStartPlayClicked() { // 開始定義「開始玩」點擊處理函式
  const nicknameVal = nameInput.value().trim() || '小島探險家'; // 讀取玩家輸入的暱稱
  const shirtVal = shirtPicker.value(); // 讀取上衣顏色十六進位色碼
  const hairVal = hairPicker.value(); // 讀取頭髮顏色十六進位色碼
  const hatVal = hatCheckbox.checked(); // 讀取是否戴帽子
  const backpackVal = backpackCheckbox.checked(); // 讀取是否背背包
  const petVal = petCheckbox.checked(); // 讀取是否帶寵物

  const playerConfig = { // 組合玩家設定物件
    nickname: nicknameVal,
    shirtColor: shirtVal,
    hairColor: hairVal,
    hasHat: hatVal,
    hasBackpack: backpackVal,
    hasPet: petVal
  }; // 結束設定物件

  spawnPlayer(playerConfig); // 呼叫 scene.js 生成 3D 玩家公仔並開啟移動權限
  initMultiplayer(playerConfig); // 連線並同步角色設定至全班共用伺服器
  appendChatRoomMessage('系統', `${nicknameVal} 加入了小島探險！`, true); // 在聊天室顯示加入訊息

  nameInput.hide(); // 隱藏暱稱輸入框
  shirtPicker.hide(); // 隱藏上衣顏色選擇器
  hairPicker.hide(); // 隱藏頭髮顏色選擇器
  hatCheckbox.hide(); // 隱藏帽子勾選框
  backpackCheckbox.hide(); // 隱藏背包勾選框
  petCheckbox.hide(); // 隱藏寵物勾選框
  startButton.hide(); // 隱藏「開始玩」按鈕

  layoutAllWidgets(); // 更新控制項位置
  reEditButton.show(); // 顯示重新設定按鈕
} // 結束「開始玩」點擊處理函式

// 當玩家點擊右上角「重新設定角色」時，重新顯示開局設定圓弧方框
function onReEditClicked() { // 開始定義重新設定處理函式
  if (activeStamp !== null) closeMathQuizModal(); // 若正開啟考題則先關閉
  gameStarted = false; // 暫停場景點擊移動
  if (playerObj) { // 若玩家物件存在
    playerObj.isMoving = false; // 停止玩家當前移動
    if (typeof broadcastPlayerMove === 'function') broadcastPlayerMove(true); // 同步停止狀態
  } // 結束玩家狀態處理

  nameInput.show(); // 顯示暱稱輸入框
  shirtPicker.show(); // 顯示上衣顏色選擇器
  hairPicker.show(); // 顯示頭髮顏色選擇器
  hatCheckbox.show(); // 顯示帽子勾選框
  backpackCheckbox.show(); // 顯示背包勾選框
  petCheckbox.show(); // 顯示寵物勾選框
  startButton.show(); // 顯示「開始玩」按鈕
  reEditButton.hide(); // 隱藏重新設定按鈕
} // 結束重新設定處理函式

// p5.js 的主繪圖迴圈函式（每秒執行約 60 次）
function draw() { // 開始定義 p5.js draw 函式
  const timeSec = millis() / 1000.0; // 取得程式經過的總秒數
  updateSceneAnimation(timeSec); // 更新 3D 場景中 NPC、遠端同學與玩家的移動及動畫狀態
  renderThreeScene(); // 渲染最新的 Three.js 3D 畫面

  clear(); // 清除上一幀的 2D 繪圖保持背景透明

  if (!gameStarted) { // 1. 尚未按下「開始玩」時，顯示中央開局角色設定圓弧方框
    drawInitialSetupBox(); // 繪製開局設定方框
  } else { // 2. 已進入遊戲後，顯示左上角集章進度方框與右上角玩家資訊方框
    drawTopLeftStampProgressBox(); // 繪製左上角「5 個集章點打勾進度」圓弧方框
    drawTopRightPlayerInfoBox(); // 繪製右上角「玩家角色設定與實際即時資訊」圓弧方框

    if (activeStamp !== null) { // 3. 若玩家踩到集章點觸發考題，在畫面中央繪製四選一數學選擇題圓弧方框
      drawMathQuizBox(); // 繪製數學選擇題與打勾/打叉回饋方框
    } else { // 若無開啟考題，檢查是否 5 題全部答對並顯示完成訊息
      const progressInfo = getStampProgressInfo(); // 取得進度統計
      if (progressInfo.allCompleted && !celebrationDismissed) { // 全部答對且玩家尚未關閉慶祝視窗
        drawAllCompletedCelebrationBox(); // 繪製全部答對完成訊息圓弧方框
      } // 結束全部完成視窗判斷
    } // 結束考題與完成視窗分支
  } // 結束介面狀態切換判斷
} // 結束 draw 函式

// 在場景「左上角」繪製 5 個集章點的打勾進度圓弧方框
function drawTopLeftStampProgressBox() { // 開始定義左上角集章進度方框函式
  const progressInfo = getStampProgressInfo(); // 取得目前已完成與總數資訊
  const boxW = 285; // 左上角進度方框寬度
  const boxH = 128; // 左上角進度方框高度
  const boxX = 20; // 距離視窗左邊界 20 像素
  const boxY = 20; // 距離視窗頂部 20 像素
  const r = 18; // 圓弧半徑 18 像素

  noStroke(); // 無邊框
  fill(15, 23, 42, 45); // 半透明深色陰影
  rect(boxX + 3, boxY + 5, boxW, boxH, r); // 繪製陰影方框

  stroke(progressInfo.allCompleted ? color(249, 115, 22) : color(253, 186, 116)); // 橘色系外框線
  strokeWeight(2); // 邊框粗細
  fill(255, 255, 255, 236); // 潔白微透明底色
  rect(boxX, boxY, boxW, boxH, r); // 繪製左上角圓弧方框

  noStroke(); // 無邊框
  fill(15, 23, 42); // 深炭灰文字
  textFont('Microsoft JhengHei'); // 設定字型
  textAlign(LEFT, CENTER); // 靠左垂直置中
  textSize(15); // 標題字體大小
  textStyle(BOLD); // 粗體
  text('小島集章挑戰進度', boxX + 16, boxY + 24); // 左上角方框標題

  fill(progressInfo.allCompleted ? color(22, 163, 74) : color(234, 88, 12)); // 進度顏色
  textAlign(RIGHT, CENTER); // 靠右對齊
  textSize(14); // 字體大小
  text(`${progressInfo.solvedCount} / ${progressInfo.totalCount}`, boxX + boxW - 16, boxY + 24); // 顯示進度分數

  const startX = boxX + 40; // 第一個集章圓圈中心 X 座標
  const circleY = boxY + 66; // 集章圓圈中心 Y 座標
  const gap = 51; // 每個圓圈之間的水平間距

  stampSpots.forEach((spot, idx) => { // 逐一繪製 5 個集章點狀態圖示
    const cx = startX + idx * gap; // 圓圈中心 X

    if (spot.solved) { // 已答對：實心橘圈 + 白勾
      noStroke(); // 無邊框
      fill(249, 115, 22); // 亮橘色
      ellipse(cx, circleY, 34, 34); // 實心圓

      stroke(255, 255, 255); // 白線
      strokeWeight(3.2); // 粗細
      noFill(); // 不填滿
      beginShape(); // 開始打勾
      vertex(cx - 8, circleY); // 左起點
      vertex(cx - 2, circleY + 6); // 底部轉折
      vertex(cx + 9, circleY - 6); // 右上終點
      endShape(); // 結束打勾
    } else { // 未答對：空心橘圈 + 編號
      stroke(249, 115, 22); // 橘框
      strokeWeight(2.5); // 粗細
      fill(255, 247, 237); // 淡橘白底
      ellipse(cx, circleY, 34, 34); // 空心圓

      noStroke(); // 無邊框
      fill(234, 88, 12); // 深橘字
      textAlign(CENTER, CENTER); // 置中
      textSize(13); // 大小
      textStyle(BOLD); // 粗體
      text(spot.id, cx, circleY + 1); // 編號 1~5
    } // 結束分支
  }); // 結束迴圈

  noStroke(); // 無邊框
  textAlign(CENTER, CENTER); // 置中
  textSize(12.5); // 大小
  if (progressInfo.allCompleted) { // 全部完成
    fill(22, 163, 74); // 綠色
    textStyle(BOLD); // 粗體
    text('🎉 恭喜全部答對！所有集章已完成！', boxX + boxW / 2, boxY + 106); // 完成提示
  } else { // 進行中
    fill(100, 116, 139); // 灰藍
    textStyle(NORMAL); // 一般
    text(`在線 ${onlinePlayerCount} 人｜踩空心橘圈答題集章！`, boxX + boxW / 2, boxY + 106); // 顯示在線人數與提示
  } // 結束底部文字
} // 結束左上角集章進度方框函式

// 在畫面中央繪製「數學四選一考題」圓弧方框，並根據作答結果顯示打勾 ✓ 或打叉 ✗ 符號
function drawMathQuizBox() { // 開始定義數學考題方框函式
  if (!activeStamp) return; // 確認有作用中的集章點

  noStroke(); // 無邊框
  fill(15, 23, 42, 110); // 半透明遮罩
  rect(0, 0, width, height); // 覆蓋全畫面

  const qW = 420; // 方框寬度
  const qH = 420; // 方框高度
  const qX = (width - qW) / 2; // 水平置中 X
  const qY = (height - qH) / 2; // 垂直置中 Y
  const r = 24; // 圓弧半徑

  fill(0, 0, 0, 55); // 陰影
  rect(qX + 4, qY + 8, qW, qH, r); // 陰影方框

  if (quizFeedbackState === 'correct') { // 答對
    stroke(22, 163, 74); // 綠框
  } else if (quizFeedbackState === 'wrong') { // 答錯
    stroke(220, 38, 38); // 紅框
  } else { // 未作答
    stroke(249, 115, 22); // 橘框
  } // 結束邊框色
  strokeWeight(3); // 線寬
  fill(255, 255, 255, 252); // 白底
  rect(qX, qY, qW, qH, r); // 主方框

  noStroke(); // 無邊框
  fill(234, 88, 12); // 橘字
  textFont('Microsoft JhengHei'); // 字型
  textAlign(LEFT, CENTER); // 靠左
  textSize(16); // 大小
  textStyle(BOLD); // 粗體
  text(`📍 ${activeStamp.title} — 數學挑戰`, qX + 28, qY + 30); // 標題

  stroke(226, 232, 240); // 分隔線
  strokeWeight(1.5); // 粗細
  line(qX + 24, qY + 52, qX + qW - 24, qY + 52); // 繪製分隔線

  noStroke(); // 無邊框
  fill(30, 41, 59); // 深色文字
  textAlign(LEFT, TOP); // 靠左上
  textSize(15.5); // 大小
  textStyle(BOLD); // 粗體
  text(activeStamp.question, qX + 32, qY + 66, qW - 64, 76); // 題目內容

  if (quizFeedbackState === 'correct') { // 答對打勾
    const iconX = qX + qW - 44; // X
    const iconY = qY + 30; // Y
    noStroke(); // 無邊框
    fill(22, 163, 74); // 綠底
    ellipse(iconX, iconY, 32, 32); // 圓形

    stroke(255, 255, 255); // 白勾
    strokeWeight(3.5); // 粗細
    noFill(); // 不填滿
    beginShape(); // 打勾
    vertex(iconX - 8, iconY); // 左
    vertex(iconX - 2, iconY + 6); // 下
    vertex(iconX + 8, iconY - 6); // 右上
    endShape(); // 結束

    noStroke(); // 無邊框
    fill(22, 163, 74); // 綠字
    textAlign(CENTER, CENTER); // 置中
    textSize(13.5); // 大小
    text('✓ 答對了！地點已蓋上實心橘色印章！', qX + qW / 2, qY + 346); // 提示
  } else if (quizFeedbackState === 'wrong') { // 答錯打叉
    const iconX = qX + qW - 44; // X
    const iconY = qY + 30; // Y
    noStroke(); // 無邊框
    fill(220, 38, 38); // 紅底
    ellipse(iconX, iconY, 32, 32); // 圓形

    stroke(255, 255, 255); // 白叉
    strokeWeight(3.5); // 粗細
    line(iconX - 6, iconY - 6, iconX + 6, iconY + 6); // 斜線 1
    line(iconX + 6, iconY - 6, iconX - 6, iconY + 6); // 斜線 2

    noStroke(); // 無邊框
    fill(220, 38, 38); // 紅字
    textAlign(CENTER, CENTER); // 置中
    textSize(13.5); // 大小
    text('✗ 答錯囉！請再算算看其他選項！', qX + qW / 2, qY + 346); // 提示
  } // 結束回饋繪製
} // 結束數學考題方框函式

// 當 5 個集章點全部答對後，在畫面中央顯示「全部完成訊息」慶祝圓弧方框
function drawAllCompletedCelebrationBox() { // 開始定義全部完成慶祝方框函式
  noStroke(); // 無邊框
  fill(15, 23, 42, 110); // 遮罩
  rect(0, 0, width, height); // 全畫面

  const cW = 360; // 寬度
  const cH = 220; // 高度
  const cX = (width - cW) / 2; // 置中 X
  const cY = (height - cH) / 2; // 置中 Y
  const r = 24; // 圓弧半徑

  fill(0, 0, 0, 50); // 陰影
  rect(cX + 4, cY + 8, cW, cH, r); // 陰影框

  stroke(249, 115, 22); // 橘框
  strokeWeight(3); // 粗細
  fill(255, 255, 255, 250); // 白底
  rect(cX, cY, cW, cH, r); // 慶祝框

  noStroke(); // 無邊框
  fill(22, 163, 74); // 綠底
  ellipse(cX + cW / 2, cY + 46, 46, 46); // 徽章圓
  stroke(255, 255, 255); // 白勾
  strokeWeight(4); // 粗細
  noFill(); // 不填滿
  beginShape(); // 打勾
  vertex(cX + cW / 2 - 11, cY + 46); // 左
  vertex(cX + cW / 2 - 3, cY + 54); // 下
  vertex(cX + cW / 2 + 12, cY + 38); // 右上
  endShape(); // 結束

  noStroke(); // 無邊框
  fill(15, 23, 42); // 深色字
  textFont('Microsoft JhengHei'); // 字型
  textAlign(CENTER, CENTER); // 置中
  textSize(20); // 大小
  textStyle(BOLD); // 粗體
  text('恭喜完成全部 5 個集章挑戰！', cX + cW / 2, cY + 94); // 主標題

  fill(71, 85, 105); // 副標題色
  textSize(13.5); // 大小
  textStyle(NORMAL); // 一般
  text('所有集章點都已蓋上實心橘色印章，\n你真是太厲害了！', cX + cW / 2, cY + 128); // 說明
} // 結束全部完成慶祝方框函式

// 使用 p5.js 繪製開局「玩家角色設定」的圓弧方框
function drawInitialSetupBox() { // 開始定義開局設定圓弧方框繪製函式
  noStroke(); // 無邊框
  fill(15, 23, 42, 120); // 深藍灰半透明遮罩
  rect(0, 0, width, height); // 覆蓋整個視窗

  const boxW = 360; // 圓弧方框寬度
  const boxH = 385; // 圓弧方框高度
  const boxX = (width - boxW) / 2; // 水平置中 X
  const boxY = (height - boxH) / 2; // 垂直置中 Y
  const cornerRadius = 24; // 圓弧半徑

  fill(0, 0, 0, 50); // 陰影
  rect(boxX + 4, boxY + 8, boxW, boxH, cornerRadius); // 陰影框

  stroke(226, 232, 240); // 邊框
  strokeWeight(2); // 粗細
  fill(255, 255, 255, 248); // 底色
  rect(boxX, boxY, boxW, boxH, cornerRadius); // 主方框

  noStroke(); // 無邊框
  fill(15, 23, 42); // 深色字
  textFont('Microsoft JhengHei'); // 字型
  textAlign(CENTER, TOP); // 置中
  textSize(21); // 大小
  textStyle(BOLD); // 粗體
  text('玩家角色設定', boxX + boxW / 2, boxY + 22); // 主標題

  stroke(226, 232, 240); // 分隔線
  strokeWeight(1.5); // 粗細
  line(boxX + 28, boxY + 56, boxX + boxW - 28, boxY + 56); // 分隔線

  noStroke(); // 無邊框
  fill(51, 65, 85); // 標籤色
  textAlign(LEFT, CENTER); // 靠左
  textSize(14); // 大小
  textStyle(BOLD); // 粗體
  text('玩家暱稱：', boxX + 36, boxY + 90); // 暱稱標籤
  text('上衣顏色：', boxX + 36, boxY + 140); // 上衣標籤
  text('頭髮顏色：', boxX + 195, boxY + 140); // 髮色標籤

  fill(241, 245, 249); // 配件區底框
  rect(boxX + 26, boxY + 174, boxW - 52, 42, 12); // 配件區圓弧框

  fill(224, 242, 254); // 說明區底框
  rect(boxX + 26, boxY + 230, boxW - 52, 66, 12); // 說明區圓弧框
  fill(3, 105, 161); // 說明文字色
  textSize(12); // 大小
  textStyle(NORMAL); // 一般
  textAlign(LEFT, TOP); // 靠左
  text(`• 連線狀態：${mpStatusText}（在線 ${onlinePlayerCount} 人）\n• 走進地圖上的 5 個空心橘色圓圈答題集章\n• 按住左鍵拖曳旋轉視角，滾輪縮放場景`, boxX + 38, boxY + 240); // 操作與連線說明
} // 結束開局設定圓弧方框繪製函式

// 使用 p5.js 在場景「右上角」繪製玩家角色設定與實際即時資訊的圓弧方框
function drawTopRightPlayerInfoBox() { // 開始定義右上角玩家資訊圓弧方框函式
  if (!playerObj || !playerObj.config) return; // 確認玩家物件與設定已存在

  const cfg = playerObj.config; // 玩家設定
  const hudW = 285; // 寬度
  const hudH = 265; // 高度
  const hudX = width - hudW - 20; // 右上角 X
  const hudY = 20; // 右上角 Y
  const r = 18; // 圓弧半徑

  noStroke(); // 無邊框
  fill(15, 23, 42, 45); // 陰影
  rect(hudX + 3, hudY + 5, hudW, hudH, r); // 陰影框

  stroke(125, 211, 252, 200); // 邊框
  strokeWeight(2); // 粗細
  fill(255, 255, 255, 232); // 底色
  rect(hudX, hudY, hudW, hudH, r); // 資訊框

  noStroke(); // 無邊框
  fill(15, 23, 42); // 標題色
  textFont('Microsoft JhengHei'); // 字型
  textAlign(LEFT, CENTER); // 靠左
  textSize(15); // 大小
  textStyle(BOLD); // 粗體
  text('玩家角色設定與即時資訊', hudX + 16, hudY + 25); // 標題

  stroke(226, 232, 240); // 分隔線
  strokeWeight(1.5); // 粗細
  line(hudX + 14, hudY + 46, hudX + hudW - 14, hudY + 46); // 分隔線

  noStroke(); // 無邊框
  textSize(13); // 內文大小
  textStyle(BOLD); // 粗體
  fill(51, 65, 85); // 標籤色

  text('角色暱稱：', hudX + 16, hudY + 66); // 暱稱標籤
  fill(2, 132, 199); // 暱稱色
  text(cfg.nickname, hudX + 86, hudY + 66); // 暱稱

  fill(51, 65, 85); // 上衣標籤色
  text('上衣顏色：', hudX + 16, hudY + 92); // 上衣標籤
  fill(cfg.shirtColor); // 上衣顏色
  stroke(148, 163, 184); // 色票框
  strokeWeight(1); // 粗細
  ellipse(hudX + 95, hudY + 92, 14, 14); // 色票
  noStroke(); // 無邊框
  fill(71, 85, 105); // 色碼色
  textStyle(NORMAL); // 一般
  text(cfg.shirtColor.toUpperCase(), hudX + 108, hudY + 92); // 色碼

  textStyle(BOLD); // 粗體
  fill(51, 65, 85); // 髮色標籤色
  text('頭髮顏色：', hudX + 16, hudY + 116); // 髮色標籤
  fill(cfg.hairColor); // 髮色
  stroke(148, 163, 184); // 色票框
  strokeWeight(1); // 粗細
  ellipse(hudX + 95, hudY + 116, 14, 14); // 色票
  noStroke(); // 無邊框
  fill(71, 85, 105); // 色碼色
  textStyle(NORMAL); // 一般
  text(cfg.hairColor.toUpperCase(), hudX + 108, hudY + 116); // 色碼

  textStyle(BOLD); // 粗體
  fill(51, 65, 85); // 配件標籤色
  text('穿戴配件：', hudX + 16, hudY + 140); // 配件標籤
  const gearList = []; // 配件陣列
  if (cfg.hasHat) gearList.push('遮陽帽'); // 帽子
  if (cfg.hasBackpack) gearList.push('小背包'); // 背包
  if (cfg.hasPet) gearList.push('小寵物'); // 寵物
  const gearText = gearList.length > 0 ? gearList.join('、') : '無配件'; // 配件文字
  textStyle(NORMAL); // 一般
  fill(15, 118, 110); // 青綠
  text(gearText, hudX + 86, hudY + 140); // 顯示配件

  stroke(226, 232, 240); // 分隔線
  strokeWeight(1.5); // 粗細
  line(hudX + 14, hudY + 158, hudX + hudW - 14, hudY + 158); // 分隔線

  noStroke(); // 無邊框
  textStyle(BOLD); // 粗體
  fill(51, 65, 85); // 區域標籤色
  text('目前位置：', hudX + 16, hudY + 178); // 區域標籤
  textStyle(NORMAL); // 一般
  fill(30, 41, 59); // 深色字
  text(getPlayerCurrentAreaName(), hudX + 86, hudY + 178); // 所在區域

  textStyle(BOLD); // 粗體
  fill(51, 65, 85); // 座標標籤色
  text('即時座標：', hudX + 16, hudY + 202); // 座標標籤
  textStyle(NORMAL); // 一般
  fill(30, 41, 59); // 深色字
  const coordStr = `X: ${playerObj.pos.x.toFixed(1)} , Z: ${playerObj.pos.z.toFixed(1)}`; // 座標字串
  text(coordStr, hudX + 86, hudY + 202); // 即時座標

  textStyle(BOLD); // 粗體
  fill(51, 65, 85); // 狀態標籤色
  text('多人連線：', hudX + 16, hudY + 226); // 連線標籤
  textStyle(NORMAL); // 一般
  fill(mpConnected ? color(22, 163, 74) : color(2, 132, 199)); // 連線狀態色
  const statusDetail = latestMpMessage ? `在線${onlinePlayerCount}人｜${latestMpMessage}` : `${mpStatusText}（${onlinePlayerCount}人）`; // 連線摘要
  text(statusDetail.slice(0, 22), hudX + 86, hudY + 226); // 顯示連線狀態

  fill(100, 116, 139); // 輔助字色
  textSize(11.5); // 大小
  const fovVal = threeCamera ? threeCamera.fov.toFixed(0) : 45; // FOV
  text(`攝影機視角: ${fovVal}°  ｜  縮放倍率: ${viewSize.toFixed(2)}x`, hudX + 16, hudY + 248); // 攝影機參數
} // 結束右上角玩家資訊圓弧方框函式

// p5.js 滑鼠移動事件：游標上下移動時，讓攝影機視角（FOV）由 50 度平滑變化到 20 度
function mouseMoved() { // 開始定義滑鼠移動事件函式
  if (!gameStarted || activeStamp !== null) return; // 設定或答題視窗開啟時暫不改變視角
  if (threeCamera) { // 確認攝影機已初始化
    const newFov = constrain(map(mouseY, 0, windowHeight, 50, 20), 20, 50); // 映射 FOV
    threeCamera.fov = newFov; // 更新 FOV
    threeCamera.updateProjectionMatrix(); // 更新投影矩陣
  } // 結束檢查
} // 結束滑鼠移動事件函式

// p5.js 滑鼠按下事件：紀錄按下瞬間的滑鼠位置
function mousePressed() { // 開始定義滑鼠按下事件函式
  if (!gameStarted || activeStamp !== null) return; // 未開始或答題中不處理
  if (mouseButton === LEFT) { // 左鍵
    prevMouseX = mouseX; // 紀錄 X
    prevMouseY = mouseY; // 紀錄 Y
    pressMouseX = mouseX; // 紀錄按下 X
    pressMouseY = mouseY; // 紀錄按下 Y
    isDraggingCamera = false; // 重置拖曳旗標
  } // 結束左鍵判斷
} // 結束滑鼠按下事件函式

// p5.js 滑鼠拖曳事件：按住左鍵移動超過 5 像素時旋轉攝影機角度
function mouseDragged() { // 開始定義滑鼠拖曳事件函式
  if (!gameStarted || activeStamp !== null) return; // 未開始或答題中不處理
  if (mouseButton === LEFT) { // 左鍵拖曳
    const moveDist = dist(pressMouseX, pressMouseY, mouseX, mouseY); // 計算位移
    if (moveDist > 5) { // 超過 5px 視為旋轉視角
      isDraggingCamera = true; // 標記拖曳
    } // 結束門檻判斷

    if (isDraggingCamera) { // 更新攝影機旋轉角
      const deltaX = mouseX - prevMouseX; // X 差值
      const deltaY = mouseY - prevMouseY; // Y 差值

      cameraYaw -= deltaX * 0.008; // 水平角
      cameraPitch = constrain(cameraPitch + deltaY * 0.008, 0.15, Math.PI / 2 - 0.05); // 俯仰角

      updateCameraPosition(); // 更新攝影機位置
    } // 結束更新

    prevMouseX = mouseX; // 更新前 X
    prevMouseY = mouseY; // 更新前 Y
  } // 結束左鍵判斷
} // 結束滑鼠拖曳事件函式

// p5.js 滑鼠放開事件：若未拖曳旋轉且未點到方框或聊天室，則移動玩家至點擊位置
function mouseReleased() { // 開始定義滑鼠放開事件函式
  if (!gameStarted || activeStamp !== null) return; // 未開始或答題中不處理
  if (mouseButton === LEFT && !isDraggingCamera) { // 純左鍵點擊
    const isClickOnTopLeft = (mouseX >= 20 && mouseX <= 305 && mouseY >= 20 && mouseY <= 148); // 左上角範圍
    const isClickOnTopRight = (mouseX >= width - 305 && mouseX <= width - 20 && mouseY >= 20 && mouseY <= 285); // 右上角範圍
    const isClickOnBottomChat = (mouseX >= 20 && mouseX <= 330 && mouseY >= height - 250 && mouseY <= height - 20); // 左下角聊天室範圍

    if (!isClickOnTopLeft && !isClickOnTopRight && !isClickOnBottomChat) { // 點擊在 3D 場景中
      handleSceneClick(mouseX, mouseY); // 射線檢測並移動玩家
    } // 結束範圍判斷
  } // 結束純點擊判斷
  isDraggingCamera = false; // 重置拖曳狀態
} // 結束滑鼠放開事件函式

// p5.js 滑鼠滾輪事件：滾動滾輪改變 viewSize 進行場景縮放
function mouseWheel(event) { // 開始定義滑鼠滾輪事件函式
  if (!gameStarted || activeStamp !== null) return; // 未開始或答題中不縮放
  viewSize = constrain(viewSize - event.delta * 0.001, 0.4, 3.0); // 計算縮放倍率
  updateCameraPosition(); // 更新攝影機距離
  return false; // 阻止預設捲動
} // 結束滑鼠滾輪事件函式

// p5.js 視窗大小改變事件：當瀏覽器視窗縮放時同步調整 3D 畫面、2D UI 畫布與方框排版
function windowResized() { // 開始定義視窗縮放事件函式
  resizeCanvas(windowWidth, windowHeight); // 調整 p5 畫布
  layoutAllWidgets(); // 重新排版 UI 控制項

  if (threeCamera && renderer) { // 同步 Three.js 攝影機與渲染器
    threeCamera.aspect = window.innerWidth / window.innerHeight; // 更新長寬比
    threeCamera.updateProjectionMatrix(); // 更新投影矩陣
    renderer.setSize(window.innerWidth, window.innerHeight); // 更新畫布大小
  } // 結束同步
} // 結束視窗縮放事件函式