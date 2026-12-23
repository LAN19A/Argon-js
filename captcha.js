// captcha.js - 纯 JavaScript 逻辑，与原 HTML 行为完全一致

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const shuffle = arr => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const TYPES = ['math', 'order', 'slide'];
const type = TYPES[rand(0, TYPES.length - 1)];

// 成功回调：通知父页面
function showSuccess() {
  // 2 秒后发送 CAPTCHA_SUCCESS 消息
  setTimeout(() => {
    if (typeof window !== 'undefined' && window.parent) {
      window.parent.postMessage(
        { type: 'CAPTCHA_SUCCESS' },
        window.location.origin
      );
    }
  }, 2000);
}

// ========== 1. 算式验证 ==========
function renderMath() {
  const a = rand(1, 20), b = rand(1, 20);
  const ops = ['+', '-', '×'];
  const op = ops[rand(0, 2)];
  let result;

  if (op === '+') {
    result = a + b;
  } else if (op === '-') {
    // 保证结果非负，避免移动端无法输入负号
    const [x, y] = a >= b ? [a, b] : [b, a];
    result = x - y;
    return drawMath(x, y, '-', result);
  } else {
    result = a * b;
  }

  drawMath(a, b, op, result);
}

function drawMath(a, b, op, result) {
  // 此处为渲染逻辑占位，实际使用时需对接 DOM
  // 原 HTML 中会生成以下 DOM：
  // <h2>访问验证</h2>
  // <p class="sub">请计算下列算式的结果，验证通过后即可进入页面</p>
  // <div class="expr">${a} ${op} ${b} = ?</div>
  // <input id="answer" type="text" inputmode="numeric" placeholder="输入计算结果" autocomplete="off" />
  // <button id="submit">验证并进入</button>
  // <div class="msg"></div>

  // 校验逻辑：
  const check = (inputValue) => {
    const v = inputValue.trim();
    if (v === '') return { ok: false, msg: '请输入计算结果' };
    if (Number(v) === result) {
      showSuccess();
      return { ok: true };
    } else {
      return { ok: false, msg: '结果不正确，请重试' };
    }
  };

  // 对外暴露校验接口（实际使用时由 UI 层调用）
  return { check, expr: `${a} ${op} ${b} = ?` };
}

// ========== 2. 点按顺序验证（固定 9 格） ==========
function renderOrder() {
  const cells = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const targetCount = rand(3, 4);
  const targets = shuffle(cells).slice(0, targetCount);
  const targetStr = targets.join('-');
  let step = 0;

  // 原 HTML 渲染：
  // <h2>访问验证</h2>
  // <p class="sub">请按顺序点击 ${targetStr}，验证通过后即可进入页面</p>
  // <div class="grid">
  //   ${cells.map(n => `<button data-n="${n}">${n}</button>`).join('')}
  // </div>
  // <div class="msg"></div>

  // 点击处理逻辑：
  const handleClick = (n) => {
    if (n === targets[step]) {
      // 清除消息
      step++;
      if (step === targets.length) {
        showSuccess();
        return { ok: true };
      }
      return { ok: true, picked: n };
    } else {
      step = 0;
      return { ok: false, msg: '顺序错误，请重新点击', reset: true };
    }
  };

  // 对外暴露
  return {
    handleClick,
    cells,
    targets,
    targetStr,
    getStep: () => step
  };
}

// ========== 3. 滑动验证 ==========
function renderSlide() {
  // 原 HTML 渲染：
  // <h2>访问验证</h2>
  // <p class="sub">请拖动滑块到最右侧，验证通过后即可进入页面</p>
  // <div class="slider-track" id="track">
  //   <div class="slider-fill" id="fill"></div>
  //   <div class="slider-text">向右拖动滑块</div>
  //   <div class="slider-thumb" id="thumb">→</div>
  // </div>
  // <div class="msg"></div>

  // 滑动逻辑依赖 DOM 尺寸，此处提供纯逻辑封装
  let dragging = false, startX = 0, curX = 0;

  const onDown = (clientX, maxX) => {
    dragging = true;
    startX = clientX - curX;
    return { dragging: true };
  };

  const onMove = (clientX, maxX) => {
    if (!dragging) return { dragging: false };
    let x = clientX - startX;
    x = Math.max(0, Math.min(x, maxX));
    curX = x;
    if (x >= maxX - 2) {
      dragging = false;
      showSuccess();
      return { dragging: false, success: true, x };
    }
    return { dragging: true, x };
  };

  const onUp = () => {
    if (!dragging) return { dragging: false };
    dragging = false;
    curX = 0;
    return { dragging: false, reset: true, msg: '请拖动到最右侧' };
  };

  // 对外暴露
  return {
    onDown,
    onMove,
    onUp,
    getDragging: () => dragging,
    getCurX: () => curX
  };
}

// ========== 入口 ==========
let captcha;

if (type === 'math') {
  captcha = renderMath();
} else if (type === 'order') {
  captcha = renderOrder();
} else {
  captcha = renderSlide();
}

// 导出（Node.js / 模块化环境）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { type, captcha, showSuccess, rand, shuffle };
}
