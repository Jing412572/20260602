let stars = [];
let bgDots = []; // 用來存放背景光點的陣列
let missiles = []; // 存放飛彈的陣列
let particles = []; // 存放爆炸粒子的陣列
let score = 0; // 記錄擊中星星的數量
let timeLeft = 60; // 倒數計時 (秒)
let lastTimeCheck = 0; // 記錄上一次秒數更新的時間
let gameState = "START"; // 遊戲狀態："START", "PLAYING", "GAMEOVER"

function setup() {
  // 建立全螢幕的畫布
  createCanvas(windowWidth, windowHeight);
  
  // 初始產生 15 個星星物件
  for (let i = 0; i < 15; i++) {
    stars.push(new StarObject(random(50, width - 50), random(50, height - 50)));
  }
  
  // 初始產生 3 個炸彈星
  for (let i = 0; i < 3; i++) {
    stars.push(new BombStar(random(50, width - 50), random(50, height - 50)));
  }
  
  // 初始產生 150 個背景小光點
  for (let i = 0; i < 150; i++) {
    bgDots.push(new BackgroundDot(random(width), random(height)));
  }
  
  lastTimeCheck = millis(); // 記錄遊戲剛開始的時間
}

function draw() {
  // 設定深色背景，讓星星的顏色更突出
  background(30, 35, 50);

  // 繪製背景小光點 (在畫星星之前，確保它們在最底層)
  for (let dot of bgDots) {
    dot.display();
  }

  // 如果在開始畫面
  if (gameState === "START") {
    // 開始畫面時只讓星星飄浮當背景，不畫砲台與計分板
    for (let star of stars) {
      star.update();
      star.display();
    }
    drawStartScreen();
    return; // 提早結束 draw()，不執行後續遊戲邏輯
  }

  // 如果遊戲已經結束
  if (gameState === "GAMEOVER") {
    // 遊戲結束時，只繪製靜止的星星與尚未消失的爆炸粒子
    for (let star of stars) star.display();
    for (let i = particles.length - 1; i >= 0; i--) {
      let p = particles[i];
      p.update();
      p.display();
      if (p.life <= 0) particles.splice(i, 1);
    }
    drawScoreBoard(); // 繼續顯示計分板
    drawGameOverScreen(); // 顯示遊戲結束文字
    return; // 提早結束 draw() 迴圈，停止後續的所有遊戲邏輯
  }

  // 計時器邏輯：每隔 1000 毫秒 (1秒) 扣除 1 秒
  if (millis() - lastTimeCheck >= 1000) {
    timeLeft--;
    lastTimeCheck = millis();
    if (timeLeft <= 0) gameState = "GAMEOVER";
  }

  // 走訪陣列，更新並繪製每一個星星
  for (let star of stars) {
    star.update();
    star.display();
  }

  // 更新與繪製飛彈，並偵測碰撞
  for (let i = missiles.length - 1; i >= 0; i--) {
    let m = missiles[i];
    m.update();
    m.display();
    
    // 檢查是否與星星碰撞
    for (let j = stars.length - 1; j >= 0; j--) {
      let s = stars[j];
      let d = dist(m.x, m.y, s.x, s.y);
      if (d < s.outerRadius + 10 * s.scaleSize) { // 考慮到星星粗邊框的縮放厚度，調整判定範圍
        m.toDelete = true;
        
        if (s.isBomb) {
          createExplosion(s.x, s.y, color(255, 50, 50)); // 產生紅色爆炸
          stars.splice(j, 1); // 移除炸彈星
          score = max(0, score - 5); // 扣 5 分，使用 max 確保最低 0 分
          timeLeft = max(0, timeLeft - 5); // 扣 5 秒，確保最低 0 秒
          if (timeLeft === 0) gameState = "GAMEOVER"; // 若時間提早歸零則直接結束遊戲
          stars.push(new BombStar(random(50, width - 50), random(50, height - 50)));
        } else {
          createExplosion(s.x, s.y, s.color); // 在星星位置產生爆炸
          stars.splice(j, 1); // 移除被擊中的星星
          score++; // 擊中星星，分數加 1
          // 隨機在畫布中補充一個新星星，讓遊戲可以持續進行
          stars.push(new StarObject(random(50, width - 50), random(50, height - 50)));
        }
        break;
      }
    }
    
    if (m.toDelete) {
      missiles.splice(i, 1);
    }
  }

  // 更新與繪製爆炸粒子
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    p.update();
    p.display();
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }

  // 繪製中央的砲台箭頭
  drawCenterArrow();

  // 繪製計分板
  drawScoreBoard();
}

