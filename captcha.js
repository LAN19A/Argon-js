// captcha.js —— 完整纯 JS 逻辑，与原 HTML 行为一致

(function () {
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

  // ---------- 成功回调 ----------
  function showSuccess(app) {
    app.innerHTML = `
      <div class="success">
        <div class="icon">✓</div>
        <h2>验证通过</h2>
        <p>验证成功，正在进入页面...</p>
        <div id="countdown" style="
            font-size: 14px;
            color: #409eff;
            font-weight: 600;
        ">1 秒后自动进入</div>
      </div>
    `;

    // 1 秒后通知父页面
    setTimeout(() => {
      try {
        const origin = window.location.origin;
        window.parent.postMessage(
          { type: 'CAPTCHA_SUCCESS' },
          origin === 'null' ? '*' : origin
        );
      } catch (e) {
        // 忽略 postMessage 失败
      }

      // 兜底提示：父页面未接管时给出可操作提示
      setTimeout(() => {
        const tip = app.querySelector('.success p');
        if (tip) {
          tip.textContent = '验证成功。若未自动进入，请检查父页面是否监听 CAPTCHA_SUCCESS 消息。';
        }
      }, 300);
    }, 1000);
  }

  function fail(app, msg) {
    const el = app.querySelector('.msg');
    if (el) { el.textContent = msg; el.className = 'msg err'; }
  }

  function clearMsg(app) {
    const el = app.querySelector('.msg');
    if (el) { el.textContent = ''; el.className = 'msg'; }
  }

  // ---------- 1. 算式验证 ----------
  function renderMath(app) {
    const a = rand(1, 20), b = rand(1, 20);
    const ops = ['+', '-', '×'];
    const op = ops[rand(0, 2)];

    if (op === '-') {
      // 保证结果非负，避免移动端无法输入负号
      const [x, y] = a >= b ? [a, b] : [b, a];
      return drawMath(app, x, y, '-', x - y);
    }

    const result = op === '+' ? a + b : a * b;
    drawMath(app, a, b, op, result);
  }

  function drawMath(app, a, b, op, result) {
    app.innerHTML = `
      <h2>访问验证</h2>
      <p class="sub">请计算下列算式的结果，验证通过后即可进入页面</p>
      <div class="expr">${a} ${op} ${b} = ?</div>
      <input id="answer" type="text" inputmode="numeric" placeholder="输入计算结果" autocomplete="off" />
      <button id="submit">验证并进入</button>
      <div class="msg"></div>
    `;

    const input = app.querySelector('#answer');
    const btn = app.querySelector('#submit');
    input.focus();

    const check = () => {
      const v = input.value.trim();
      if (v === '') return fail(app, '请输入计算结果');
      if (Number(v) === result) showSuccess(app);
      else fail(app, '结果不正确，请重试');
    };

    btn.addEventListener('click', check);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') check();
    });
  }

  // ---------- 2. 点按顺序验证（固定 9 格） ----------
  function renderOrder(app) {
    const cells = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const targetCount = rand(3, 4);
    const targets = shuffle(cells).slice(0, targetCount);
    const targetStr = targets.join('-');
    let step = 0;

    app.innerHTML = `
      <h2>访问验证</h2>
      <p class="sub">请按顺序点击 ${targetStr}，验证通过后即可进入页面</p>
      <div class="grid">
        ${cells.map(n => `<button data-n="${n}">${n}</button>`).join('')}
      </div>
      <div class="msg"></div>
    `;

    const btns = [...app.querySelectorAll('.grid button')];

    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        const n = Number(btn.dataset.n);

        if (n === targets[step]) {
          clearMsg(app);
          btn.classList.add('picked');
          btn.disabled = true;
          step++;

          if (step === targets.length) showSuccess(app);
        } else {
          step = 0;
          btns.forEach(b => {
            b.classList.remove('picked');
            b.disabled = false;
          });
          fail(app, '顺序错误，请重新点击');
        }
      });
    });
  }

  // ---------- 3. 滑动验证 ----------
  function renderSlide(app) {
    app.innerHTML = `
      <h2>访问验证</h2>
      <p class="sub">请拖动滑块到最右侧，验证通过后即可进入页面</p>
      <div class="slider-track" id="track">
        <div class="slider-fill" id="fill"></div>
        <div class="slider-text">向右拖动滑块</div>
        <div class="slider-thumb" id="thumb">→</div>
      </div>
      <div class="msg"></div>
    `;

    const track = app.querySelector('#track');
    const thumb = app.querySelector('#thumb');
    const fill = app.querySelector('#fill');

    let dragging = false, startX = 0, curX = 0;

    const maxX = () => Math.max(
      0,
      (track.offsetWidth || track.getBoundingClientRect().width) - thumb.offsetWidth
    );

    const onDown = e => {
      dragging = true;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      startX = clientX - curX;

      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
      document.addEventListener('touchmove', onMove, { passive: false });
      document.addEventListener('touchend', onUp);
    };

    const onMove = e => {
      if (!dragging) return;
      if (e.cancelable) e.preventDefault();

      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      let x = clientX - startX;
      x = Math.max(0, Math.min(x, maxX()));

      curX = x;
      thumb.style.left = x + 'px';
      fill.style.width = x + 'px';

      if (x >= maxX() - 2) {
        dragging = false;
        cleanup();
        showSuccess(app);
      }
    };

    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      cleanup();

      curX = 0;
      thumb.style.transition = 'left .2s';
      fill.style.transition = 'width .2s';
      thumb.style.left = '0px';
      fill.style.width = '0px';

      fail(app, '请拖动到最右侧');
    };

    const cleanup = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onUp);

      setTimeout(() => {
        thumb.style.transition = '';
        fill.style.transition = '';
      }, 200);
    };

    thumb.addEventListener('mousedown', onDown);
    thumb.addEventListener('touchstart', onDown, { passive: true });
  }

  // ---------- 入口 ----------
  const app = document.getElementById('app');

  if (type === 'math') renderMath(app);
  else if (type === 'order') renderOrder(app);
  else renderSlide(app);
})();
