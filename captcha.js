
(function () {
    'use strict';

    // 防止重复加载
    if (window.__captchaLoaded) return;
    window.__captchaLoaded = true;

    // ==============================
    // 1. 创建 CSS 样式
    // ==============================

    const style = document.createElement('style');

    style.textContent = `
        #captcha-container,
        #captcha-container * {
            box-sizing: border-box;
        }

        #captcha-container {
            position: fixed;
            inset: 0;
            z-index: 999999;
            background: #f5f7fa;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: -apple-system, "Segoe UI",
                "PingFang SC", "Microsoft YaHei", sans-serif;
            color: #303133;
        }

        #captcha-container .card {
            width: 380px;
            max-width: calc(100% - 32px);
            background: #fff;
            border-radius: 12px;
            box-shadow: 0 8px 30px rgba(0,0,0,.08);
            padding: 28px 24px;
        }

        #captcha-container h2 {
            font-size: 18px;
            margin: 0 0 6px;
        }

        #captcha-container .sub {
            font-size: 13px;
            color: #909399;
            margin: 0 0 18px;
        }

        #captcha-container .expr {
            font-size: 22px;
            font-weight: 600;
            text-align: center;
            padding: 18px 0;
            background: #f5f7fa;
            border-radius: 8px;
            margin-bottom: 14px;
            letter-spacing: 1px;
        }

        #captcha-container input {
            width: 100%;
            height: 40px;
            border: 1px solid #dcdfe6;
            border-radius: 6px;
            padding: 0 12px;
            font-size: 15px;
            outline: none;
            margin-bottom: 12px;
        }

        #captcha-container input:focus {
            border-color: #409eff;
        }

        #captcha-container button {
            width: 100%;
            height: 40px;
            border: none;
            border-radius: 6px;
            background: #409eff;
            color: #fff;
            font-size: 15px;
            cursor: pointer;
            transition: .2s;
        }

        #captcha-container button:hover {
            background: #66b1ff;
        }

        #captcha-container .msg {
            margin-top: 12px;
            font-size: 13px;
            text-align: center;
            min-height: 18px;
        }

        #captcha-container .msg.err {
            color: #f56c6c;
        }

        #captcha-container .msg.ok {
            color: #67c23a;
        }

        #captcha-container .grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 10px;
            margin-bottom: 12px;
        }

        #captcha-container .grid button {
            height: 56px;
            background: #f5f7fa;
            color: #303133;
            font-size: 20px;
            font-weight: 600;
            border: 1px solid #dcdfe6;
        }

        #captcha-container .grid button:hover {
            background: #ecf5ff;
            border-color: #409eff;
        }

        #captcha-container .grid button.picked {
            background: #409eff;
            color: #fff;
            border-color: #409eff;
        }

        #captcha-container .grid button:disabled {
            opacity: .5;
            cursor: default;
        }

        #captcha-container .slider-track {
            position: relative;
            height: 44px;
            background: #f5f7fa;
            border-radius: 6px;
            margin-bottom: 12px;
            overflow: hidden;
            user-select: none;
            touch-action: none;
        }

        #captcha-container .slider-fill {
            position: absolute;
            left: 0;
            top: 0;
            bottom: 0;
            width: 0;
            background: #e1f3d8;
        }

        #captcha-container .slider-text {
            position: absolute;
            inset: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 13px;
            color: #909399;
            pointer-events: none;
        }

        #captcha-container .slider-thumb {
            position: absolute;
            left: 0;
            top: 0;
            width: 44px;
            height: 44px;
            background: #409eff;
            border-radius: 6px;
            cursor: grab;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #fff;
            font-size: 18px;
            touch-action: none;
        }

        #captcha-container .slider-thumb:active {
            cursor: grabbing;
        }

        #captcha-container .success {
            text-align: center;
            padding: 30px 0;
        }

        #captcha-container .success .icon {
            width: 56px;
            height: 56px;
            border-radius: 50%;
            background: #67c23a;
            color: #fff;
            font-size: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 14px;
        }

        #captcha-container .success p {
            color: #606266;
            font-size: 14px;
            margin-bottom: 16px;
        }

        #captcha-container .countdown {
            font-size: 14px;
            color: #409eff;
            font-weight: 600;
        }

        @media (max-width: 480px) {
            #captcha-container .card {
                padding: 24px 20px;
            }
        }
    `;

    document.head.appendChild(style);


    // ==============================
    // 2. 创建验证容器
    // ==============================

    const container = document.createElement('div');

    container.id = 'captcha-container';

    container.innerHTML = `
        <div class="card" id="captcha-app"></div>
    `;

    function mount() {
        if (!document.body) {
            document.addEventListener(
                'DOMContentLoaded',
                mount,
                { once: true }
            );
            return;
        }

        document.body.appendChild(container);

        const app = container.querySelector('#captcha-app');

        init(app);
    }


    // ==============================
    // 3. 随机工具
    // ==============================

    function rand(min, max) {
        return Math.floor(
            Math.random() * (max - min + 1)
        ) + min;
    }

    function shuffle(arr) {
        const a = arr.slice();

        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));

            [a[i], a[j]] = [a[j], a[i]];
        }

        return a;
    }


    // ==============================
    // 4. 初始化
    // ==============================

    function init(app) {

        const TYPES = [
            'math',
            'order',
            'slide'
        ];

        const type = TYPES[rand(0, TYPES.length - 1)];


        // ==============================
        // 验证成功
        // ==============================

        function showSuccess() {

            app.innerHTML = `
                <div class="success">
                    <div class="icon">✓</div>
                    <h2>验证通过</h2>
                    <p>验证成功，正在进入页面...</p>
                    <div class="countdown" id="countdown">
                        2 秒后自动进入
                    </div>
                </div>
            `;

            let seconds = 2;

            const countdown = app.querySelector('#countdown');

            const timer = setInterval(function () {

                seconds--;

                if (seconds > 0) {
                    countdown.textContent =
                        seconds + ' 秒后自动进入';
                } else {
                    clearInterval(timer);

                    // 向父页面发送验证成功消息
                    window.parent.postMessage(
                        { type: 'CAPTCHA_SUCCESS' },
                        window.location.origin
                    );
                }

            }, 1000);
        }


        // ==============================
        // 错误提示
        // ==============================

        function fail(msg) {

            const el = app.querySelector('.msg');

            if (el) {
                el.textContent = msg;
                el.className = 'msg err';
            }
        }

        function clearMsg() {

            const el = app.querySelector('.msg');

            if (el) {
                el.textContent = '';
                el.className = 'msg';
            }
        }


        // ==============================
        // 5. 算式验证
        // ==============================

        function renderMath() {

            const a = rand(1, 20);
            const b = rand(1, 20);

            const ops = ['+', '-', '×'];

            const op = ops[rand(0, 2)];

            let result;

            if (op === '+') {

                result = a + b;

            } else if (op === '-') {

                const [x, y] =
                    a >= b ? [a, b] : [b, a];

                result = x - y;

                return drawMath(x, y, '-', result);

            } else {

                result = a * b;
            }

            drawMath(a, b, op, result);
        }


        function drawMath(a, b, op, result) {

            app.innerHTML = `
                <h2>访问验证</h2>

                <p class="sub">
                    请计算下列算式的结果，验证通过后即可进入页面
                </p>

                <div class="expr">
                    ${a} ${op} ${b} = ?
                </div>

                <input
                    id="answer"
                    type="text"
                    inputmode="numeric"
                    placeholder="输入计算结果"
                    autocomplete="off"
                />

                <button id="submit">
                    验证并进入
                </button>

                <div class="msg"></div>
            `;

            const input = app.querySelector('#answer');

            const btn = app.querySelector('#submit');

            input.focus();

            const check = function () {

                const v = input.value.trim();

                if (v === '') {
                    return fail('请输入计算结果');
                }

                if (Number(v) === result) {

                    showSuccess();

                } else {

                    fail('结果不正确，请重试');
                }
            };

            btn.addEventListener('click', check);

            input.addEventListener('keydown', function (e) {

                if (e.key === 'Enter') {
                    check();
                }

            });
        }


        // ==============================
        // 6. 点按顺序验证
        // ==============================

        function renderOrder() {

            const cells = shuffle([
                1, 2, 3, 4, 5, 6, 7, 8, 9
            ]);

            const targetCount = rand(3, 4);

            const targets = shuffle(cells).slice(
                0,
                targetCount
            );

            const targetStr = targets.join('-');

            let step = 0;

            app.innerHTML = `
                <h2>访问验证</h2>

                <p class="sub">
                    请按顺序点击 ${targetStr}，验证通过后即可进入页面
                </p>

                <div class="grid">
                    ${cells.map(function (n) {
                        return `
                            <button data-n="${n}">
                                ${n}
                            </button>
                        `;
                    }).join('')}
                </div>

                <div class="msg"></div>
            `;

            const btns = [
                ...app.querySelectorAll('.grid button')
            ];

            btns.forEach(function (btn) {

                btn.addEventListener('click', function () {

                    const n = Number(btn.dataset.n);

                    if (n === targets[step]) {

                        clearMsg();

                        btn.classList.add('picked');

                        btn.disabled = true;

                        step++;

                        if (step === targets.length) {

                            showSuccess();
                        }

                    } else {

                        step = 0;

                        btns.forEach(function (b) {

                            b.classList.remove('picked');

                            b.disabled = false;

                        });

                        fail('顺序错误，请重新点击');
                    }

                });

            });
        }


        // ==============================
        // 7. 滑动验证
        // ==============================

        function renderSlide() {

            app.innerHTML = `
                <h2>访问验证</h2>

                <p class="sub">
                    请拖动滑块到最右侧，验证通过后即可进入页面
                </p>

                <div class="slider-track" id="track">

                    <div
                        class="slider-fill"
                        id="fill">
                    </div>

                    <div class="slider-text">
                        向右拖动滑块
                    </div>

                    <div
                        class="slider-thumb"
                        id="thumb">
                        →
                    </div>

                </div>

                <div class="msg"></div>
            `;

            const track = app.querySelector('#track');

            const thumb = app.querySelector('#thumb');

            const fill = app.querySelector('#fill');

            let dragging = false;

            let startX = 0;

            let curX = 0;

            let completed = false;

            const maxX = function () {

                return Math.max(
                    0,
                    track.clientWidth - thumb.offsetWidth
                );
            };


            function cleanup() {

                document.removeEventListener(
                    'pointermove',
                    onMove
                );

                document.removeEventListener(
                    'pointerup',
                    onUp
                );

                document.removeEventListener(
                    'pointercancel',
                    onUp
                );
            }


            function onDown(e) {

                if (completed) return;

                dragging = true;

                startX = e.clientX - curX;

                thumb.setPointerCapture?.(e.pointerId);

                document.addEventListener(
                    'pointermove',
                    onMove
                );

                document.addEventListener(
                    'pointerup',
                    onUp
                );

                document.addEventListener(
                    'pointercancel',
                    onUp
                );

                e.preventDefault();
            }


            function onMove(e) {

                if (!dragging || completed) return;

                const x = Math.max(
                    0,
                    Math.min(
                        e.clientX - startX,
                        maxX()
                    )
                );

                curX = x;

                thumb.style.left = x + 'px';

                fill.style.width = x + 'px';

                if (x >= maxX() - 2) {

                    completed = true;

                    dragging = false;

                    cleanup();

                    showSuccess();
                }
            }


            function onUp() {

                if (!dragging) return;

                dragging = false;

                cleanup();

                curX = 0;

                thumb.style.transition = 'left .2s';

                fill.style.transition = 'width .2s';

                thumb.style.left = '0px';

                fill.style.width = '0px';

                fail('请拖动到最右侧');

                setTimeout(function () {

                    thumb.style.transition = '';

                    fill.style.transition = '';

                }, 200);
            }


            thumb.addEventListener(
                'pointerdown',
                onDown
            );
        }


        // ==============================
        // 8. 随机显示验证类型
        // ==============================

        if (type === 'math') {

            renderMath();

        } else if (type === 'order') {

            renderOrder();

        } else {

            renderSlide();
        }

    }


    // ==============================
    // 9. 启动
    // ==============================

    mount();

})();