// 當視窗大小改變時，自動調整畫布以維持全螢幕
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  
  // 視窗改變時重新產生背景光點，確保畫面變大時每個角落都有光點
  bgDots = [];
  for (let i = 0; i < 150; i++) {
    bgDots.push(new BackgroundDot(random(width), random(height)));
  }
}

// 點擊滑鼠時，朝滑鼠方向發射飛彈
function mousePressed() {
  if (gameState === "START") {
    resetGame();
    gameState = "PLAYING"; // 從開始畫面進入遊戲
    return;
  }
  if (gameState === "GAMEOVER") {
    gameState = "START"; // 若遊戲結束，點擊畫面則回到開始畫面
    return;
  }

  let angle = atan2(mouseY - height / 2, mouseX - width / 2);
  missiles.push(new Missile(width / 2, height / 2, angle));
}

// ==========================================
// 繪製計分板的函式
// ==========================================
function drawScoreBoard() {
  push();
  fill(255); // 白色文字
  textSize(32); // 設定文字大小
  textAlign(LEFT, TOP); // 對齊左上角
  textStyle(BOLD); // 粗體字
  text("Score: " + score, 30, 30); // 繪製分數，位置在畫布左上角 (30, 30)
  
  // 當時間小於等於 10 秒，且遊戲還沒結束時，數字變為紅色並放大閃爍
  if (timeLeft <= 10 && timeLeft > 0) {
    let pulse = sin(frameCount * 0.15); // 利用 sin() 計算 -1 到 1 之間規律跳動的數值
    let pulseSize = map(pulse, -1, 1, 32, 45); // 將數值對應到字體大小 32~45 之間
    let pulseAlpha = map(pulse, -1, 1, 150, 255); // 將數值對應到透明度 150~255 之間
    fill(255, 50, 50, pulseAlpha); // 設定為帶有閃爍透明度的紅色
    textSize(pulseSize); // 設定動態改變的文字大小
  } else {
    fill(255); // 恢復一般狀態的白色
    textSize(32); // 恢復一般狀態的大小
  }

  text("Time: " + timeLeft, 30, 70); // 在分數下方繪製剩餘時間
  pop();
}

// ==========================================
// 繪製 Game Over 畫面的函式
// ==========================================
function drawGameOverScreen() {
  push();
  fill(0, 150); // 半透明黑色背景，讓原來的遊戲畫面變暗
  rect(0, 0, width, height);

  fill(255); // 白色文字
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(80);
  text("GAME OVER", width / 2, height / 2 - 40);
  textSize(40);
  text("Final Score: " + score, width / 2, height / 2 + 50);

  // 增加閃爍提示文字 (利用 sin() 製造呼吸燈效果)
  let alpha = map(sin(frameCount * 0.05), -1, 1, 50, 255);
  fill(255, 255, 255, alpha);
  textSize(24);
  text("- Click anywhere to restart -", width / 2, height / 2 + 120);
  pop();
}

// ==========================================
// 繪製 Start 畫面的函式
// ==========================================
function drawStartScreen() {
  push();
  fill(0, 150); // 半透明黑色背景
  rect(0, 0, width, height);

  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(80);
  fill(255, 200, 50); // 溫暖的黃色標題
  text("STAR SHOOTER", width / 2, height / 2 - 40);
  
  textSize(24);
  fill(200);
  text("Shoot the stars to get points. You have 60 seconds!", width / 2, height / 2 + 50);

  // 增加閃爍提示文字 (利用 sin() 製造呼吸燈效果)
  let alpha = map(sin(frameCount * 0.05), -1, 1, 50, 255);
  fill(255, 255, 255, alpha);
  textSize(24);
  text("- Click anywhere to start -", width / 2, height / 2 + 120);
  pop();
}

// ==========================================
// 重新開始遊戲的函式
// ==========================================
function resetGame() {
  score = 0;
  timeLeft = 60;
  stars = [];
  missiles = [];
  particles = [];
  
  // 重新產生 15 個星星物件
  for (let i = 0; i < 15; i++) {
    stars.push(new StarObject(random(50, width - 50), random(50, height - 50)));
  }
  
  // 重新產生 3 個炸彈星
  for (let i = 0; i < 3; i++) {
    stars.push(new BombStar(random(50, width - 50), random(50, height - 50)));
  }
  
  lastTimeCheck = millis(); // 重新記錄遊戲開始的時間
}

// ==========================================
// 星星物件的 Class 定義
// ==========================================
class StarObject {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    
    // 給予隨機的移動速度 (X 和 Y 軸)
    this.vx = random(-3, 3);
    this.vy = random(-3, 3);
    
    // 1. 新增一個隨機縮放比例 (例如 0.4 到 1.8 倍)
    this.scaleSize = random(0.4, 1.8);
    
    // 2. 為了讓碰撞偵測依然精準，設定基準尺寸為 45，並乘上縮放比例
    this.outerRadius = 45 * this.scaleSize;
    this.innerRadius = this.outerRadius * 0.5;
    
    // 隨機產生明亮的顏色
    this.color = color(random(100, 255), random(100, 255), random(100, 255));
    
    // 讓星星產生微微的上下浮動感
    this.wobbleOffset = random(TWO_PI); 
  }

  // 負責處理移動與邊界碰撞的邏輯
  update() {
    this.x += this.vx;
    this.y += this.vy;

    let isBounced = false; // 用來記錄是否發生邊界碰撞

    // 碰到左右邊界反彈
    if (this.x < this.outerRadius || this.x > width - this.outerRadius) {
      this.vx *= -1;
      isBounced = true;
    }
    // 碰到上下邊界反彈
    if (this.y < this.outerRadius || this.y > height - this.outerRadius) {
      this.vy *= -1;
      isBounced = true;
    }

    // 若發生反彈，則隨機賦予一個新的明亮顏色
    if (isBounced) {
      this.color = color(random(100, 255), random(100, 255), random(100, 255));
    }
  }

  // 負責繪製畫面
  display() {
    push();
    // 移動到星星當前的位置
    translate(this.x, this.y);
    
    // 加上微微的旋轉擺動，讓角色看起來有生命力
    rotate(sin(frameCount * 0.05 + this.wobbleOffset) * 0.1);

    // 3. 將整個星星圖層進行等比例縮放 (五官和邊框都會一起完美縮放)
    scale(this.scaleSize);

    // 1. 畫出圓角的星星
    fill(this.color);
    stroke(this.color);
    strokeWeight(20);      // 粗邊框是製造圓角的關鍵
    strokeJoin(ROUND);     // 讓線條交界處（尖點）變成圓弧

    // 繪製時改用「基準大小」來畫，因為上面已經做過 scale() 了
    let baseOuter = 45;
    let baseInner = baseOuter * 0.5;
    // 繪製標準五角星的形狀
    let angle = TWO_PI / 5;
    let halfAngle = angle / 2.0;
    
    beginShape();
    for (let i = 0; i < 5; i++) {
      // 外部頂點 (-HALF_PI 確保星星的尖端朝上正中央)
      let a1 = -HALF_PI + i * angle;
      vertex(cos(a1) * baseOuter, sin(a1) * baseOuter);
      // 內部凹點
      let a2 = a1 + halfAngle;
      vertex(cos(a2) * baseInner, sin(a2) * baseInner);
    }
    endShape(CLOSE);

    // 2. 畫眼睛
    // 重置畫筆狀態，避免被星星的粗邊框影響
    noStroke();
    
    // 計算眼球跟隨滑鼠的偏移量 (增加互動感)
    let dx = mouseX - this.x;
    let dy = mouseY - this.y;
    let angleToMouse = atan2(dy, dx);
    let pupilDist = map(dist(mouseX, mouseY, this.x, this.y), 0, width, 0, 4);
    pupilDist = constrain(pupilDist, 0, 4); // 限制眼球不會跑出眼白
    
    let pupilX = cos(angleToMouse) * pupilDist;
    let pupilY = sin(angleToMouse) * pupilDist;

    // 左眼白
    fill(255);
    ellipse(-15, -5, 18, 24);
    // 右眼白
    ellipse(15, -5, 18, 24);

    // 左眼黑眼球
    fill(30); // 接近黑色的深灰，比較柔和
    ellipse(-15 + pupilX, -5 + pupilY, 8, 12);
    // 右眼黑眼球
    ellipse(15 + pupilX, -5 + pupilY, 8, 12);

    // 給眼球加上一點高光 (反光)，會更可愛
    fill(255);
    ellipse(-16 + pupilX, -7 + pupilY, 3, 3);
    ellipse(14 + pupilX, -7 + pupilY, 3, 3);

    pop();
  }
}

// ==========================================
// 繪製中央砲台箭頭的函式
// ==========================================
function drawCenterArrow() {
  push();
  // 將原點移動到畫面正中央
  translate(width / 2, height / 2);
  // 計算中央到游標的夾角並旋轉
  let angle = atan2(mouseY - height / 2, mouseX - width / 2);
  rotate(angle);
  
  fill(200, 200, 255);
  stroke(255);
  strokeWeight(2);
  
  // 繪製箭頭圖形
  beginShape();
  vertex(0, -10);
  vertex(40, -10);
  vertex(40, -20);
  vertex(60, 0);   // 箭頭尖端
  vertex(40, 20);
  vertex(40, 10);
  vertex(0, 10);
  endShape(CLOSE);
  pop();
}

// 產生爆炸粒子的輔助函式
function createExplosion(x, y, baseColor) {
  // 一次產生 30 個飛散的小粒子
  for (let i = 0; i < 30; i++) {
    particles.push(new Particle(x, y, baseColor));
  }
}

// ==========================================
// 飛彈物件的 Class 定義
// ==========================================
class Missile {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    this.speed = 15; // 飛彈飛行速度
    this.vx = cos(angle) * this.speed;
    this.vy = sin(angle) * this.speed;
    this.color = color(220, 255, 0); // 螢光黃
    this.toDelete = false;
  }
  update() {
    this.x += this.vx;
    this.y += this.vy;
    // 飛出螢幕外則標記為刪除
    if (this.x < 0 || this.x > width || this.y < 0 || this.y > height) {
      this.toDelete = true;
    }
  }
  display() {
    push();
    translate(this.x, this.y);
    rotate(atan2(this.vy, this.vx)); // 讓飛彈永遠朝向飛行方向
    fill(this.color);
    noStroke();
    ellipse(0, 0, 24, 8); // 飛彈主體
    fill(255);
    ellipse(-6, 0, 8, 4); // 飛彈高光/尾焰細節
    pop();
  }
}

// ==========================================
// 爆炸粒子物件的 Class 定義
// ==========================================
class Particle {
  constructor(x, y, baseColor) {
    this.x = x;
    this.y = y;
    let angle = random(TWO_PI);
    let speed = random(2, 10);
    this.vx = cos(angle) * speed;
    this.vy = sin(angle) * speed;
    this.life = 255; // 粒子的生命週期 (透明度)
    this.decay = random(8, 15); // 消失速度
    this.color = baseColor;
    this.size = random(4, 10);
  }
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.life -= this.decay;
  }
  display() {
    push();
    noStroke();
    // 將粒子的透明度設定為 life 的值，製造出慢慢消散的效果
    fill(red(this.color), green(this.color), blue(this.color), this.life);
    ellipse(this.x, this.y, this.size);
    pop();
  }
}

// ==========================================
// 背景光點物件的 Class 定義
// ==========================================
class BackgroundDot {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.size = random(1.5, 3.5); // 光點尺寸大小不一
    this.alphaOffset = random(TWO_PI); // 給予隨機的初始相位，讓光點不會同時閃爍
    this.blinkSpeed = random(0.01, 0.04); // 閃爍的快慢速度
  }

  display() {
    // 利用 sin() 函數隨時間變化，並對應到 20~255 的透明度 (Alpha)
    let alpha = map(sin(frameCount * this.blinkSpeed + this.alphaOffset), -1, 1, 20, 255);
    noStroke();
    fill(255, 255, 255, alpha);
    ellipse(this.x, this.y, this.size, this.size);
  }
}

// ==========================================
// 炸彈星物件的 Class 定義 (特殊怪)
// ==========================================
class BombStar {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    
    // 炸彈星移動速度稍微快一點，增加難度
    this.vx = random(-5, 5);
    this.vy = random(-5, 5);
    
    // 設定炸彈星的縮放比例 (0.5 到 1.5 倍)
    this.scaleSize = random(0.5, 1.5);
    
    this.outerRadius = 40 * this.scaleSize; // 炸彈星基準大小 40
    this.innerRadius = this.outerRadius * 0.4;
    
    this.wobbleOffset = random(TWO_PI); 
    this.isBomb = true; // 標記為炸彈，用來在飛彈碰撞時做判定
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;

    // 碰到邊界反彈 (不變色，保持危險的紅色)
    if (this.x < this.outerRadius || this.x > width - this.outerRadius) {
      this.vx *= -1;
    }
    if (this.y < this.outerRadius || this.y > height - this.outerRadius) {
      this.vy *= -1;
    }
  }

  display() {
    push();
    translate(this.x, this.y);
    
    // 擺動頻率變快，看起來比較有攻擊性
    rotate(sin(frameCount * 0.15 + this.wobbleOffset) * 0.15);

    // 進行等比例縮放
    scale(this.scaleSize);

    // 畫出尖銳、黑底紅邊的星星
    fill(40);
    stroke(255, 50, 50);
    strokeWeight(8);      
    strokeJoin(MITER); // 尖點不使用圓角，保留銳利感

    let baseOuter = 40;
    let baseInner = baseOuter * 0.4;
    let angle = TWO_PI / 5;
    let halfAngle = angle / 2.0;
    
    beginShape();
    for (let i = 0; i < 5; i++) {
      let a1 = -HALF_PI + i * angle;
      vertex(cos(a1) * baseOuter, sin(a1) * baseOuter);
      let a2 = a1 + halfAngle;
      vertex(cos(a2) * baseInner, sin(a2) * baseInner);
    }
    endShape(CLOSE);

    // 生氣的眼睛
    noStroke();
    let dx = mouseX - this.x;
    let dy = mouseY - this.y;
    let angleToMouse = atan2(dy, dx);
    let pupilDist = constrain(map(dist(mouseX, mouseY, this.x, this.y), 0, width, 0, 3), 0, 3); 
    let pupilX = cos(angleToMouse) * pupilDist;
    let pupilY = sin(angleToMouse) * pupilDist;

    // 橘黃色眼白
    fill(255, 200, 0);
    ellipse(-12, -2, 16, 20);
    ellipse(12, -2, 16, 20);

    // 紅色瞳孔
    fill(200, 0, 0); 
    ellipse(-12 + pupilX, -2 + pupilY, 6, 10);
    ellipse(12 + pupilX, -2 + pupilY, 6, 10);

    // 怒眉毛
    stroke(255, 50, 50);
    strokeWeight(5);
    strokeCap(ROUND);
    line(-22, -12, -4, -6); // 左眉毛
    line(22, -12, 4, -6);   // 右眉毛

    pop();
  }
}
